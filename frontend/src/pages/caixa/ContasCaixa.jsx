import { useNavigate } from 'react-router';
import { Clock, Receipt, Wallet } from 'lucide-react';
import { useDados } from '../../hooks/useDados.js';
import { useAoVivo } from '../../hooks/useAoVivo.js';
import { useAgora } from '../../hooks/useAgora.js';
import { Botao, Cartao, Carregando, EstadoVazio, TituloPagina } from '../../components/ui.jsx';
import { FORMAS_PAGAMENTO } from '../../utils/status.js';
import { hora, moeda, primeiroNome, tempoDecorrido } from '../../utils/formatar.js';

// Tela inicial do caixa: contas que pediram fechamento e pagamentos do dia
export default function ContasCaixa() {
  const navegar = useNavigate();
  const agora = useAgora(30000);
  const aguardando = useDados('/contas?status=aguardando_pagamento');
  const pagasHoje = useDados('/contas?status=paga&hoje=1');

  useAoVivo(['conta:atualizada'], () => {
    aguardando.recarregar();
    pagasHoje.recarregar();
  });

  if (aguardando.carregando || pagasHoje.carregando) return <Carregando />;

  const contas = aguardando.dados;
  const pagas = pagasHoje.dados;
  const totalHoje = pagas.reduce((soma, c) => soma + c.total, 0);

  return (
    <>
      <TituloPagina
        titulo="Caixa"
        subtitulo={`${contas.length} ${contas.length === 1 ? 'conta aguardando' : 'contas aguardando'} pagamento`}
      />

      {contas.length === 0 ? (
        <EstadoVazio
          icone={Receipt}
          titulo="Nenhuma conta aguardando pagamento"
          descricao="Quando o garçom pedir a conta de uma mesa, ela aparece aqui automaticamente."
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {contas.map((conta) => (
            <Cartao key={conta.id} className="flex flex-col gap-3 border-2 border-violet-200 p-4">
              <div className="flex items-start gap-3">
                <div className="rounded-lg bg-violet-600 px-2.5 py-1 text-center text-white">
                  <p className="text-[10px] uppercase tracking-wide text-violet-200">Mesa</p>
                  <p className="tabular text-2xl leading-none font-bold">{String(conta.mesa.numero).padStart(2, '0')}</p>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-stone-900">{conta.nomeCliente}</p>
                  <p className="text-xs text-stone-500">Garçom: {primeiroNome(conta.garcom.nome)}</p>
                  <p className="tabular flex items-center gap-1 text-xs text-violet-700">
                    <Clock size={12} /> pediu a conta há {tempoDecorrido(conta.solicitadaEm, agora)}
                  </p>
                </div>
                <p className="tabular text-xl font-bold text-stone-900">{moeda(conta.subtotal)}</p>
              </div>
              <Botao tamanho="lg" icone={Wallet} onClick={() => navegar(`/caixa/conta/${conta.id}`)}>
                Receber pagamento
              </Botao>
            </Cartao>
          ))}
        </div>
      )}

      <section className="mt-8">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
          <h2 className="text-lg font-semibold text-stone-900">Pagamentos de hoje</h2>
          <p className="text-sm text-stone-500">
            {pagas.length} {pagas.length === 1 ? 'conta' : 'contas'} · <strong className="tabular text-stone-800">{moeda(totalHoje)}</strong>
          </p>
        </div>
        {pagas.length === 0 ? (
          <p className="rounded-xl border border-dashed border-stone-300 py-6 text-center text-sm text-stone-500">Nenhum pagamento registrado hoje.</p>
        ) : (
          <Cartao className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-stone-50 text-left text-xs uppercase tracking-wide text-stone-500">
                <tr>
                  <th className="px-4 py-2">Hora</th>
                  <th className="px-4 py-2">Mesa</th>
                  <th className="px-4 py-2">Cliente</th>
                  <th className="px-4 py-2">Forma</th>
                  <th className="px-4 py-2 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {pagas.map((conta) => (
                  <tr key={conta.id}>
                    <td className="tabular px-4 py-2 text-stone-500">{hora(conta.fechadaEm)}</td>
                    <td className="tabular px-4 py-2">{conta.mesa.numero}</td>
                    <td className="px-4 py-2">{conta.nomeCliente}</td>
                    <td className="px-4 py-2 text-stone-600">{FORMAS_PAGAMENTO[conta.formaPagamento]}</td>
                    <td className="tabular px-4 py-2 text-right font-medium">{moeda(conta.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Cartao>
        )}
      </section>
    </>
  );
}
