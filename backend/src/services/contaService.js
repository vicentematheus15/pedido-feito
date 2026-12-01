// Regras de negócio da CONTA da mesa
import { Conta, Mesa, Pedido, ItemPedido, Usuario } from '../models/index.js';
import { ErroApi } from '../utils/ErroApi.js';
import { emitirAtualizacao } from '../socket/index.js';

// Contas que mantêm a mesa ocupada
export const STATUS_CONTA_EM_ANDAMENTO = ['aberta', 'aguardando_pagamento'];

const RESUMO_USUARIO = ['id', 'nome'];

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

// Dados mínimos enviados nos eventos de tempo real
export const resumoConta = (conta) => ({ id: conta.id, mesaId: conta.mesaId, status: conta.status });
