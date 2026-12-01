import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { BellRing, ChefHat, Armchair } from 'lucide-react';
import { api } from '../../services/api.js';
import { useDados } from '../../hooks/useDados.js';
import { useAoVivo } from '../../hooks/useAoVivo.js';
import { useAgora } from '../../hooks/useAgora.js';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useAviso } from '../../contexts/AvisoContext.jsx';
import { Botao, Campo, Carregando, EstadoVazio, Modal, TituloPagina } from '../../components/ui.jsx';
import { STATUS_MESA } from '../../utils/status.js';
import { moeda, primeiroNome, tempoDecorrido } from '../../utils/formatar.js';

const FILTROS = [
  { id: 'todas', rotulo: 'Todas' },
  { id: 'livre', rotulo: 'Livres' },
  { id: 'ocupada', rotulo: 'Ocupadas' },
  { id: 'minhas', rotulo: 'Minhas' },
];

function CartaoMesa({ mesa, aoClicar }) {
  const estilo = STATUS_MESA[mesa.status];
  const { conta } = mesa;

  return (
    <button
      onClick={() => aoClicar(mesa)}
      className={`relative flex min-h-32 flex-col rounded-xl border-2 p-3 text-left shadow-sm transition ${estilo.cartao}`}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-stone-500">Mesa</p>
          <p className="tabular text-3xl font-bold leading-none text-stone-900">{String(mesa.numero).padStart(2, '0')}</p>
        </div>
        <span className="flex items-center gap-1.5 text-xs font-medium text-stone-600">
          <span className={`h-2 w-2 rounded-full ${estilo.ponto}`} />
          {estilo.rotulo}
        </span>
      </div>

      {conta ? (
        <div className="mt-auto pt-2 text-sm">
          <p className="truncate font-medium text-stone-800">{conta.nomeCliente}</p>
          <p className="tabular text-xs text-stone-500">
            {moeda(conta.subtotal)} · {tempoDecorrido(conta.criadoEm)} · {primeiroNome(conta.garcom.nome)}
          </p>
          {(conta.pedidosProntos > 0 || conta.pedidosNaCozinha > 0) && (
            <div className="mt-1.5 flex flex-wrap gap-1">
              {conta.pedidosProntos > 0 && (
                <span className="flex animate-pulse items-center gap-1 rounded-full bg-emerald-600 px-2 py-0.5 text-xs font-semibold text-white">
                  <BellRing size={12} /> {conta.pedidosProntos} pronto{conta.pedidosProntos > 1 && 's'}
                </span>
              )}
              {conta.pedidosNaCozinha > 0 && (
                <span className="flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-xs font-medium text-amber-700 ring-1 ring-amber-200">
                  <ChefHat size={12} /> {conta.pedidosNaCozinha} na cozinha
                </span>
              )}
            </div>
          )}
        </div>
      ) : (
        <p className="mt-auto pt-2 text-sm text-stone-400">Toque para abrir</p>
      )}
    </button>
  );
}

// Tela inicial do garçom: mapa das mesas do salão
export default function Mesas() {
  const { usuario } = useAuth();
  const aviso = useAviso();
  const navegar = useNavigate();
  const { dados: mesas, carregando, erro, recarregar } = useDados('/mesas');
  const [filtro, setFiltro] = useState('todas');
  useAgora(60000); // atualiza o "tempo de mesa" a cada minuto

  // Qualquer mudança em pedidos ou contas atualiza o mapa de mesas
  useAoVivo(['pedido:criado', 'pedido:atualizado', 'conta:atualizada', 'mesas:atualizadas'], () => recarregar());
  const [mesaParaAbrir, setMesaParaAbrir] = useState(null);
  const [nomeCliente, setNomeCliente] = useState('');
  const [abrindo, setAbrindo] = useState(false);

  const contagem = useMemo(() => {
    const total = { livre: 0, ocupada: 0, aguardando_pagamento: 0 };
    mesas?.forEach((mesa) => total[mesa.status]++);
    return total;
  }, [mesas]);

  const visiveis = useMemo(() => {
    if (!mesas) return [];
    if (filtro === 'todas') return mesas;
    if (filtro === 'minhas') return mesas.filter((m) => m.conta?.garcom.id === usuario.id);
    if (filtro === 'ocupada') return mesas.filter((m) => m.status !== 'livre');
    return mesas.filter((m) => m.status === filtro);
  }, [mesas, filtro, usuario.id]);

  function aoClicarMesa(mesa) {
    if (mesa.conta) {
      navegar(`/garcom/conta/${mesa.conta.id}`);
    } else {
      setNomeCliente('');
      setMesaParaAbrir(mesa);
    }
  }

  async function abrirMesa(e) {
    e.preventDefault();
    setAbrindo(true);
    try {
      const conta = await api.post('/contas', { mesaId: mesaParaAbrir.id, nomeCliente });
      aviso.sucesso(`Mesa ${mesaParaAbrir.numero} aberta para ${conta.nomeCliente}`);
      navegar(`/garcom/conta/${conta.id}/novo-pedido`);
    } catch (falha) {
      aviso.erro(falha.message);
      setAbrindo(false);
    }
  }

  return (
    <>
      <TituloPagina
        titulo="Mesas"
        subtitulo={`${contagem.livre} livres · ${contagem.ocupada} ocupadas · ${contagem.aguardando_pagamento} pediram a conta`}
      />

      <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
        {FILTROS.map((f) => (
          <button
            key={f.id}
            onClick={() => setFiltro(f.id)}
            className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition ${
              filtro === f.id ? 'bg-stone-900 text-white' : 'bg-white text-stone-600 ring-1 ring-stone-200 hover:bg-stone-50'
            }`}
          >
            {f.rotulo}
          </button>
        ))}
      </div>

      {carregando && <Carregando />}
      {erro && <p className="text-red-600">{erro}</p>}
      {!carregando && visiveis.length === 0 && (
        <EstadoVazio icone={Armchair} titulo="Nenhuma mesa neste filtro" />
      )}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
        {visiveis.map((mesa) => (
          <CartaoMesa key={mesa.id} mesa={mesa} aoClicar={aoClicarMesa} />
        ))}
      </div>

      <Modal aberto={Boolean(mesaParaAbrir)} titulo={`Abrir mesa ${mesaParaAbrir?.numero}`} aoFechar={() => setMesaParaAbrir(null)}>
        <form onSubmit={abrirMesa} className="flex flex-col gap-4">
          <Campo
            rotulo="Nome do cliente"
            name="nomeCliente"
            value={nomeCliente}
            onChange={(e) => setNomeCliente(e.target.value)}
            maxLength={80}
            placeholder="Ex.: Maria"
            required
            autoFocus
          />
          <Botao type="submit" tamanho="lg" carregando={abrindo} disabled={!nomeCliente.trim()}>
            Abrir mesa e lançar pedido
          </Botao>
        </form>
      </Modal>
    </>
  );
}
