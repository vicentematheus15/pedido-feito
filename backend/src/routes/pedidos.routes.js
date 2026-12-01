import { Router } from 'express';
import { permitir } from '../middlewares/autenticacao.js';
import { cancelarPedido } from '../services/pedidoService.js';

export const rotasPedidos = Router();

// POST /api/pedidos/:id/cancelar  { motivo }
rotasPedidos.post('/:id/cancelar', permitir('garcom'), async (req, res) => {
  const pedido = await cancelarPedido(req.params.id, req.body?.motivo, req.usuario);
  res.json(pedido);
});
