import { ValidationError, UniqueConstraintError, ForeignKeyConstraintError } from 'sequelize';
import { ErroApi } from '../utils/ErroApi.js';

// Rota da API que não existe
export function rotaNaoEncontrada(req, res) {
  res.status(404).json({ erro: `Rota não encontrada: ${req.method} ${req.originalUrl}` });
}

// Tratador central de erros: toda exceção lançada nas rotas chega aqui
// (no Express 5, erros em funções async são encaminhados automaticamente).
// Os 4 parâmetros são obrigatórios para o Express reconhecer como tratador de erros.
// eslint-disable-next-line no-unused-vars
export function tratarErros(erro, req, res, next) {
  if (erro instanceof ErroApi) {
    return res.status(erro.status).json({ erro: erro.message });
  }
  if (erro instanceof UniqueConstraintError || erro instanceof ValidationError) {
    const mensagem = erro.errors?.[0]?.message || 'Dados inválidos';
    return res.status(erro instanceof UniqueConstraintError ? 409 : 400).json({ erro: mensagem });
  }
  if (erro instanceof ForeignKeyConstraintError) {
    return res.status(409).json({ erro: 'Este registro está ligado a outros dados e não pode ser alterado/excluído' });
  }
  if (erro.type === 'entity.parse.failed') {
    return res.status(400).json({ erro: 'JSON inválido no corpo da requisição' });
  }

  console.error(erro);
  res.status(500).json({ erro: 'Erro interno no servidor' });
}
