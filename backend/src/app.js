import express from 'express';
import { rotas } from './routes/index.js';
import { rotaNaoEncontrada, tratarErros } from './middlewares/erros.js';

export const app = express();

app.use(express.json());

// Todas as rotas da API ficam sob /api
app.use('/api', rotas);
app.use('/api', rotaNaoEncontrada);

app.use(tratarErros);
