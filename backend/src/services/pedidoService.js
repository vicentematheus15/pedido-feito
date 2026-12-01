// Regras de negócio do PEDIDO
import { sequelize } from '../database/conexao.js';
import { Conta, Mesa, Pedido, ItemPedido, Produto, Usuario } from '../models/index.js';
import { ErroApi } from '../utils/ErroApi.js';
import { recalcularConta } from './contaService.js';
import { emitirAtualizacao, notificarUsuario } from '../socket/index.js';

// Dados mínimos enviados nos eventos de tempo real
const resumoPedido = (pedido) => ({ id: pedido.id, contaId: pedido.contaId, status: pedido.status });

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

  const completo = await buscarPedido(pedido.id);
  emitirAtualizacao('pedido:criado', completo);
  return completo;
}

// Pedidos que aparecem no painel da cozinha (do mais antigo para o mais novo)
export async function listarPedidosCozinha() {
  return Pedido.findAll({
    where: { status: ['recebido', 'em_preparo', 'pronto'] },
    include: INCLUIR_DETALHES_PEDIDO,
    order: [
      ['criadoEm', 'ASC'],
      [{ model: ItemPedido, as: 'itens' }, 'id', 'ASC'],
    ],
  });
}

// Mudanças de etapa permitidas: destino -> de quais etapas e quem pode fazer.
// (O gerente pode fazer qualquer uma.)
const TRANSICOES = {
  em_preparo: { de: ['recebido', 'pronto'], perfis: ['cozinha'] }, // "pronto -> em preparo" desfaz um engano
  pronto: { de: ['em_preparo'], perfis: ['cozinha'] },
  entregue: { de: ['pronto'], perfis: ['garcom'] },
  recebido: { de: ['em_preparo'], perfis: ['cozinha'] }, // desfaz "iniciar preparo"
};

export async function atualizarStatusPedido(id, novoStatus, usuario) {
  const regra = TRANSICOES[novoStatus];
  if (!regra) throw new ErroApi(400, 'Situação de pedido inválida');

  const pedido = await Pedido.findByPk(id, {
    include: [{ model: Conta, as: 'conta', include: [{ model: Mesa, as: 'mesa' }] }],
  });
  if (!pedido) throw new ErroApi(404, 'Pedido não encontrado');

  if (usuario.perfil !== 'gerente' && !regra.perfis.includes(usuario.perfil)) {
    throw new ErroApi(403, 'Seu perfil não pode fazer esta mudança no pedido');
  }
  if (!regra.de.includes(pedido.status)) {
    throw new ErroApi(409, `Não é possível mudar um pedido de "${pedido.status}" para "${novoStatus}"`);
  }

  // Registra o horário de cada etapa (ou limpa, quando a etapa é desfeita)
  const agora = new Date();
  const mudancas = { status: novoStatus };
  if (novoStatus === 'em_preparo') {
    if (pedido.status === 'recebido') mudancas.iniciadoEm = agora;
    else mudancas.prontoEm = null;
  }
  if (novoStatus === 'recebido') mudancas.iniciadoEm = null;
  if (novoStatus === 'pronto') mudancas.prontoEm = agora;
  if (novoStatus === 'entregue') mudancas.entregueEm = agora;
  await pedido.update(mudancas);

  emitirAtualizacao('pedido:atualizado', resumoPedido(pedido));
  if (novoStatus === 'pronto') {
    notificarUsuario(pedido.garcomId, `Pedido #${pedido.id} da mesa ${pedido.conta.mesa.numero} está pronto!`, {
      tipo: 'pedido-pronto',
      contaId: pedido.contaId,
    });
  }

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

  emitirAtualizacao('pedido:atualizado', resumoPedido(pedido));
  return buscarPedido(pedido.id);
}
