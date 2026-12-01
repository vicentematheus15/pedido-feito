import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { config } from './config/env.js';
import { rotas } from './routes/index.js';
import { rotaNaoEncontrada, tratarErros } from './middlewares/erros.js';

export const app = express();

app.use(express.json());

// Todas as rotas da API ficam sob /api
app.use('/api', rotas);
app.use('/api', rotaNaoEncontrada);

// Modo apresentação/produção: se o frontend já foi compilado (npm run build),
// o próprio backend entrega as telas. Assim tudo roda em uma única porta.
const pastaFrontend = path.resolve(config.raizBackend, '../frontend/dist');
export const frontendCompilado = fs.existsSync(path.join(pastaFrontend, 'index.html'));

if (frontendCompilado) {
  app.use(express.static(pastaFrontend));
  // Qualquer outro endereço (ex.: /garcom/conta/5) devolve o index.html,
  // e o React Router decide qual tela mostrar.
  app.use((req, res, next) => {
    if (req.method !== 'GET' || req.path.startsWith('/socket.io')) return next();
    res.sendFile(path.join(pastaFrontend, 'index.html'));
  });
}

app.use(tratarErros);
