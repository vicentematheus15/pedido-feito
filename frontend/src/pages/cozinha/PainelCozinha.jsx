import { useState } from 'react';
import { Check, ChefHat, Clock, Flame, MessageSquareText, Undo2, Volume2, VolumeX } from 'lucide-react';
import { api } from '../../services/api.js';
import { useDados } from '../../hooks/useDados.js';
import { useAoVivo } from '../../hooks/useAoVivo.js';
import { useAgora } from '../../hooks/useAgora.js';
import { useAviso } from '../../contexts/AvisoContext.jsx';
import { Botao, Carregando, TituloPagina } from '../../components/ui.jsx';
import { minutosDesde, primeiroNome, tempoDecorrido } from '../../utils/formatar.js';
import { liberarAudio, tocarAlerta } from '../../utils/som.js';

// Depois deste tempo (desde que o pedido chegou) o cartão fica vermelho
const LIMITE_ATRASO_MINUTOS = 15;
const CHAVE_SOM = 'pedido-feito:som-cozinha';

const COLUNAS = [
  { status: 'recebido', titulo: 'Recebidos', cor: 'bg-sky-500', vazio: 'Nenhum pedido novo' },
  { status: 'em_preparo', titulo: 'Em preparo', cor: 'bg-amber-500', vazio: 'Nada sendo preparado' },
  { status: 'pronto', titulo: 'Prontos', cor: 'bg-emerald-500', vazio: 'Nenhum pedido aguardando o garçom' },
];

function CartaoCozinha({ pedido, agora, processando, aoMudar }) {
  const minutos = minutosDesde(pedido.criadoEm, agora);
  const atrasado = pedido.status !== 'pronto' && minutos >= LIMITE_ATRASO_MINUTOS;
  const novo = pedido.status === 'recebido' && minutos < 1;
  const { mesa } = pedido.conta;

  const borda = atrasado ? 'border-red-400' : novo ? 'border-sky-400 ring-4 ring-sky-100' : 'border-stone-200';

  return (
    <article className={`rounded-xl border-2 bg-white shadow-sm transition ${borda}`}>
      <header className="flex items-center gap-3 border-b border-stone-100 px-4 py-3">
        <div className="rounded-lg bg-stone-900 px-2.5 py-1 text-center text-white">
          <p className="text-[10px] uppercase tracking-wide text-stone-300">Mesa</p>
          <p className="tabular text-2xl leading-none font-bold">{String(mesa.numero).padStart(2, '0')}</p>
        </div>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2 font-semibold text-stone-900">
            Pedido #{pedido.id}
            {novo && <span className="rounded bg-sky-600 px-1.5 py-0.5 text-[10px] font-bold text-white">NOVO</span>}
          </p>
          <p className="truncate text-xs text-stone-500">
            {pedido.conta.nomeCliente} · Garçom: {primeiroNome(pedido.garcom.nome)}
          </p>
        </div>
        <span
          className={`tabular flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-sm font-semibold ${
            atrasado ? 'bg-red-600 text-white' : 'bg-stone-100 text-stone-700'
          }`}
          title={pedido.status === 'pronto' ? 'Tempo desde que ficou pronto' : 'Tempo desde que o pedido chegou'}
        >
          <Clock size={14} />
          {tempoDecorrido(pedido.status === 'pronto' ? pedido.prontoEm : pedido.criadoEm, agora)}
        </span>
      </header>

      <ul className="space-y-2 px-4 py-3">
        {pedido.itens.map((item) => (
          <li key={item.id} className="flex gap-2">
            <span className="tabular w-9 shrink-0 text-lg font-bold text-stone-900">{item.quantidade}×</span>
            <div className="min-w-0">
              <p className="text-base leading-snug font-medium text-stone-800">{item.nomeProduto}</p>
              {item.observacao && (
                <p className="mt-0.5 inline-flex items-center gap-1 rounded bg-amber-100 px-1.5 py-0.5 text-sm font-semibold text-amber-800">
                  <MessageSquareText size={14} /> {item.observacao}
                </p>
              )}
            </div>
          </li>
        ))}
      </ul>

      <footer className="flex items-center gap-2 px-4 pt-1 pb-4">
        {pedido.status === 'recebido' && (
          <Botao variante="aviso" tamanho="lg" icone={Flame} className="flex-1" carregando={processando} onClick={() => aoMudar(pedido, 'em_preparo')}>
            Iniciar preparo
          </Botao>
        )}
        {pedido.status === 'em_preparo' && (
          <>
            <Botao variante="secundario" tamanho="lg" icone={Undo2} disabled={processando} onClick={() => aoMudar(pedido, 'recebido')} title="Voltar para Recebidos" aria-label="Voltar para Recebidos" />
            <Botao variante="sucesso" tamanho="lg" icone={Check} className="flex-1" carregando={processando} onClick={() => aoMudar(pedido, 'pronto')}>
              Marcar como pronto
            </Botao>
          </>
        )}
        {pedido.status === 'pronto' && (
          <>
            <p className="flex-1 text-sm font-medium text-emerald-700">Aguardando o garçom retirar</p>
            <Botao variante="fantasma" tamanho="sm" icone={Undo2} disabled={processando} onClick={() => aoMudar(pedido, 'em_preparo')}>
              Voltar ao preparo
            </Botao>
          </>
        )}
      </footer>
    </article>
  );
}

// Painel da cozinha: pedidos em aberto organizados por etapa, atualizado ao vivo
export default function PainelCozinha() {
  const aviso = useAviso();
  const agora = useAgora(15000);
  const { dados: pedidos, carregando, recarregar } = useDados('/pedidos/cozinha');
  const [processando, setProcessando] = useState(null);
  const [somLigado, setSomLigado] = useState(() => localStorage.getItem(CHAVE_SOM) !== 'nao');

  useAoVivo(['pedido:criado', 'pedido:atualizado'], (evento) => {
    recarregar();
    if (evento === 'pedido:criado' && somLigado) tocarAlerta('novoPedido');
  });

  function alternarSom() {
    liberarAudio();
    const novo = !somLigado;
    setSomLigado(novo);
    localStorage.setItem(CHAVE_SOM, novo ? 'sim' : 'nao');
    if (novo) tocarAlerta('aviso');
  }

  async function mudarStatus(pedido, status) {
    setProcessando(pedido.id);
    try {
      await api.patch(`/pedidos/${pedido.id}/status`, { status });
      await recarregar();
      if (status === 'pronto') aviso.sucesso(`Pedido #${pedido.id} pronto. O garçom foi avisado.`);
    } catch (falha) {
      aviso.erro(falha.message);
    } finally {
      setProcessando(null);
    }
  }

  if (carregando) return <Carregando />;

  const emAberto = pedidos.filter((p) => p.status !== 'pronto').length;
  const atrasados = pedidos.filter((p) => p.status !== 'pronto' && minutosDesde(p.criadoEm, agora) >= LIMITE_ATRASO_MINUTOS).length;

  return (
    <>
      <TituloPagina
        titulo="Cozinha"
        subtitulo={`${emAberto} ${emAberto === 1 ? 'pedido' : 'pedidos'} para preparar${atrasados ? ` · ${atrasados} com mais de ${LIMITE_ATRASO_MINUTOS} min` : ''}`}
      >
        <Botao variante={somLigado ? 'secundario' : 'fantasma'} icone={somLigado ? Volume2 : VolumeX} onClick={alternarSom}>
          {somLigado ? 'Som ligado' : 'Som desligado'}
        </Botao>
      </TituloPagina>

      <div className="grid items-start gap-4 lg:grid-cols-3">
        {COLUNAS.map((coluna) => {
          const daColuna = pedidos.filter((p) => p.status === coluna.status);
          return (
            <section key={coluna.status} className="rounded-2xl bg-stone-200/60 p-3">
              <h2 className="mb-3 flex items-center gap-2 px-1 font-semibold text-stone-800">
                <span className={`h-2.5 w-2.5 rounded-full ${coluna.cor}`} />
                {coluna.titulo}
                <span className="tabular ml-auto rounded-full bg-white px-2 text-sm text-stone-600">{daColuna.length}</span>
              </h2>
              <div className="flex flex-col gap-3">
                {daColuna.length === 0 && (
                  <p className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-stone-300 py-8 text-sm text-stone-500">
                    <ChefHat size={16} /> {coluna.vazio}
                  </p>
                )}
                {daColuna.map((pedido) => (
                  <CartaoCozinha
                    key={pedido.id}
                    pedido={pedido}
                    agora={agora}
                    processando={processando === pedido.id}
                    aoMudar={mudarStatus}
                  />
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </>
  );
}
