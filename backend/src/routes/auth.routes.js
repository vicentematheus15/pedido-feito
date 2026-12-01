import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { Usuario } from '../models/index.js';
import { autenticar, gerarToken } from '../middlewares/autenticacao.js';
import { ErroApi } from '../utils/ErroApi.js';

export const rotasAuth = Router();

// POST /api/auth/login  { login, senha }  ->  { token, usuario }
rotasAuth.post('/login', async (req, res) => {
  const { login, senha } = req.body ?? {};
  if (!login || !senha) throw new ErroApi(400, 'Informe usuário e senha');

  const usuario = await Usuario.findOne({ where: { login: String(login).trim().toLowerCase() } });
  const senhaConfere = usuario && (await bcrypt.compare(String(senha), usuario.senhaHash));
  if (!senhaConfere) throw new ErroApi(401, 'Usuário ou senha inválidos');
  if (!usuario.ativo) throw new ErroApi(403, 'Usuário desativado. Procure a gerência.');

  res.json({ token: gerarToken(usuario), usuario });
});

// GET /api/auth/me  ->  dados do usuário logado
rotasAuth.get('/me', autenticar, (req, res) => {
  res.json(req.usuario);
});
