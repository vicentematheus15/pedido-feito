import { Router } from 'express';
import { autenticar, permitir } from '../middlewares/autenticacao.js';
import { rotasAuth } from './auth.routes.js';
import { rotasMesas } from './mesas.routes.js';
import { rotasCardapio } from './cardapio.routes.js';
import { rotasContas } from './contas.routes.js';
import { rotasPedidos } from './pedidos.routes.js';
import { rotasUsuarios } from './usuarios.routes.js';
import { rotasRelatorios } from './relatorios.routes.js';

export const rotas = Router();

// Verificação simples de que a API está no ar
rotas.get('/saude', (req, res) => {
  res.json({ status: 'ok', horario: new Date().toISOString() });
});

// Rotas públicas
rotas.use('/auth', rotasAuth);

// Daqui para baixo, todas as rotas exigem login
rotas.use(autenticar);
rotas.use('/mesas', rotasMesas);
rotas.use('/contas', rotasContas);
rotas.use('/pedidos', rotasPedidos);
rotas.use('/usuarios', permitir(), rotasUsuarios); // permitir() sem perfis = só gerente
rotas.use('/relatorios', permitir(), rotasRelatorios);
rotas.use('/', rotasCardapio);
