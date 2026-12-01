import { Router } from 'express';
import { Categoria, Produto } from '../models/index.js';
import { permitir } from '../middlewares/autenticacao.js';
import { ErroApi } from '../utils/ErroApi.js';
import { emitirAtualizacao } from '../socket/index.js';

export const rotasCardapio = Router();

const avisarMudanca = () => emitirAtualizacao('cardapio:atualizado', {});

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

// ----------------------------------------------------------------------------
// Cadastro de categorias (somente gerente)
// ----------------------------------------------------------------------------

function dadosCategoria(corpo = {}) {
  const dados = {};
  if (corpo.nome !== undefined) dados.nome = String(corpo.nome).trim();
  if (corpo.ordem !== undefined) dados.ordem = Number.parseInt(corpo.ordem, 10) || 0;
  return dados;
}

async function buscarCategoria(id) {
  const categoria = await Categoria.findByPk(id);
  if (!categoria) throw new ErroApi(404, 'Categoria não encontrada');
  return categoria;
}

rotasCardapio.post('/categorias', permitir(), async (req, res) => {
  const dados = dadosCategoria(req.body);
  if (!dados.nome) throw new ErroApi(400, 'Informe o nome da categoria');
  const categoria = await Categoria.create(dados);
  avisarMudanca();
  res.status(201).json(categoria);
});

rotasCardapio.put('/categorias/:id', permitir(), async (req, res) => {
  const categoria = await buscarCategoria(req.params.id);
  await categoria.update(dadosCategoria(req.body));
  avisarMudanca();
  res.json(categoria);
});

rotasCardapio.delete('/categorias/:id', permitir(), async (req, res) => {
  const categoria = await buscarCategoria(req.params.id);
  const quantidade = await Produto.count({ where: { categoriaId: categoria.id } });
  if (quantidade > 0) {
    throw new ErroApi(409, `A categoria tem ${quantidade} produto(s). Mova ou exclua os produtos antes.`);
  }
  await categoria.destroy();
  avisarMudanca();
  res.status(204).end();
});

// ----------------------------------------------------------------------------
// Cadastro de produtos (somente gerente)
// ----------------------------------------------------------------------------

async function dadosProduto(corpo = {}) {
  const dados = {};
  if (corpo.nome !== undefined) dados.nome = String(corpo.nome).trim();
  if (corpo.descricao !== undefined) dados.descricao = String(corpo.descricao ?? '').trim() || null;
  if (corpo.disponivel !== undefined) dados.disponivel = Boolean(corpo.disponivel);
  if (corpo.preco !== undefined) {
    // O preço chega em centavos (ex.: 2490 = R$ 24,90)
    const preco = Number(corpo.preco);
    if (!Number.isInteger(preco) || preco < 0) throw new ErroApi(400, 'Preço inválido');
    dados.preco = preco;
  }
  if (corpo.categoriaId !== undefined) {
    await buscarCategoria(corpo.categoriaId);
    dados.categoriaId = Number(corpo.categoriaId);
  }
  return dados;
}

async function buscarProduto(id) {
  const produto = await Produto.findByPk(id);
  if (!produto) throw new ErroApi(404, 'Produto não encontrado');
  return produto;
}

rotasCardapio.post('/produtos', permitir(), async (req, res) => {
  const dados = await dadosProduto(req.body);
  if (!dados.nome) throw new ErroApi(400, 'Informe o nome do produto');
  if (dados.preco === undefined) throw new ErroApi(400, 'Informe o preço');
  if (dados.categoriaId === undefined) throw new ErroApi(400, 'Escolha a categoria');
  const produto = await Produto.create(dados);
  avisarMudanca();
  res.status(201).json(produto);
});

// Aceita alteração parcial (ex.: só { disponivel: false })
rotasCardapio.put('/produtos/:id', permitir(), async (req, res) => {
  const produto = await buscarProduto(req.params.id);
  await produto.update(await dadosProduto(req.body));
  avisarMudanca();
  res.json(produto);
});

// Os pedidos antigos não são afetados: o nome e o preço ficaram copiados nos itens
rotasCardapio.delete('/produtos/:id', permitir(), async (req, res) => {
  const produto = await buscarProduto(req.params.id);
  await produto.destroy();
  avisarMudanca();
  res.status(204).end();
});
