import { useState } from 'react';
import { BookOpen, Pencil, Plus, Trash2 } from 'lucide-react';
import { api } from '../../services/api.js';
import { useDados } from '../../hooks/useDados.js';
import { useAviso } from '../../contexts/AvisoContext.jsx';
import {
  Botao,
  Campo,
  Cartao,
  Carregando,
  EstadoVazio,
  Interruptor,
  Modal,
  ModalConfirmacao,
  Selecao,
  TituloPagina,
} from '../../components/ui.jsx';
import { centavosDeTexto, moeda, textoDeCentavos } from '../../utils/formatar.js';

const PRODUTO_VAZIO = { id: null, nome: '', descricao: '', precoTexto: '', categoriaId: '', disponivel: true };

// Cadastro do cardápio: categorias e produtos
export default function Cardapio() {
  const aviso = useAviso();
  const { dados: categorias, carregando, recarregar } = useDados('/cardapio');
  const [filtro, setFiltro] = useState('todas');
  const [categoriaEmEdicao, setCategoriaEmEdicao] = useState(null); // { id, nome, ordem }
  const [produtoEmEdicao, setProdutoEmEdicao] = useState(null);
  const [exclusao, setExclusao] = useState(null); // { tipo, item }
  const [salvando, setSalvando] = useState(false);

  async function executar(acao, mensagem) {
    setSalvando(true);
    try {
      await acao();
      if (mensagem) aviso.sucesso(mensagem);
      await recarregar();
      return true;
    } catch (falha) {
      aviso.erro(falha.message);
      return false;
    } finally {
      setSalvando(false);
    }
  }

  async function salvarCategoria(e) {
    e.preventDefault();
    const { id, nome, ordem } = categoriaEmEdicao;
    const ok = await executar(
      () => (id ? api.put(`/categorias/${id}`, { nome, ordem }) : api.post('/categorias', { nome, ordem })),
      id ? 'Categoria atualizada' : 'Categoria criada',
    );
    if (ok) setCategoriaEmEdicao(null);
  }

  async function salvarProduto(e) {
    e.preventDefault();
    const { id, nome, descricao, precoTexto, categoriaId, disponivel } = produtoEmEdicao;
    const preco = centavosDeTexto(precoTexto);
    if (!Number.isFinite(preco) || preco < 0) {
      aviso.erro('Preço inválido. Use o formato 24,90');
      return;
    }
    const corpo = { nome, descricao, preco, categoriaId: Number(categoriaId), disponivel };
    const ok = await executar(
      () => (id ? api.put(`/produtos/${id}`, corpo) : api.post('/produtos', corpo)),
      id ? 'Produto atualizado' : 'Produto criado',
    );
    if (ok) setProdutoEmEdicao(null);
  }

  async function excluir() {
    const { tipo, item } = exclusao;
    const ok = await executar(
      () => api.delete(`/${tipo === 'categoria' ? 'categorias' : 'produtos'}/${item.id}`),
      `${tipo === 'categoria' ? 'Categoria' : 'Produto'} excluído`,
    );
    if (ok) {
      setExclusao(null);
      if (tipo === 'categoria' && filtro === item.id) setFiltro('todas');
    }
  }

  const alternarDisponivel = (produto) =>
    executar(() => api.put(`/produtos/${produto.id}`, { disponivel: !produto.disponivel }));

  if (carregando) return <Carregando />;

  const visiveis = categorias.filter((c) => filtro === 'todas' || c.id === filtro);
  const totalProdutos = categorias.reduce((soma, c) => soma + c.produtos.length, 0);

  return (
    <>
      <TituloPagina titulo="Cardápio" subtitulo={`${categorias.length} categorias · ${totalProdutos} produtos`}>
        <Botao variante="secundario" icone={Plus} onClick={() => setCategoriaEmEdicao({ id: null, nome: '', ordem: categorias.length })}>
          Categoria
        </Botao>
        <Botao
          icone={Plus}
          disabled={categorias.length === 0}
          onClick={() => setProdutoEmEdicao({ ...PRODUTO_VAZIO, categoriaId: filtro !== 'todas' ? filtro : categorias[0]?.id })}
        >
          Produto
        </Botao>
      </TituloPagina>

      <div className="grid items-start gap-4 lg:grid-cols-[260px_1fr]">
        {/* Categorias */}
        <Cartao className="p-2">
          <button
            onClick={() => setFiltro('todas')}
            className={`flex w-full items-center rounded-lg px-3 py-2 text-left text-sm font-medium ${filtro === 'todas' ? 'bg-orange-50 text-orange-700' : 'hover:bg-stone-50'}`}
          >
            Todas
            <span className="tabular ml-auto text-xs text-stone-500">{totalProdutos}</span>
          </button>
          {categorias.map((categoria) => (
            <div
              key={categoria.id}
              className={`group flex items-center rounded-lg ${filtro === categoria.id ? 'bg-orange-50 text-orange-700' : 'hover:bg-stone-50'}`}
            >
              <button onClick={() => setFiltro(categoria.id)} className="flex flex-1 items-center px-3 py-2 text-left text-sm font-medium">
                {categoria.nome}
                <span className="tabular ml-auto text-xs text-stone-500">{categoria.produtos.length}</span>
              </button>
              <button
                onClick={() => setCategoriaEmEdicao({ id: categoria.id, nome: categoria.nome, ordem: categoria.ordem })}
                className="p-1.5 text-stone-400 hover:text-stone-700"
                aria-label={`Editar ${categoria.nome}`}
              >
                <Pencil size={14} />
              </button>
              <button
                onClick={() => setExclusao({ tipo: 'categoria', item: categoria })}
                className="p-1.5 pr-2 text-stone-400 hover:text-red-600"
                aria-label={`Excluir ${categoria.nome}`}
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </Cartao>

        {/* Produtos */}
        <div className="flex min-w-0 flex-col gap-4">
          {visiveis.length === 0 && <EstadoVazio icone={BookOpen} titulo="Nenhuma categoria cadastrada" />}
          {visiveis.map((categoria) => (
            <Cartao key={categoria.id} className="overflow-hidden">
              <h2 className="border-b border-stone-100 bg-stone-50 px-4 py-2 text-sm font-semibold text-stone-700">{categoria.nome}</h2>
              {categoria.produtos.length === 0 ? (
                <p className="px-4 py-4 text-sm text-stone-500">Nenhum produto nesta categoria.</p>
              ) : (
                <ul className="divide-y divide-stone-100">
                  {categoria.produtos.map((produto) => (
                    <li key={produto.id} className={`flex items-center gap-1 px-4 py-3 sm:gap-3 ${produto.disponivel ? '' : 'bg-stone-50'}`}>
                      <div className="min-w-0 flex-1">
                        <p className={`font-medium ${produto.disponivel ? 'text-stone-800' : 'text-stone-400 line-through'}`}>{produto.nome}</p>
                        {produto.descricao && <p className="truncate text-xs text-stone-500">{produto.descricao}</p>}
                        <p className="tabular text-sm font-semibold text-stone-800 sm:hidden">{moeda(produto.preco)}</p>
                      </div>
                      <span className="tabular hidden w-24 text-right font-semibold text-stone-800 sm:block">{moeda(produto.preco)}</span>
                      <div className="flex items-center justify-end gap-2 text-xs text-stone-500 sm:w-28">
                        <span className="hidden sm:inline">{produto.disponivel ? 'Disponível' : 'Indisponível'}</span>
                        <Interruptor
                          ligado={produto.disponivel}
                          rotulo={produto.disponivel ? 'Marcar como indisponível' : 'Marcar como disponível'}
                          aoMudar={() => alternarDisponivel(produto)}
                        />
                      </div>
                      <button
                        onClick={() =>
                          setProdutoEmEdicao({
                            id: produto.id,
                            nome: produto.nome,
                            descricao: produto.descricao ?? '',
                            precoTexto: textoDeCentavos(produto.preco),
                            categoriaId: produto.categoriaId,
                            disponivel: produto.disponivel,
                          })
                        }
                        className="rounded-lg p-2 text-stone-500 hover:bg-stone-100"
                        aria-label={`Editar ${produto.nome}`}
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        onClick={() => setExclusao({ tipo: 'produto', item: produto })}
                        className="rounded-lg p-2 text-stone-500 hover:bg-red-50 hover:text-red-600"
                        aria-label={`Excluir ${produto.nome}`}
                      >
                        <Trash2 size={16} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </Cartao>
          ))}
        </div>
      </div>

      {/* Formulário de categoria */}
      <Modal
        aberto={Boolean(categoriaEmEdicao)}
        titulo={categoriaEmEdicao?.id ? 'Editar categoria' : 'Nova categoria'}
        aoFechar={() => setCategoriaEmEdicao(null)}
      >
        {categoriaEmEdicao && (
          <form onSubmit={salvarCategoria} className="flex flex-col gap-4">
            <Campo
              rotulo="Nome"
              name="nomeCategoria"
              value={categoriaEmEdicao.nome}
              onChange={(e) => setCategoriaEmEdicao({ ...categoriaEmEdicao, nome: e.target.value })}
              maxLength={40}
              required
              autoFocus
            />
            <Campo
              rotulo="Ordem de exibição"
              name="ordem"
              type="number"
              min={0}
              value={categoriaEmEdicao.ordem}
              onChange={(e) => setCategoriaEmEdicao({ ...categoriaEmEdicao, ordem: e.target.value })}
              dica="Categorias com número menor aparecem primeiro"
            />
            <Botao type="submit" carregando={salvando}>
              Salvar
            </Botao>
          </form>
        )}
      </Modal>

      {/* Formulário de produto */}
      <Modal aberto={Boolean(produtoEmEdicao)} titulo={produtoEmEdicao?.id ? 'Editar produto' : 'Novo produto'} aoFechar={() => setProdutoEmEdicao(null)}>
        {produtoEmEdicao && (
          <form onSubmit={salvarProduto} className="flex flex-col gap-4">
            <Campo
              rotulo="Nome"
              name="nomeProduto"
              value={produtoEmEdicao.nome}
              onChange={(e) => setProdutoEmEdicao({ ...produtoEmEdicao, nome: e.target.value })}
              maxLength={80}
              required
              autoFocus
            />
            <Campo
              rotulo="Descrição (opcional)"
              name="descricao"
              value={produtoEmEdicao.descricao}
              onChange={(e) => setProdutoEmEdicao({ ...produtoEmEdicao, descricao: e.target.value })}
              maxLength={200}
            />
            <div className="grid grid-cols-2 gap-3">
              <Campo
                rotulo="Preço (R$)"
                name="preco"
                inputMode="decimal"
                placeholder="24,90"
                value={produtoEmEdicao.precoTexto}
                onChange={(e) => setProdutoEmEdicao({ ...produtoEmEdicao, precoTexto: e.target.value })}
                required
              />
              <Selecao
                rotulo="Categoria"
                name="categoriaId"
                value={produtoEmEdicao.categoriaId}
                onChange={(e) => setProdutoEmEdicao({ ...produtoEmEdicao, categoriaId: e.target.value })}
                required
              >
                {categorias.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nome}
                  </option>
                ))}
              </Selecao>
            </div>
            <label className="flex items-center justify-between text-sm">
              <span className="font-medium text-stone-700">Disponível para pedidos</span>
              <Interruptor
                ligado={produtoEmEdicao.disponivel}
                rotulo="Disponível para pedidos"
                aoMudar={(disponivel) => setProdutoEmEdicao({ ...produtoEmEdicao, disponivel })}
              />
            </label>
            <Botao type="submit" carregando={salvando}>
              Salvar
            </Botao>
          </form>
        )}
      </Modal>

      <ModalConfirmacao
        aberto={Boolean(exclusao)}
        titulo={`Excluir ${exclusao?.tipo}`}
        textoConfirmar="Excluir"
        variante="perigo"
        icone={Trash2}
        carregando={salvando}
        aoConfirmar={excluir}
        aoFechar={() => setExclusao(null)}
      >
        Excluir <strong>{exclusao?.item.nome}</strong>?
        {exclusao?.tipo === 'produto' && (
          <p className="mt-2 text-sm text-stone-500">
            Os pedidos antigos não são afetados. Se for algo temporário, prefira marcar como indisponível.
          </p>
        )}
      </ModalConfirmacao>
    </>
  );
}
