import { Router } from 'express';
import { rotasAuth } from './auth.routes.js';

export const rotas = Router();

// Verificação simples de que a API está no ar
rotas.get('/saude', (req, res) => {
  res.json({ status: 'ok', horario: new Date().toISOString() });
});

rotas.use('/auth', rotasAuth);
