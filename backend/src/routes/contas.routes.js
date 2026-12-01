import { Router } from 'express';
import { permitir } from '../middlewares/autenticacao.js';
import { abrirConta, buscarConta } from '../services/contaService.js';
import { criarPedido } from '../services/pedidoService.js';

export const rotasContas = Router();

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
