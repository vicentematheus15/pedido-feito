// Relatórios da gerência
import { Op, fn, col, literal } from 'sequelize';
import { Conta, ItemPedido, Mesa, Pedido, Usuario } from '../models/index.js';
import { FORMAS_PAGAMENTO } from '../models/Conta.js';
import { STATUS_PEDIDO } from '../models/Pedido.js';
import { ErroApi } from '../utils/ErroApi.js';

const LIMITE_PEDIDOS = 500;

// Converte o período recebido (texto ISO) em datas. Sem período = hoje.
export function lerPeriodo({ inicio, fim } = {}) {
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  const dataInicio = inicio ? new Date(inicio) : hoje;
  const dataFim = fim ? new Date(fim) : new Date();
  if (Number.isNaN(dataInicio.getTime()) || Number.isNaN(dataFim.getTime())) {
    throw new ErroApi(400, 'Período inválido');
  }
  if (dataInicio > dataFim) throw new ErroApi(400, 'A data inicial deve ser anterior à data final');
  return { inicio: dataInicio, fim: dataFim };
}

const somar = (lista, campo) => lista.reduce((soma, item) => soma + Number(item[campo] || 0), 0);

// Indicadores do painel da gerência para o período
export async function gerarResumo(filtros) {
  const { inicio, fim } = lerPeriodo(filtros);
  const periodo = { [Op.between]: [inicio, fim] };

  // Faturamento: contas pagas no período
  const contasPagas = await Conta.findAll({
    where: { status: 'paga', fechadaEm: periodo },
    attributes: ['total', 'taxaServico', 'formaPagamento'],
    raw: true,
  });
  const faturamento = somar(contasPagas, 'total');
  const porFormaPagamento = FORMAS_PAGAMENTO.map((forma) => {
    const daForma = contasPagas.filter((c) => c.formaPagamento === forma);
    return { forma, quantidade: daForma.length, valor: somar(daForma, 'total') };
  });

  // Pedidos lançados no período
  const pedidos = await Pedido.findAll({
    where: { criadoEm: periodo },
    attributes: ['id', 'status', 'total', 'criadoEm', 'garcomId'],
    include: [{ model: Usuario, as: 'garcom', attributes: ['id', 'nome'] }],
  });
  const validos = pedidos.filter((p) => p.status !== 'cancelado');

  // Vendas por hora do dia (agrupadas aqui, no horário local do servidor)
  const vendasPorHora = Array.from({ length: 24 }, (_, hora) => ({ hora, pedidos: 0, valor: 0 }));
  validos.forEach((pedido) => {
    const hora = new Date(pedido.criadoEm).getHours();
    vendasPorHora[hora].pedidos += 1;
    vendasPorHora[hora].valor += pedido.total;
  });

  // Vendas por garçom
  const porGarcomMapa = new Map();
  validos.forEach((pedido) => {
    const atual = porGarcomMapa.get(pedido.garcomId) ?? { garcom: pedido.garcom, pedidos: 0, valor: 0 };
    atual.pedidos += 1;
    atual.valor += pedido.total;
    porGarcomMapa.set(pedido.garcomId, atual);
  });
  const porGarcom = [...porGarcomMapa.values()].sort((a, b) => b.valor - a.valor);

  // Itens mais vendidos (soma feita pelo banco com GROUP BY)
  const maisVendidos = await ItemPedido.findAll({
    attributes: [
      'nomeProduto',
      [fn('SUM', col('quantidade')), 'quantidade'],
      [fn('SUM', col('ItemPedido.subtotal')), 'valor'],
    ],
    include: [
      {
        model: Pedido,
        as: 'pedido',
        attributes: [],
        where: { status: { [Op.ne]: 'cancelado' }, criadoEm: periodo },
      },
    ],
    group: ['nomeProduto'],
    order: [[literal('quantidade'), 'DESC'], [literal('valor'), 'DESC']],
    limit: 5,
    subQuery: false,
    raw: true,
  });

  // Situação do salão neste momento (não depende do período)
  const [mesasOcupadas, contasAguardando, pedidosNaCozinha] = await Promise.all([
    Conta.count({ where: { status: ['aberta', 'aguardando_pagamento'] } }),
    Conta.count({ where: { status: 'aguardando_pagamento' } }),
    Pedido.count({ where: { status: ['recebido', 'em_preparo'] } }),
  ]);

  return {
    periodo: { inicio, fim },
    faturamento,
    contasPagas: contasPagas.length,
    ticketMedio: contasPagas.length ? Math.round(faturamento / contasPagas.length) : 0,
    taxaServico: somar(contasPagas, 'taxaServico'),
    pedidos: validos.length,
    pedidosCancelados: pedidos.length - validos.length,
    porFormaPagamento,
    vendasPorHora,
    porGarcom,
    maisVendidos: maisVendidos.map((item) => ({
      nomeProduto: item.nomeProduto,
      quantidade: Number(item.quantidade),
      valor: Number(item.valor),
    })),
    agora: { mesasOcupadas, contasAguardando, pedidosNaCozinha },
  };
}

// Lista de pedidos com filtros combinados
// Filtros: inicio, fim, mesa (número), garcomId, status, formaPagamento, valorMin, valorMax (centavos)
export async function listarPedidos(filtros = {}) {
  const { inicio, fim } = lerPeriodo(filtros);
  const where = { criadoEm: { [Op.between]: [inicio, fim] } };

  if (filtros.status) {
    if (!STATUS_PEDIDO.includes(filtros.status)) throw new ErroApi(400, 'Status inválido');
    where.status = filtros.status;
  }
  if (filtros.garcomId) where.garcomId = Number(filtros.garcomId);

  const valorMin = Number.parseInt(filtros.valorMin, 10);
  const valorMax = Number.parseInt(filtros.valorMax, 10);
  if (Number.isInteger(valorMin) || Number.isInteger(valorMax)) {
    where.total = {};
    if (Number.isInteger(valorMin)) where.total[Op.gte] = valorMin;
    if (Number.isInteger(valorMax)) where.total[Op.lte] = valorMax;
  }

  // Filtros que dependem da conta (mesa e forma de pagamento): primeiro
  // descobre quais contas atendem, depois filtra os pedidos dessas contas.
  if (filtros.mesa || filtros.formaPagamento) {
    const whereConta = {};
    if (filtros.formaPagamento) whereConta.formaPagamento = filtros.formaPagamento;
    if (filtros.mesa) {
      const mesa = await Mesa.findOne({ where: { numero: Number.parseInt(filtros.mesa, 10) || 0 } });
      whereConta.mesaId = mesa ? mesa.id : -1;
    }
    const contas = await Conta.findAll({ where: whereConta, attributes: ['id'], raw: true });
    where.contaId = contas.map((c) => c.id);
  }

  const pedidos = await Pedido.findAll({
    where,
    include: [
      { model: ItemPedido, as: 'itens', separate: true, order: [['id', 'ASC']] },
      { model: Usuario, as: 'garcom', attributes: ['id', 'nome'] },
      {
        model: Conta,
        as: 'conta',
        attributes: ['id', 'nomeCliente', 'status', 'formaPagamento'],
        include: [{ model: Mesa, as: 'mesa', attributes: ['id', 'numero'] }],
      },
    ],
    order: [['criadoEm', 'DESC']],
    limit: LIMITE_PEDIDOS + 1,
  });

  const limitado = pedidos.length > LIMITE_PEDIDOS;
  const lista = pedidos.slice(0, LIMITE_PEDIDOS);
  const validos = lista.filter((p) => p.status !== 'cancelado');

  return {
    pedidos: lista,
    limitado,
    totais: { quantidade: lista.length, valor: somar(validos, 'total') },
  };
}
