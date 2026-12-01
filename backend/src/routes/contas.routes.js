import { Router } from 'express';
import { permitir } from '../middlewares/autenticacao.js';
import {
  abrirConta,
  buscarConta,
  cancelarConta,
  listarContas,
  pagarConta,
  reabrirConta,
  solicitarConta,
} from '../services/contaService.js';
import { criarPedido } from '../services/pedidoService.js';

export const rotasContas = Router();

// GET /api/contas?status=aguardando_pagamento  |  ?status=paga&hoje=1
rotasContas.get('/', permitir('caixa'), async (req, res) => {
  res.json(await listarContas({ status: req.query.status, hoje: req.query.hoje === '1' }));
});

// GET /api/contas/:id  ->  conta com todos os pedidos
rotasContas.get('/:id', permitir('garcom', 'caixa'), async (req, res) => {
  res.json(await buscarConta(req.params.id));
});

// POST /api/contas  { mesaId, nomeCliente }  ->  abre a mesa
rotasContas.post('/', permitir('garcom'), async (req, res) => {
  const conta = await abrirConta(req.body ?? {}, req.usuario);
  res.status(201).json(conta);
});

// POST /api/contas/:id/pedidos  { itens: [{ produtoId, quantidade, observacao }] }
rotasContas.post('/:id/pedidos', permitir('garcom'), async (req, res) => {
  const pedido = await criarPedido(req.params.id, req.body?.itens, req.usuario);
  res.status(201).json(pedido);
});

// POST /api/contas/:id/solicitar  ->  garçom pede a conta (vai para o caixa)
rotasContas.post('/:id/solicitar', permitir('garcom'), async (req, res) => {
  res.json(await solicitarConta(req.params.id));
});

// POST /api/contas/:id/reabrir  ->  volta a conta para o garçom
rotasContas.post('/:id/reabrir', permitir('garcom', 'caixa'), async (req, res) => {
  res.json(await reabrirConta(req.params.id, req.usuario));
});

// POST /api/contas/:id/cancelar  ->  libera a mesa de uma conta sem consumo
rotasContas.post('/:id/cancelar', permitir('garcom'), async (req, res) => {
  res.json(await cancelarConta(req.params.id));
});

// POST /api/contas/:id/pagar  { formaPagamento, cobrarTaxaServico, valorRecebido }
rotasContas.post('/:id/pagar', permitir('caixa'), async (req, res) => {
  res.json(await pagarConta(req.params.id, req.body ?? {}, req.usuario));
});
