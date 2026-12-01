import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { api } from '../../services/api.js';
import { useDados } from '../../hooks/useDados.js';
import { useAoVivo } from '../../hooks/useAoVivo.js';
import { useAviso } from '../../contexts/AvisoContext.jsx';
import { Botao, Campo, Cartao, Carregando, Etiqueta, Interruptor, ModalConfirmacao, TituloPagina } from '../../components/ui.jsx';

const SITUACAO = {
  livre: { rotulo: 'Livre', cor: 'verde' },
  ocupada: { rotulo: 'Ocupada', cor: 'amarelo' },
  aguardando_pagamento: { rotulo: 'Pediu a conta', cor: 'roxo' },
};

// Cadastro de mesas do salão
export default function GerenciaMesas() {
  const aviso = useAviso();
  const { dados: mesas, carregando, recarregar } = useDados('/mesas?todas=1');
  const [numero, setNumero] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [paraExcluir, setParaExcluir] = useState(null);

  useAoVivo(['conta:atualizada', 'mesas:atualizadas'], () => recarregar());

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

  async function adicionar(e) {
    e.preventDefault();
    if (await executar(() => api.post('/mesas', { numero }), `Mesa ${numero} criada`)) setNumero('');
  }

  async function excluir() {
    if (await executar(() => api.delete(`/mesas/${paraExcluir.id}`), `Mesa ${paraExcluir.numero} excluída`)) setParaExcluir(null);
  }

  if (carregando) return <Carregando />;

  const proximoNumero = mesas.reduce((maior, m) => Math.max(maior, m.numero), 0) + 1;
  const ativas = mesas.filter((m) => m.ativa).length;

  return (
    <>
      <TituloPagina titulo="Mesas" subtitulo={`${ativas} ativas de ${mesas.length} cadastradas`} />

      <Cartao className="mb-4 p-4">
        <form onSubmit={adicionar} className="flex flex-wrap items-end gap-3">
          <Campo
            rotulo="Número da nova mesa"
            name="numeroMesa"
            type="number"
            min={1}
            placeholder={String(proximoNumero)}
            value={numero}
            onChange={(e) => setNumero(e.target.value)}
            className="w-48"
            required
          />
          <Botao type="submit" icone={Plus} carregando={salvando}>
            Adicionar mesa
          </Botao>
          <p className="text-xs text-stone-500">Mesas desativadas não aparecem para os garçons.</p>
        </form>
      </Cartao>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
        {mesas.map((mesa) => (
          <Cartao key={mesa.id} className={`flex flex-col gap-3 p-3 ${mesa.ativa ? '' : 'bg-stone-50 opacity-70'}`}>
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-stone-500">Mesa</p>
                <p className="tabular text-3xl leading-none font-bold">{String(mesa.numero).padStart(2, '0')}</p>
              </div>
              {mesa.ativa ? <Etiqueta cor={SITUACAO[mesa.status].cor}>{SITUACAO[mesa.status].rotulo}</Etiqueta> : <Etiqueta>Inativa</Etiqueta>}
            </div>
            <div className="flex items-center justify-between border-t border-stone-100 pt-2">
              <span className="flex items-center gap-2 text-xs text-stone-600">
                <Interruptor
                  ligado={mesa.ativa}
                  rotulo={mesa.ativa ? 'Desativar mesa' : 'Ativar mesa'}
                  desabilitado={salvando}
                  aoMudar={(ativa) => executar(() => api.put(`/mesas/${mesa.id}`, { ativa }))}
                />
                {mesa.ativa ? 'Ativa' : 'Inativa'}
              </span>
              <button
                onClick={() => setParaExcluir(mesa)}
                className="rounded-lg p-1.5 text-stone-400 hover:bg-red-50 hover:text-red-600"
                aria-label={`Excluir mesa ${mesa.numero}`}
              >
                <Trash2 size={16} />
              </button>
            </div>
          </Cartao>
        ))}
      </div>

      <ModalConfirmacao
        aberto={Boolean(paraExcluir)}
        titulo="Excluir mesa"
        textoConfirmar="Excluir"
        variante="perigo"
        icone={Trash2}
        carregando={salvando}
        aoConfirmar={excluir}
        aoFechar={() => setParaExcluir(null)}
      >
        Excluir a <strong>mesa {paraExcluir?.numero}</strong>? Mesas com atendimentos no histórico não podem ser
        excluídas, apenas desativadas.
      </ModalConfirmacao>
    </>
  );
}
