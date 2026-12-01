import bcrypt from 'bcryptjs';
import { sequelize } from './conexao.js';
import { Usuario, Mesa, Categoria, Produto, Conta, Pedido, ItemPedido } from '../models/index.js';

export const SENHA_PADRAO = '123456';

const USUARIOS = [
  { nome: 'Carla Souza', login: 'gerente', perfil: 'gerente' },
  { nome: 'João Pereira', login: 'joao', perfil: 'garcom' },
  { nome: 'Marina Lima', login: 'marina', perfil: 'garcom' },
  { nome: 'Equipe Cozinha', login: 'cozinha', perfil: 'cozinha' },
  { nome: 'Rafael Costa', login: 'caixa', perfil: 'caixa' },
];

const QUANTIDADE_MESAS = 12;

// Preços em centavos
const CARDAPIO = [
  {
    categoria: 'Lanches',
    produtos: [
      ['X-Burger', 'Pão brioche, hambúrguer 150g, queijo, alface e tomate', 2490],
      ['X-Bacon', 'Pão brioche, hambúrguer 150g, queijo e bacon crocante', 2890],
      ['X-Salada', 'Hambúrguer 150g, queijo, alface, tomate e cebola roxa', 2290],
      ['Hambúrguer Vegetariano', 'Hambúrguer de grão-de-bico, queijo e rúcula', 2690],
    ],
  },
  {
    categoria: 'Pratos',
    produtos: [
      ['Filé à Parmegiana', 'Acompanha arroz branco e batata frita', 5490],
      ['Frango Grelhado', 'Peito de frango, arroz, feijão e salada', 3990],
      ['Feijoada Individual', 'Acompanha arroz, couve, farofa e laranja', 4290],
      ['Risoto de Cogumelos', 'Arroz arbóreo, mix de cogumelos e parmesão', 4690],
      ['Espaguete à Bolonhesa', 'Molho de tomate artesanal com carne moída', 3690],
    ],
  },
  {
    categoria: 'Porções',
    produtos: [
      ['Batata Frita', 'Porção de 400g', 2890],
      ['Calabresa Acebolada', 'Porção de 400g com pão', 3290],
      ['Isca de Frango', 'Porção de 400g com molho da casa', 3490],
      ['Polenta Frita', 'Porção de 400g', 2490],
    ],
  },
  {
    categoria: 'Bebidas',
    produtos: [
      ['Refrigerante Lata', '350ml', 690],
      ['Suco Natural', 'Laranja, limão, abacaxi ou maracujá (500ml)', 990],
      ['Água Mineral', '500ml', 490],
      ['Água com Gás', '500ml', 550],
      ['Cerveja Long Neck', '355ml', 1190],
    ],
  },
  {
    categoria: 'Sobremesas',
    produtos: [
      ['Pudim', 'Pudim de leite condensado', 1290],
      ['Petit Gâteau', 'Com sorvete de creme', 2190],
      ['Mousse de Maracujá', 'Porção individual', 1190],
      ['Sorvete', 'Duas bolas, sabores do dia', 1390],
    ],
  },
];

const CLIENTES = [
  'Ana', 'Bruno', 'Camila', 'Diego', 'Eduarda', 'Felipe', 'Gabriela', 'Henrique', 'Isabela',
  'Lucas', 'Mariana', 'Nicolas', 'Olívia', 'Pedro', 'Rafaela', 'Sérgio', 'Tatiane', 'Vinícius',
];
const FORMAS = ['dinheiro', 'credito', 'debito', 'pix'];
const OBSERVACOES = ['Sem cebola', 'Bem passado', 'Ao ponto', 'Sem gelo', 'Molho à parte', null, null, null];

// Gerador de números pseudoaleatórios com semente fixa: o histórico gerado é
// sempre o mesmo, o que facilita conferir os relatórios na apresentação.
function criarSorteio(semente) {
  let estado = semente;
  const proximo = () => {
    estado = (estado * 1664525 + 1013904223) % 4294967296;
    return estado / 4294967296;
  };
  return {
    numero: (min, max) => Math.floor(proximo() * (max - min + 1)) + min,
    item: (lista) => lista[Math.floor(proximo() * lista.length)],
    chance: (probabilidade) => proximo() < probabilidade,
  };
}

const minutos = (n) => n * 60 * 1000;

export async function popularBanco({ comHistorico = true } = {}) {
  // Apaga e recria todas as tabelas
  await sequelize.sync({ force: true });

  await sequelize.transaction(async (transaction) => {
    const senhaHash = await bcrypt.hash(SENHA_PADRAO, 10);
    const usuarios = [];
    for (const dados of USUARIOS) {
      usuarios.push(await Usuario.create({ ...dados, senhaHash }, { transaction }));
    }

    const mesas = [];
    for (let numero = 1; numero <= QUANTIDADE_MESAS; numero++) {
      mesas.push(await Mesa.create({ numero }, { transaction }));
    }

    const produtos = [];
    for (const [ordem, grupo] of CARDAPIO.entries()) {
      const categoria = await Categoria.create({ nome: grupo.categoria, ordem }, { transaction });
      for (const [nome, descricao, preco] of grupo.produtos) {
        produtos.push(await Produto.create({ nome, descricao, preco, categoriaId: categoria.id }, { transaction }));
      }
    }

    if (comHistorico) {
      const garcons = usuarios.filter((u) => u.perfil === 'garcom');
      const caixa = usuarios.find((u) => u.perfil === 'caixa');
      await gerarHistorico({ mesas, produtos, garcons, caixa, transaction });
    }
  });
}

// Cria um pedido com itens sorteados (ou com os itens informados)
async function criarPedido({ conta, garcom, criadoEm, status, produtos, sorteio, transaction, itensFixos }) {
  const escolhidos = itensFixos ?? sortearItens(produtos, sorteio);
  const linhas = escolhidos.map(({ produto, quantidade, observacao }) => ({
    produtoId: produto.id,
    nomeProduto: produto.nome,
    precoUnitario: produto.preco,
    quantidade,
    observacao: observacao ?? null,
    subtotal: produto.preco * quantidade,
  }));
  const total = linhas.reduce((soma, linha) => soma + linha.subtotal, 0);

  const etapas = {};
  const depois = (min) => new Date(criadoEm.getTime() + minutos(min));
  if (['em_preparo', 'pronto', 'entregue'].includes(status)) etapas.iniciadoEm = depois(2);
  if (['pronto', 'entregue'].includes(status)) etapas.prontoEm = depois(14);
  if (status === 'entregue') etapas.entregueEm = depois(16);
  if (status === 'cancelado') {
    etapas.canceladoEm = depois(3);
    etapas.motivoCancelamento = 'Cliente desistiu do pedido';
    etapas.canceladoPorId = garcom.id;
  }

  const pedido = await Pedido.create(
    { contaId: conta.id, garcomId: garcom.id, status, total, criadoEm, ...etapas },
    { transaction },
  );
  for (const linha of linhas) {
    await ItemPedido.create({ ...linha, pedidoId: pedido.id, criadoEm }, { transaction });
  }
  return pedido;
}

function sortearItens(produtos, sorteio) {
  const quantidadeItens = sorteio.numero(1, 4);
  const usados = new Set();
  const itens = [];
  while (itens.length < quantidadeItens) {
    const produto = sorteio.item(produtos);
    if (usados.has(produto.id)) continue;
    usados.add(produto.id);
    itens.push({ produto, quantidade: sorteio.numero(1, 3), observacao: sorteio.item(OBSERVACOES) });
  }
  return itens;
}

async function gerarHistorico({ mesas, produtos, garcons, caixa, transaction }) {
  const sorteio = criarSorteio(2026);
  const agora = new Date();

  // ---- Atendimentos já encerrados nos últimos 7 dias ----
  const inicios = [];
  for (let diasAtras = 7; diasAtras >= 1; diasAtras--) {
    const quantidade = sorteio.numero(5, 9);
    for (let i = 0; i < quantidade; i++) {
      const dia = new Date(agora);
      dia.setDate(dia.getDate() - diasAtras);
      const almoco = sorteio.chance(0.5);
      dia.setHours(almoco ? sorteio.numero(11, 13) : sorteio.numero(18, 21), sorteio.numero(0, 59), 0, 0);
      inicios.push(dia);
    }
  }
  // Alguns atendimentos encerrados hoje, nas últimas horas
  for (let i = 0; i < 3; i++) {
    inicios.push(new Date(agora.getTime() - minutos(sorteio.numero(120, 360))));
  }

  for (const inicio of inicios) {
    const garcom = sorteio.item(garcons);
    const conta = await Conta.create(
      {
        mesaId: sorteio.item(mesas).id,
        garcomId: garcom.id,
        nomeCliente: sorteio.item(CLIENTES),
        status: 'aberta',
        criadoEm: inicio,
      },
      { transaction },
    );

    let subtotal = 0;
    let ultimoPedido = inicio;
    const quantidadePedidos = sorteio.numero(1, 3);
    for (let p = 0; p < quantidadePedidos; p++) {
      ultimoPedido = new Date(inicio.getTime() + minutos(p * sorteio.numero(20, 35)));
      const status = sorteio.chance(0.05) ? 'cancelado' : 'entregue';
      const pedido = await criarPedido({ conta, garcom, criadoEm: ultimoPedido, status, produtos, sorteio, transaction });
      if (status !== 'cancelado') subtotal += pedido.total;
    }

    if (subtotal === 0) {
      await conta.update({ status: 'cancelada', fechadaEm: new Date(ultimoPedido.getTime() + minutos(5)) }, { transaction });
      continue;
    }

    const taxaServico = sorteio.chance(0.7) ? Math.round(subtotal * 0.1) : 0;
    const total = subtotal + taxaServico;
    const formaPagamento = sorteio.item(FORMAS);
    const valorRecebido = formaPagamento === 'dinheiro' ? Math.ceil(total / 5000) * 5000 : total;
    const solicitadaEm = new Date(ultimoPedido.getTime() + minutos(sorteio.numero(25, 50)));

    await conta.update(
      {
        status: 'paga',
        subtotal,
        taxaServico,
        total,
        formaPagamento,
        valorRecebido,
        troco: valorRecebido - total,
        caixaId: caixa.id,
        solicitadaEm,
        fechadaEm: new Date(solicitadaEm.getTime() + minutos(5)),
      },
      { transaction },
    );
  }

  // ---- Situação atual do salão (para a demonstração) ----
  const [joao, marina] = garcons;
  const produto = (nome) => produtos.find((p) => p.nome === nome);
  const haMinutos = (n) => new Date(agora.getTime() - minutos(n));

  async function abrirConta(numeroMesa, nomeCliente, garcom, aberturaHaMinutos) {
    return Conta.create(
      {
        mesaId: mesas[numeroMesa - 1].id,
        garcomId: garcom.id,
        nomeCliente,
        status: 'aberta',
        criadoEm: haMinutos(aberturaHaMinutos),
      },
      { transaction },
    );
  }

  async function lancar(conta, garcom, haQuantosMinutos, status, itens) {
    return criarPedido({
      conta,
      garcom,
      criadoEm: haMinutos(haQuantosMinutos),
      status,
      transaction,
      itensFixos: itens.map(([nome, quantidade, observacao]) => ({ produto: produto(nome), quantidade, observacao })),
    });
  }

  async function atualizarSubtotal(conta) {
    const pedidos = await Pedido.findAll({ where: { contaId: conta.id }, transaction });
    const subtotal = pedidos.filter((p) => p.status !== 'cancelado').reduce((s, p) => s + p.total, 0);
    await conta.update({ subtotal, total: subtotal }, { transaction });
  }

  // Mesa 2: pedido acabou de chegar na cozinha
  const mesa2 = await abrirConta(2, 'Fernanda', joao, 6);
  await lancar(mesa2, joao, 3, 'recebido', [
    ['X-Bacon', 2, 'Sem cebola'],
    ['Batata Frita', 1],
    ['Refrigerante Lata', 2],
  ]);
  await atualizarSubtotal(mesa2);

  // Mesa 4: um pedido já entregue e outro em preparo há bastante tempo (atrasado)
  const mesa4 = await abrirConta(4, 'Roberto', marina, 50);
  await lancar(mesa4, marina, 45, 'entregue', [
    ['Cerveja Long Neck', 2],
    ['Calabresa Acebolada', 1],
  ]);
  await lancar(mesa4, marina, 18, 'em_preparo', [
    ['Filé à Parmegiana', 1, 'Bem passado'],
    ['Frango Grelhado', 1],
  ]);
  await atualizarSubtotal(mesa4);

  // Mesa 5: pedido pronto esperando o garçom levar
  const mesa5 = await abrirConta(5, 'Juliana', joao, 25);
  const pedidoPronto = await lancar(mesa5, joao, 15, 'pronto', [
    ['Risoto de Cogumelos', 1],
    ['Suco Natural', 1, 'Maracujá, sem açúcar'],
  ]);
  await pedidoPronto.update({ prontoEm: haMinutos(1) }, { transaction });
  await atualizarSubtotal(mesa5);

  // Mesa 8: cliente já pediu a conta, aguardando o caixa
  const mesa8 = await abrirConta(8, 'Paulo', marina, 80);
  await lancar(mesa8, marina, 75, 'entregue', [
    ['Feijoada Individual', 2],
    ['Água Mineral', 2],
  ]);
  await lancar(mesa8, marina, 40, 'entregue', [
    ['Pudim', 1],
    ['Petit Gâteau', 1],
  ]);
  await atualizarSubtotal(mesa8);
  await mesa8.update({ status: 'aguardando_pagamento', solicitadaEm: haMinutos(4) }, { transaction });
}
