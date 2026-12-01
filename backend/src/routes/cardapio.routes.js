import { Router } from 'express';
import { Categoria, Produto } from '../models/index.js';

export const rotasCardapio = Router();

// GET /api/cardapio  ->  categorias com seus produtos
// ?disponiveis=1 traz apenas os produtos disponíveis (usado pelo garçom)
rotasCardapio.get('/cardapio', async (req, res) => {
  const somenteDisponiveis = req.query.disponiveis === '1';
  const categorias = await Categoria.findAll({
    include: [
      {
        model: Produto,
        as: 'produtos',
        required: false,
        ...(somenteDisponiveis && { where: { disponivel: true } }),
      },
    ],
    order: [
      ['ordem', 'ASC'],
      ['nome', 'ASC'],
      [{ model: Produto, as: 'produtos' }, 'nome', 'ASC'],
    ],
  });
  res.json(categorias);
});
