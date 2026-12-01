import { Router } from 'express';
import { gerarResumo, listarPedidos } from '../services/relatorioService.js';

// Relatórios (todas as rotas são exclusivas do gerente)
export const rotasRelatorios = Router();

// GET /api/relatorios/resumo?inicio=...&fim=...
rotasRelatorios.get('/resumo', async (req, res) => {
  res.json(await gerarResumo(req.query));
});

// GET /api/relatorios/pedidos?inicio&fim&mesa&garcomId&status&formaPagamento&valorMin&valorMax
rotasRelatorios.get('/pedidos', async (req, res) => {
  res.json(await listarPedidos(req.query));
});
