import { Router } from 'express';
import { permitir } from '../middlewares/autenticacao.js';
import { atualizarStatusPedido, cancelarPedido, listarPedidosCozinha } from '../services/pedidoService.js';

export const rotasPedidos = Router();

// GET /api/pedidos/cozinha  ->  pedidos recebidos, em preparo e prontos
rotasPedidos.get('/cozinha', permitir('cozinha'), async (req, res) => {
  res.json(await listarPedidosCozinha());
});

// PATCH /api/pedidos/:id/status  { status }
// Cozinha: recebido -> em_preparo -> pronto | Garçom: pronto -> entregue
rotasPedidos.patch('/:id/status', permitir('cozinha', 'garcom'), async (req, res) => {
  const pedido = await atualizarStatusPedido(req.params.id, req.body?.status, req.usuario);
  res.json(pedido);
});

// POST /api/pedidos/:id/cancelar  { motivo }
rotasPedidos.post('/:id/cancelar', permitir('garcom'), async (req, res) => {
  const pedido = await cancelarPedido(req.params.id, req.body?.motivo, req.usuario);
  res.json(pedido);
});
