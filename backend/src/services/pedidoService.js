// Regras de negócio do PEDIDO
import { sequelize } from '../database/conexao.js';
import { Conta, Mesa, Pedido, ItemPedido, Produto, Usuario } from '../models/index.js';
import { ErroApi } from '../utils/ErroApi.js';
import { recalcularConta } from './contaService.js';

// Dados que acompanham o pedido nas respostas (itens, garçom, mesa e cliente)
export const INCLUIR_DETALHES_PEDIDO = [
  { model: ItemPedido, as: 'itens' },
  { model: Usuario, as: 'garcom', attributes: ['id', 'nome'] },
  { model: Usuario, as: 'canceladoPor', attributes: ['id', 'nome'] },
  {
    model: Conta,
    as: 'conta',
    attributes: ['id', 'nomeCliente', 'status', 'mesaId'],
    include: [{ model: Mesa, as: 'mesa', attributes: ['id', 'numero'] }],
  },
];

export async function buscarPedido(id) {
  const pedido = await Pedido.findByPk(id, {
    include: INCLUIR_DETALHES_PEDIDO,
    order: [[{ model: ItemPedido, as: 'itens' }, 'id', 'ASC']],
  });
  if (!pedido) throw new ErroApi(404, 'Pedido não encontrado');
  return pedido;
}

// Cria um pedido na conta da mesa.
// itens = [{ produtoId, quantidade, observacao }]
export async function criarPedido(contaId, itens, usuario) {
  const conta = await Conta.findByPk(contaId);
  if (!conta) throw new ErroApi(404, 'Conta não encontrada');
  if (conta.status !== 'aberta') {
    throw new ErroApi(409, 'Esta conta não está aberta para novos pedidos');
  }
  if (!Array.isArray(itens) || itens.length === 0) {
    throw new ErroApi(400, 'O pedido precisa ter pelo menos um item');
  }

  // Busca os produtos de uma vez só
  const ids = [...new Set(itens.map((item) => Number(item.produtoId)))];
  const produtos = await Produto.findAll({ where: { id: ids } });
  const produtoPorId = new Map(produtos.map((produto) => [produto.id, produto]));

  // Monta cada item copiando o nome e o preço atuais do produto
  const linhas = itens.map((item) => {
    const produto = produtoPorId.get(Number(item.produtoId));
    if (!produto) throw new ErroApi(400, 'Produto não encontrado no cardápio');
    if (!produto.disponivel) throw new ErroApi(409, `"${produto.nome}" está indisponível no momento`);

    const quantidade = Number(item.quantidade);
    if (!Number.isInteger(quantidade) || quantidade < 1 || quantidade > 99) {
      throw new ErroApi(400, `Quantidade inválida para "${produto.nome}"`);
    }

    const observacao = String(item.observacao ?? '').trim().slice(0, 200) || null;
    return {
      produtoId: produto.id,
      nomeProduto: produto.nome,
      precoUnitario: produto.preco,
      quantidade,
      observacao,
      subtotal: produto.preco * quantidade,
    };
  });
  const total = linhas.reduce((soma, linha) => soma + linha.subtotal, 0);

  // Pedido, itens e total da conta são gravados juntos (tudo ou nada)
  const pedido = await sequelize.transaction(async (transaction) => {
    const novo = await Pedido.create({ contaId: conta.id, garcomId: usuario.id, total }, { transaction });
    await ItemPedido.bulkCreate(
      linhas.map((linha) => ({ ...linha, pedidoId: novo.id })),
      { transaction },
    );
    await recalcularConta(conta.id, transaction);
    return novo;
  });

  return buscarPedido(pedido.id);
}

// Cancela um pedido.
// - Garçom: só enquanto o pedido está "recebido" (a cozinha ainda não começou).
// - Gerente: em qualquer etapa, desde que a conta não esteja paga, informando o motivo.
export async function cancelarPedido(id, motivo, usuario) {
  const pedido = await Pedido.findByPk(id, { include: [{ model: Conta, as: 'conta' }] });
  if (!pedido) throw new ErroApi(404, 'Pedido não encontrado');
  if (pedido.status === 'cancelado') throw new ErroApi(409, 'Este pedido já foi cancelado');
  if (!['aberta', 'aguardando_pagamento'].includes(pedido.conta.status)) {
    throw new ErroApi(409, 'A conta desta mesa já foi encerrada');
  }

  const ehGerente = usuario.perfil === 'gerente';
  if (!ehGerente && pedido.status !== 'recebido') {
    throw new ErroApi(403, 'A cozinha já começou este pedido. Somente o gerente pode cancelá-lo.');
  }

  const motivoLimpo = String(motivo ?? '').trim().slice(0, 200);
  if (ehGerente && !motivoLimpo) throw new ErroApi(400, 'Informe o motivo do cancelamento');

  await sequelize.transaction(async (transaction) => {
    await pedido.update(
      {
        status: 'cancelado',
        motivoCancelamento: motivoLimpo || null,
        canceladoPorId: usuario.id,
        canceladoEm: new Date(),
      },
      { transaction },
    );
    await recalcularConta(pedido.contaId, transaction);
  });

  return buscarPedido(pedido.id);
}
