import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ArrowLeft, Minus, Plus, Search, Send, ShoppingBag, Trash2, UtensilsCrossed } from 'lucide-react';
import { api } from '../../services/api.js';
import { useDados } from '../../hooks/useDados.js';
import { useAoVivo } from '../../hooks/useAoVivo.js';
import { useAviso } from '../../contexts/AvisoContext.jsx';
import { Botao, Carregando, EstadoVazio, Modal } from '../../components/ui.jsx';
import { moeda } from '../../utils/formatar.js';

function Contador({ quantidade, aoDiminuir, aoAumentar }) {
  return (
    <div className="flex shrink-0 items-center rounded-lg border border-stone-300 bg-white">
      <button onClick={aoDiminuir} className="flex h-9 w-9 items-center justify-center text-stone-600 hover:bg-stone-100" aria-label="Diminuir">
        <Minus size={16} />
      </button>
      <span className="tabular w-7 text-center font-semibold">{quantidade}</span>
      <button onClick={aoAumentar} className="flex h-9 w-9 items-center justify-center text-stone-600 hover:bg-stone-100" aria-label="Aumentar">
        <Plus size={16} />
      </button>
    </div>
  );
}

// Resumo do pedido em montagem (lateral no computador, janela no celular)
function Carrinho({ itens, total, alterarQuantidade, alterarObservacao, remover, enviar, enviando }) {
  if (itens.length === 0) {
    return <EstadoVazio icone={ShoppingBag} titulo="Pedido vazio" descricao="Toque nos itens do cardápio para adicionar." />;
  }
  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-col gap-3">
        {itens.map(({ produto, quantidade, observacao }) => (
          <li key={produto.id} className="rounded-lg border border-stone-200 p-3">
            <div className="flex items-start gap-2">
              <div className="min-w-0 flex-1">
                <p className="font-medium text-stone-800">{produto.nome}</p>
                <p className="tabular text-xs text-stone-500">
                  {moeda(produto.preco)} × {quantidade} = <strong>{moeda(produto.preco * quantidade)}</strong>
                </p>
              </div>
              <button onClick={() => remover(produto.id)} className="p-1 text-stone-400 hover:text-red-600" aria-label="Remover item">
                <Trash2 size={16} />
              </button>
            </div>
            <div className="mt-2 flex items-center gap-2">
              <Contador
                quantidade={quantidade}
                aoDiminuir={() => alterarQuantidade(produto.id, -1)}
                aoAumentar={() => alterarQuantidade(produto.id, +1)}
              />
              <input
                value={observacao}
                onChange={(e) => alterarObservacao(produto.id, e.target.value)}
                maxLength={200}
                placeholder="Observação (ex.: sem cebola)"
                className="h-9 min-w-0 flex-1 rounded-lg border border-stone-300 px-2 text-sm outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-200"
              />
            </div>
          </li>
        ))}
      </ul>
      <div className="flex items-center justify-between border-t border-stone-200 pt-3">
        <span className="text-stone-600">Total do pedido</span>
        <span className="tabular text-xl font-bold text-stone-900">{moeda(total)}</span>
      </div>
      <Botao tamanho="lg" icone={Send} carregando={enviando} onClick={enviar}>
        Enviar para a cozinha
      </Botao>
    </div>
  );
}

// Montagem de um novo pedido para a conta da mesa
export default function NovoPedido() {
  const { id } = useParams();
  const navegar = useNavigate();
  const aviso = useAviso();
  const { dados: conta, carregando: carregandoConta, erro: erroConta } = useDados(`/contas/${id}`);
  const { dados: cardapio, carregando: carregandoCardapio, recarregar: recarregarCardapio } = useDados('/cardapio?disponiveis=1');

  // Se a gerência alterar o cardápio (ex.: item acabou), a lista se atualiza
  useAoVivo(['cardapio:atualizado'], () => recarregarCardapio());
  const [busca, setBusca] = useState('');
  const [categoriaAtiva, setCategoriaAtiva] = useState('todas');
  const [itens, setItens] = useState([]);
  const [carrinhoAberto, setCarrinhoAberto] = useState(false);
  const [enviando, setEnviando] = useState(false);

  // Categorias filtradas pela busca e pela categoria escolhida
  const categoriasVisiveis = useMemo(() => {
    if (!cardapio) return [];
    const termo = busca.trim().toLowerCase();
    return cardapio
      .filter((c) => categoriaAtiva === 'todas' || c.id === categoriaAtiva)
      .map((c) => ({
        ...c,
        produtos: c.produtos.filter((p) => !termo || p.nome.toLowerCase().includes(termo)),
      }))
      .filter((c) => c.produtos.length > 0);
  }, [cardapio, busca, categoriaAtiva]);

  const quantidadeDe = (produtoId) => itens.find((i) => i.produto.id === produtoId)?.quantidade ?? 0;
  const total = itens.reduce((soma, i) => soma + i.produto.preco * i.quantidade, 0);
  const totalItens = itens.reduce((soma, i) => soma + i.quantidade, 0);

  function adicionar(produto) {
    setItens((lista) =>
      lista.some((i) => i.produto.id === produto.id)
        ? lista.map((i) => (i.produto.id === produto.id ? { ...i, quantidade: Math.min(99, i.quantidade + 1) } : i))
        : [...lista, { produto, quantidade: 1, observacao: '' }],
    );
  }

  function alterarQuantidade(produtoId, variacao) {
    setItens((lista) =>
      lista
        .map((i) => (i.produto.id === produtoId ? { ...i, quantidade: Math.min(99, i.quantidade + variacao) } : i))
        .filter((i) => i.quantidade > 0),
    );
  }

  const alterarObservacao = (produtoId, observacao) =>
    setItens((lista) => lista.map((i) => (i.produto.id === produtoId ? { ...i, observacao } : i)));

  const remover = (produtoId) => setItens((lista) => lista.filter((i) => i.produto.id !== produtoId));

  async function enviar() {
    setEnviando(true);
    try {
      const pedido = await api.post(`/contas/${id}/pedidos`, {
        itens: itens.map((i) => ({ produtoId: i.produto.id, quantidade: i.quantidade, observacao: i.observacao })),
      });
      aviso.sucesso(`Pedido #${pedido.id} enviado para a cozinha`);
      navegar(`/garcom/conta/${id}`, { replace: true });
    } catch (falha) {
      aviso.erro(falha.message);
      setEnviando(false);
    }
  }

  if (carregandoConta || carregandoCardapio) return <Carregando />;
  if (erroConta) return <EstadoVazio titulo="Não foi possível abrir a conta" descricao={erroConta} />;
  if (conta.status !== 'aberta') {
    return (
      <EstadoVazio titulo="Esta conta não aceita novos pedidos" descricao="A conta já foi enviada ao caixa ou encerrada.">
        <Link to={`/garcom/conta/${id}`} className="font-medium text-orange-700 hover:underline">
          Voltar para a conta
        </Link>
      </EstadoVazio>
    );
  }

  const propsCarrinho = { itens, total, alterarQuantidade, alterarObservacao, remover, enviar, enviando };

  return (
    <div className="mx-auto max-w-6xl pb-24 lg:grid lg:grid-cols-[1fr_380px] lg:gap-6 lg:pb-0">
      <section>
        <Link to={`/garcom/conta/${id}`} className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-stone-500 hover:text-stone-800">
          <ArrowLeft size={16} /> Conta da mesa
        </Link>
        <h1 className="text-2xl font-bold text-stone-900">Novo pedido</h1>
        <p className="mb-4 text-stone-500">
          Mesa {String(conta.mesa.numero).padStart(2, '0')} · {conta.nomeCliente}
        </p>

        <div className="relative mb-3">
          <Search size={18} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-stone-400" />
          <input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar no cardápio"
            className="h-11 w-full rounded-xl border border-stone-300 bg-white pr-3 pl-10 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-200"
          />
        </div>

        <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
          {[{ id: 'todas', nome: 'Todas' }, ...cardapio].map((c) => (
            <button
              key={c.id}
              onClick={() => setCategoriaAtiva(c.id)}
              className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition ${
                categoriaAtiva === c.id ? 'bg-orange-600 text-white' : 'bg-white text-stone-600 ring-1 ring-stone-200 hover:bg-stone-50'
              }`}
            >
              {c.nome}
            </button>
          ))}
        </div>

        {categoriasVisiveis.length === 0 && <EstadoVazio icone={UtensilsCrossed} titulo="Nenhum item encontrado" />}

        {categoriasVisiveis.map((categoria) => (
          <div key={categoria.id} className="mb-5">
            <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-stone-500">{categoria.nome}</h2>
            <div className="grid gap-2 sm:grid-cols-2">
              {categoria.produtos.map((produto) => {
                const quantidade = quantidadeDe(produto.id);
                return (
                  <div
                    key={produto.id}
                    className={`flex items-center gap-3 rounded-xl border bg-white p-3 transition ${
                      quantidade ? 'border-orange-300 ring-1 ring-orange-200' : 'border-stone-200'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-stone-800">{produto.nome}</p>
                      {produto.descricao && <p className="line-clamp-2 text-xs text-stone-500">{produto.descricao}</p>}
                      <p className="tabular mt-0.5 font-semibold text-orange-700">{moeda(produto.preco)}</p>
                    </div>
                    {quantidade ? (
                      <Contador
                        quantidade={quantidade}
                        aoDiminuir={() => alterarQuantidade(produto.id, -1)}
                        aoAumentar={() => alterarQuantidade(produto.id, +1)}
                      />
                    ) : (
                      <Botao variante="secundario" tamanho="sm" icone={Plus} onClick={() => adicionar(produto)}>
                        Adicionar
                      </Botao>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </section>

      {/* Computador: resumo fixo na lateral */}
      <aside className="hidden lg:block">
        <div className="sticky top-20 rounded-xl border border-stone-200 bg-white p-4 shadow-sm">
          <h2 className="mb-3 font-semibold text-stone-900">Itens do pedido</h2>
          <Carrinho {...propsCarrinho} />
        </div>
      </aside>

      {/* Celular/tablet: barra inferior que abre o resumo */}
      {itens.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-stone-200 bg-white p-3 lg:hidden">
          <Botao tamanho="lg" icone={ShoppingBag} className="w-full" onClick={() => setCarrinhoAberto(true)}>
            Ver pedido · {totalItens} {totalItens === 1 ? 'item' : 'itens'} · {moeda(total)}
          </Botao>
        </div>
      )}
      <Modal aberto={carrinhoAberto} titulo="Itens do pedido" aoFechar={() => setCarrinhoAberto(false)}>
        <Carrinho {...propsCarrinho} />
      </Modal>
    </div>
  );
}
