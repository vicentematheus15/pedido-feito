import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { Usuario } from '../models/index.js';
import { PERFIS } from '../models/Usuario.js';
import { ErroApi } from '../utils/ErroApi.js';

// Cadastro de usuários (todas as rotas são exclusivas do gerente)
export const rotasUsuarios = Router();

const TAMANHO_MINIMO_SENHA = 6;

async function montarDados(corpo = {}, { novo }) {
  const dados = {};
  if (corpo.nome !== undefined) dados.nome = String(corpo.nome).trim();
  if (corpo.login !== undefined) {
    dados.login = String(corpo.login).trim().toLowerCase();
    if (!/^[a-z0-9._-]{3,40}$/.test(dados.login)) {
      throw new ErroApi(400, 'O login deve ter de 3 a 40 caracteres, sem espaços (letras, números, ponto, hífen ou _)');
    }
  }
  if (corpo.perfil !== undefined) {
    if (!PERFIS.includes(corpo.perfil)) throw new ErroApi(400, 'Perfil inválido');
    dados.perfil = corpo.perfil;
  }
  if (corpo.ativo !== undefined) dados.ativo = Boolean(corpo.ativo);

  // Senha: obrigatória no cadastro; na edição só muda se for informada
  const senha = corpo.senha ? String(corpo.senha) : '';
  if (novo || senha) {
    if (senha.length < TAMANHO_MINIMO_SENHA) {
      throw new ErroApi(400, `A senha deve ter pelo menos ${TAMANHO_MINIMO_SENHA} caracteres`);
    }
    dados.senhaHash = await bcrypt.hash(senha, 10);
  }
  return dados;
}

rotasUsuarios.get('/', async (req, res) => {
  res.json(await Usuario.findAll({ order: [['ativo', 'DESC'], ['nome', 'ASC']] }));
});

rotasUsuarios.post('/', async (req, res) => {
  const dados = await montarDados(req.body, { novo: true });
  if (!dados.nome || !dados.login || !dados.perfil) throw new ErroApi(400, 'Informe nome, login e perfil');
  const usuario = await Usuario.create(dados);
  res.status(201).json(usuario);
});

rotasUsuarios.put('/:id', async (req, res) => {
  const usuario = await Usuario.findByPk(req.params.id);
  if (!usuario) throw new ErroApi(404, 'Usuário não encontrado');

  const dados = await montarDados(req.body, { novo: false });

  // Evita que o gerente perca o próprio acesso por engano
  if (usuario.id === req.usuario.id) {
    if (dados.ativo === false) throw new ErroApi(409, 'Você não pode desativar o seu próprio usuário');
    if (dados.perfil && dados.perfil !== 'gerente') throw new ErroApi(409, 'Você não pode tirar o seu próprio perfil de gerente');
  }

  await usuario.update(dados);
  res.json(usuario);
});
