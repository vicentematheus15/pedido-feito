// Regras de negócio da CONTA da mesa
import { Op } from 'sequelize';
import { Conta, Mesa, Pedido, ItemPedido, Usuario } from '../models/index.js';
import { FORMAS_PAGAMENTO } from '../models/Conta.js';
import { ErroApi } from '../utils/ErroApi.js';
import { moeda } from '../utils/formatar.js';
import { emitirAtualizacao, notificarPerfil, notificarUsuario } from '../socket/index.js';

// Contas que mantêm a mesa ocupada
export const STATUS_CONTA_EM_ANDAMENTO = ['aberta', 'aguardando_pagamento'];

// Taxa de serviço opcional cobrada no fechamento (em %)
export const TAXA_SERVICO_PERCENTUAL = 10;

const RESUMO_USUARIO = ['id', 'nome'];

// Dados mínimos enviados nos eventos de tempo real
export const resumoConta = (conta) => ({ id: conta.id, mesaId: conta.mesaId, status: conta.status });

// Busca a conta com mesa, garçom e todos os pedidos (com itens)
export async function buscarConta(id) {
  const conta = await Conta.findByPk(id, {
    include: [
      { model: Mesa, as: 'mesa', attributes: ['id', 'numero'] },
      { model: Usuario, as: 'garcom', attributes: RESUMO_USUARIO },
      { model: Usuario, as: 'caixa', attributes: RESUMO_USUARIO },
      {
        model: Pedido,
        as: 'pedidos',
        include: [
          { model: ItemPedido, as: 'itens' },
          { model: Usuario, as: 'garcom', attributes: RESUMO_USUARIO },
          { model: Usuario, as: 'canceladoPor', attributes: RESUMO_USUARIO },
        ],
      },
    ],
    order: [
      [{ model: Pedido, as: 'pedidos' }, 'criadoEm', 'ASC'],
      [{ model: Pedido, as: 'pedidos' }, { model: ItemPedido, as: 'itens' }, 'id', 'ASC'],
    ],
  });
  if (!conta) throw new ErroApi(404, 'Conta não encontrada');
  return conta;
}

// Lista contas por situação. Ex.: { status: 'aguardando_pagamento' }
// "hoje" limita às contas encerradas a partir da meia-noite de hoje.
export async function listarContas({ status, hoje } = {}) {
  const where = {};
  if (status) where.status = String(status).split(',');
  if (hoje) {
    const inicioDoDia = new Date();
    inicioDoDia.setHours(0, 0, 0, 0);
    where.fechadaEm = { [Op.gte]: inicioDoDia };
  }
  return Conta.findAll({
    where,
    include: [
      { model: Mesa, as: 'mesa', attributes: ['id', 'numero'] },
      { model: Usuario, as: 'garcom', attributes: RESUMO_USUARIO },
    ],
    order: [
      ['solicitadaEm', 'ASC'],
      ['fechadaEm', 'DESC'],
    ],
    limit: 200,
  });
}

// Recalcula o subtotal da conta somando os pedidos não cancelados.
// Enquanto a conta não é paga, total = subtotal (a taxa de serviço entra no pagamento).
export async function recalcularConta(contaId, transaction) {
  const pedidos = await Pedido.findAll({ where: { contaId }, attributes: ['status', 'total'], transaction });
  const subtotal = pedidos
    .filter((pedido) => pedido.status !== 'cancelado')
    .reduce((soma, pedido) => soma + pedido.total, 0);
  await Conta.update({ subtotal, total: subtotal }, { where: { id: contaId }, transaction });
  return subtotal;
}

async function carregarConta(id) {
  const conta = await Conta.findByPk(id, {
    include: [
      { model: Mesa, as: 'mesa' },
      { model: Pedido, as: 'pedidos', attributes: ['id', 'status', 'total'] },
    ],
  });
  if (!conta) throw new ErroApi(404, 'Conta não encontrada');
  return conta;
}

// Abre uma conta em uma mesa livre
export async function abrirConta({ mesaId, nomeCliente }, usuario) {
  const nome = String(nomeCliente ?? '').trim();
  if (!nome) throw new ErroApi(400, 'Informe o nome do cliente');

  const mesa = await Mesa.findByPk(mesaId);
  if (!mesa || !mesa.ativa) throw new ErroApi(404, 'Mesa não encontrada');

  const contaExistente = await Conta.findOne({ where: { mesaId: mesa.id, status: STATUS_CONTA_EM_ANDAMENTO } });
  if (contaExistente) throw new ErroApi(409, `A mesa ${mesa.numero} já está ocupada`);

  const conta = await Conta.create({ mesaId: mesa.id, nomeCliente: nome.slice(0, 80), garcomId: usuario.id });
  emitirAtualizacao('conta:atualizada', resumoConta(conta));
  return buscarConta(conta.id);
}

// Garçom pede a conta: ela vai para o caixa.
// Só é permitido quando todos os pedidos já foram entregues (ou cancelados).
export async function solicitarConta(id) {
  const conta = await carregarConta(id);
  if (conta.status !== 'aberta') throw new ErroApi(409, 'A conta já foi enviada ao caixa ou encerrada');

  const pendentes = conta.pedidos.filter((p) => !['entregue', 'cancelado'].includes(p.status));
  if (pendentes.length > 0) {
    const lista = pendentes.map((p) => `#${p.id}`).join(', ');
    throw new ErroApi(409, `Ainda há pedidos não entregues (${lista}). Entregue-os antes de pedir a conta.`);
  }
  if (!conta.pedidos.some((p) => p.status === 'entregue')) {
    throw new ErroApi(409, 'A conta não tem pedidos entregues. Para liberar a mesa, cancele a conta.');
  }

  await conta.update({ status: 'aguardando_pagamento', solicitadaEm: new Date() });
  emitirAtualizacao('conta:atualizada', resumoConta(conta));
  notificarPerfil('caixa', `Mesa ${conta.mesa.numero} pediu a conta (${moeda(conta.subtotal)})`, { contaId: conta.id });
  return buscarConta(conta.id);
}

// Volta a conta para "aberta" (cliente quer pedir mais, ou o caixa devolveu)
export async function reabrirConta(id, usuario) {
  const conta = await carregarConta(id);
  if (conta.status !== 'aguardando_pagamento') {
    throw new ErroApi(409, 'Só é possível reabrir uma conta que está aguardando pagamento');
  }

  await conta.update({ status: 'aberta', solicitadaEm: null });
  emitirAtualizacao('conta:atualizada', resumoConta(conta));
  if (usuario.perfil === 'caixa') {
    notificarUsuario(conta.garcomId, `O caixa devolveu a conta da mesa ${conta.mesa.numero}`, { contaId: conta.id });
  }
  return buscarConta(conta.id);
}

// Cancela uma conta sem consumo (ex.: cliente foi embora sem pedir), liberando a mesa
export async function cancelarConta(id) {
  const conta = await carregarConta(id);
  if (conta.status !== 'aberta') throw new ErroApi(409, 'Só é possível cancelar uma conta aberta');
  if (conta.pedidos.some((p) => p.status !== 'cancelado')) {
    throw new ErroApi(409, 'A conta tem pedidos válidos. Cancele os pedidos ou envie a conta ao caixa.');
  }

  await conta.update({ status: 'cancelada', fechadaEm: new Date() });
  emitirAtualizacao('conta:atualizada', resumoConta(conta));
  return buscarConta(conta.id);
}

// Caixa registra o pagamento e encerra a conta (a mesa fica livre)
export async function pagarConta(id, { formaPagamento, cobrarTaxaServico, valorRecebido } = {}, usuario) {
  const conta = await carregarConta(id);
  if (conta.status !== 'aguardando_pagamento') {
    throw new ErroApi(409, 'Esta conta não está aguardando pagamento');
  }
  if (!FORMAS_PAGAMENTO.includes(formaPagamento)) {
    throw new ErroApi(400, 'Escolha a forma de pagamento');
  }

  const subtotal = await recalcularConta(conta.id);
  const taxaServico = cobrarTaxaServico === true ? Math.round((subtotal * TAXA_SERVICO_PERCENTUAL) / 100) : 0;
  const total = subtotal + taxaServico;

  // No dinheiro calcula o troco; nos demais o valor recebido é o próprio total
  let recebido = total;
  if (formaPagamento === 'dinheiro') {
    recebido = Number(valorRecebido);
    if (!Number.isInteger(recebido) || recebido < total) {
      throw new ErroApi(400, `O valor recebido é menor que o total da conta (${moeda(total)})`);
    }
  }

  await conta.update({
    status: 'paga',
    subtotal,
    taxaServico,
    total,
    formaPagamento,
    valorRecebido: recebido,
    troco: recebido - total,
    caixaId: usuario.id,
    fechadaEm: new Date(),
  });
  emitirAtualizacao('conta:atualizada', resumoConta(conta));
  return buscarConta(conta.id);
}
