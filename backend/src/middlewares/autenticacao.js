import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';
import { Usuario } from '../models/index.js';
import { ErroApi } from '../utils/ErroApi.js';

// Gera o token de login com o id e o perfil do usuário
export function gerarToken(usuario) {
  return jwt.sign({ id: usuario.id, perfil: usuario.perfil }, config.jwtSegredo, {
    expiresIn: config.jwtExpiracao,
  });
}

// Valida o token e busca o usuário no banco (garante que ele ainda está ativo)
export async function usuarioDoToken(token) {
  let dados;
  try {
    dados = jwt.verify(token, config.jwtSegredo);
  } catch {
    throw new ErroApi(401, 'Sessão inválida ou expirada. Faça login novamente.');
  }
  const usuario = await Usuario.findByPk(dados.id);
  if (!usuario || !usuario.ativo) {
    throw new ErroApi(401, 'Usuário inativo ou inexistente');
  }
  return usuario;
}

// Middleware: exige o cabeçalho "Authorization: Bearer <token>"
export async function autenticar(req, res, next) {
  const [tipo, token] = (req.headers.authorization || '').split(' ');
  if (tipo !== 'Bearer' || !token) {
    throw new ErroApi(401, 'Faça login para continuar');
  }
  req.usuario = await usuarioDoToken(token);
  next();
}

// Middleware: libera a rota só para os perfis informados.
// O gerente tem acesso a todas as funções do sistema, então
// permitir() sem nenhum perfil significa "somente o gerente".
export function permitir(...perfis) {
  return (req, res, next) => {
    const { perfil } = req.usuario;
    if (perfil === 'gerente' || perfis.includes(perfil)) return next();
    throw new ErroApi(403, 'Seu perfil não tem acesso a esta função');
  };
}
