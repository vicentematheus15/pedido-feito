import { Router } from 'express';
import { Conta, Mesa, Pedido, Usuario } from '../models/index.js';
import { permitir } from '../middlewares/autenticacao.js';
import { STATUS_CONTA_EM_ANDAMENTO } from '../services/contaService.js';
import { ErroApi } from '../utils/ErroApi.js';
import { emitirAtualizacao } from '../socket/index.js';

export const rotasMesas = Router();

const avisarMudanca = () => emitirAtualizacao('mesas:atualizadas', {});

// GET /api/mesas  ->  mesas ativas com a situação calculada pela conta aberta
// ?todas=1 inclui as mesas desativadas (tela de cadastro da gerência)
rotasMesas.get('/', async (req, res) => {
  const incluirInativas = req.query.todas === '1' && req.usuario.perfil === 'gerente';
  const mesas = await Mesa.findAll({
    where: incluirInativas ? {} : { ativa: true },
    order: [['numero', 'ASC']],
  });

  const contas = await Conta.findAll({
    where: { status: STATUS_CONTA_EM_ANDAMENTO },
    include: [
      { model: Usuario, as: 'garcom', attributes: ['id', 'nome'] },
      { model: Pedido, as: 'pedidos', attributes: ['id', 'status'] },
    ],
  });
  const contaPorMesa = new Map(contas.map((conta) => [conta.mesaId, conta]));

  const resultado = mesas.map((mesa) => {
    const base = { id: mesa.id, numero: mesa.numero, ativa: mesa.ativa };
    const conta = contaPorMesa.get(mesa.id);
    if (!conta) return { ...base, status: 'livre', conta: null };

    const contar = (...status) => conta.pedidos.filter((p) => status.includes(p.status)).length;
    return {
      ...base,
      status: conta.status === 'aberta' ? 'ocupada' : 'aguardando_pagamento',
      conta: {
        id: conta.id,
        nomeCliente: conta.nomeCliente,
        subtotal: conta.subtotal,
        criadoEm: conta.criadoEm,
        garcom: conta.garcom,
        pedidosNaCozinha: contar('recebido', 'em_preparo'),
        pedidosProntos: contar('pronto'),
      },
    };
  });

  res.json(resultado);
});

// ----------------------------------------------------------------------------
// Cadastro de mesas (somente gerente)
// ----------------------------------------------------------------------------

async function buscarMesa(id) {
  const mesa = await Mesa.findByPk(id);
  if (!mesa) throw new ErroApi(404, 'Mesa não encontrada');
  return mesa;
}

const temContaAberta = (mesaId) => Conta.count({ where: { mesaId, status: STATUS_CONTA_EM_ANDAMENTO } });

rotasMesas.post('/', permitir(), async (req, res) => {
  const numero = Number.parseInt(req.body?.numero, 10);
  if (!numero) throw new ErroApi(400, 'Informe o número da mesa');
  const mesa = await Mesa.create({ numero });
  avisarMudanca();
  res.status(201).json(mesa);
});

// { numero?, ativa? }
rotasMesas.put('/:id', permitir(), async (req, res) => {
  const mesa = await buscarMesa(req.params.id);
  const dados = {};
  if (req.body?.numero !== undefined) {
    dados.numero = Number.parseInt(req.body.numero, 10);
    if (!dados.numero) throw new ErroApi(400, 'Número da mesa inválido');
  }
  if (req.body?.ativa !== undefined) dados.ativa = Boolean(req.body.ativa);
  if (dados.ativa === false && (await temContaAberta(mesa.id))) {
    throw new ErroApi(409, `A mesa ${mesa.numero} está em atendimento e não pode ser desativada agora`);
  }
  await mesa.update(dados);
  avisarMudanca();
  res.json(mesa);
});

// Só exclui mesas sem histórico; as demais devem ser desativadas
rotasMesas.delete('/:id', permitir(), async (req, res) => {
  const mesa = await buscarMesa(req.params.id);
  if ((await Conta.count({ where: { mesaId: mesa.id } })) > 0) {
    throw new ErroApi(409, `A mesa ${mesa.numero} tem histórico de atendimentos. Desative-a em vez de excluir.`);
  }
  await mesa.destroy();
  avisarMudanca();
  res.status(204).end();
});
