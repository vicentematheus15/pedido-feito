import { useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Armchair, ChartColumn, ChefHat, Receipt, Table2 } from 'lucide-react';
import { useDados } from '../../hooks/useDados.js';
import { useAoVivo } from '../../hooks/useAoVivo.js';
import { Cartao, Carregando, EstadoVazio, TituloPagina } from '../../components/ui.jsx';
import { FORMAS_PAGAMENTO } from '../../utils/status.js';
import { moeda } from '../../utils/formatar.js';
import { PERIODOS, periodoDosUltimosDias } from '../../utils/periodo.js';

// Cor única das barras (série única = sem legenda). Validada: contraste >= 3:1 no fundo branco.
const COR_BARRA = '#ea580c';
const COR_GRADE = '#e7e5e4';
const COR_TEXTO_EIXO = '#78716c';

// Marcas redondas para o eixo: escolhe o menor passo "bonito" que cubra o maior valor em até 4 marcas
function marcasDoEixo(maximo) {
  const passos = [10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 2500, 5000, 10000, 20000, 25000, 50000];
  const passo = passos.find((p) => maximo / p <= 4) ?? Math.ceil(maximo / 4);
  const quantidade = Math.max(1, Math.ceil(maximo / passo));
  return Array.from({ length: quantidade + 1 }, (_, i) => i * passo);
}

// Rótulos do eixo em reais: "R$ 500", "R$ 1,5 mil"
const reaisCompacto = (reais) =>
  reais >= 1000 ? `R$ ${(reais / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mil` : `R$ ${reais}`;

function Indicador({ titulo, valor, detalhe }) {
  return (
    <Cartao className="p-4">
      <p className="text-sm text-stone-500">{titulo}</p>
      <p className="tabular mt-1 text-2xl font-bold text-stone-900">{valor}</p>
      {detalhe && <p className="mt-0.5 text-xs text-stone-500">{detalhe}</p>}
    </Cartao>
  );
}

function DicaGrafico({ active, payload }) {
  if (!active || !payload?.length) return null;
  const { hora, valor, pedidos } = payload[0].payload;
  return (
    <div className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm shadow-lg">
      <p className="font-semibold text-stone-900">
        {hora}h às {hora + 1}h
      </p>
      <p className="tabular text-stone-700">{moeda(valor)}</p>
      <p className="text-xs text-stone-500">
        {pedidos} {pedidos === 1 ? 'pedido' : 'pedidos'}
      </p>
    </div>
  );
}

function VendasPorHora({ dados }) {
  const [verTabela, setVerTabela] = useState(false);

  // Mostra só a faixa de horas que teve movimento
  const comMovimento = dados.filter((h) => h.pedidos > 0);
  if (comMovimento.length === 0) {
    return <EstadoVazio icone={ChartColumn} titulo="Sem vendas no período" />;
  }
  const primeira = comMovimento[0].hora;
  const ultima = comMovimento[comMovimento.length - 1].hora;
  // O gráfico usa reais (não centavos) para o eixo ter valores redondos
  const faixa = dados.slice(primeira, ultima + 1).map((h) => ({ ...h, reais: h.valor / 100 }));
  const marcas = marcasDoEixo(Math.max(...faixa.map((h) => h.reais)));

  return (
    <>
      <div className="mb-2 flex justify-end">
        <button
          onClick={() => setVerTabela((v) => !v)}
          className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-stone-600 hover:bg-stone-100"
        >
          {verTabela ? <ChartColumn size={14} /> : <Table2 size={14} />}
          {verTabela ? 'Ver gráfico' : 'Ver tabela'}
        </button>
      </div>
      {verTabela ? (
        <div className="max-h-64 overflow-y-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase tracking-wide text-stone-500">
              <tr>
                <th className="py-1">Hora</th>
                <th className="py-1 text-right">Pedidos</th>
                <th className="py-1 text-right">Valor</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {faixa.map((h) => (
                <tr key={h.hora}>
                  <td className="tabular py-1.5">{String(h.hora).padStart(2, '0')}h</td>
                  <td className="tabular py-1.5 text-right">{h.pedidos}</td>
                  <td className="tabular py-1.5 text-right">{moeda(h.valor)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="h-64" role="img" aria-label="Gráfico de vendas por hora do dia">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={faixa} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
              <CartesianGrid vertical={false} stroke={COR_GRADE} />
              <XAxis
                dataKey="hora"
                tickFormatter={(h) => `${h}h`}
                tick={{ fill: COR_TEXTO_EIXO, fontSize: 12 }}
                axisLine={{ stroke: COR_GRADE }}
                tickLine={false}
              />
              <YAxis
                tickFormatter={reaisCompacto}
                ticks={marcas}
                domain={[0, marcas[marcas.length - 1]]}
                tick={{ fill: COR_TEXTO_EIXO, fontSize: 12 }}
                axisLine={false}
                tickLine={false}
                width={72}
              />
              <Tooltip content={<DicaGrafico />} cursor={{ fill: '#f5f5f4' }} />
              <Bar dataKey="reais" fill={COR_BARRA} radius={[4, 4, 0, 0]} maxBarSize={24} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </>
  );
}

// Painel da gerência: indicadores do período e situação atual do salão
export default function Painel() {
  const [periodoId, setPeriodoId] = useState('hoje');
  // Só o início vai na consulta: sem "fim", o servidor usa o momento atual,
  // então as atualizações ao vivo sempre incluem os pedidos mais recentes.
  const consulta = useMemo(() => {
    const { dias } = PERIODOS.find((p) => p.id === periodoId);
    const { inicio } = periodoDosUltimosDias(dias);
    return `inicio=${encodeURIComponent(inicio.toISOString())}`;
  }, [periodoId]);
  const { dados: resumo, carregando, recarregar } = useDados(`/relatorios/resumo?${consulta}`);

  // Pagamentos e pedidos novos atualizam o painel automaticamente
  useAoVivo(['conta:atualizada', 'pedido:criado', 'pedido:atualizado'], () => recarregar());

  const maiorQuantidade = resumo?.maisVendidos[0]?.quantidade || 1;
  const totalGarcons = resumo?.porGarcom.reduce((s, g) => s + g.valor, 0) || 1;

  return (
    <>
      <TituloPagina titulo="Painel" subtitulo="Resumo das vendas e situação atual do salão">
        <div className="flex rounded-lg bg-white p-1 shadow-sm ring-1 ring-stone-200">
          {PERIODOS.map((p) => (
            <button
              key={p.id}
              onClick={() => setPeriodoId(p.id)}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
                periodoId === p.id ? 'bg-stone-900 text-white' : 'text-stone-600 hover:bg-stone-100'
              }`}
            >
              {p.rotulo}
            </button>
          ))}
        </div>
      </TituloPagina>

      {carregando || !resumo ? (
        <Carregando />
      ) : (
        <div className="flex flex-col gap-4">
          {/* Agora */}
          <div className="flex flex-wrap gap-2 text-sm">
            <span className="flex items-center gap-2 rounded-full bg-white px-3 py-1.5 shadow-sm ring-1 ring-stone-200">
              <Armchair size={16} className="text-amber-600" /> <strong className="tabular">{resumo.agora.mesasOcupadas}</strong> mesas ocupadas
            </span>
            <span className="flex items-center gap-2 rounded-full bg-white px-3 py-1.5 shadow-sm ring-1 ring-stone-200">
              <ChefHat size={16} className="text-sky-600" /> <strong className="tabular">{resumo.agora.pedidosNaCozinha}</strong> pedidos na cozinha
            </span>
            <span className="flex items-center gap-2 rounded-full bg-white px-3 py-1.5 shadow-sm ring-1 ring-stone-200">
              <Receipt size={16} className="text-violet-600" /> <strong className="tabular">{resumo.agora.contasAguardando}</strong> aguardando pagamento
            </span>
          </div>

          {/* Indicadores do período */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Indicador
              titulo="Faturamento"
              valor={moeda(resumo.faturamento)}
              detalhe={resumo.taxaServico > 0 ? `inclui ${moeda(resumo.taxaServico)} de taxa de serviço` : 'contas pagas no período'}
            />
            <Indicador titulo="Contas pagas" valor={resumo.contasPagas} detalhe="atendimentos encerrados" />
            <Indicador titulo="Ticket médio" valor={moeda(resumo.ticketMedio)} detalhe="por conta" />
            <Indicador
              titulo="Pedidos"
              valor={resumo.pedidos}
              detalhe={`${resumo.pedidosCancelados} ${resumo.pedidosCancelados === 1 ? 'cancelado' : 'cancelados'}`}
            />
          </div>

          <div className="grid gap-4 xl:grid-cols-[2fr_1fr]">
            <Cartao className="p-4">
              <h2 className="font-semibold text-stone-900">Vendas por hora do dia</h2>
              <p className="text-xs text-stone-500">Valor dos pedidos lançados em cada hora (sem cancelados)</p>
              <VendasPorHora dados={resumo.vendasPorHora} />
            </Cartao>

            <Cartao className="p-4">
              <h2 className="mb-3 font-semibold text-stone-900">Itens mais vendidos</h2>
              {resumo.maisVendidos.length === 0 ? (
                <p className="text-sm text-stone-500">Sem vendas no período.</p>
              ) : (
                <ol className="flex flex-col gap-3">
                  {resumo.maisVendidos.map((item, i) => (
                    <li key={item.nomeProduto}>
                      <div className="flex items-baseline justify-between gap-2 text-sm">
                        <span className="truncate text-stone-800">
                          <span className="tabular mr-1.5 text-stone-400">{i + 1}.</span>
                          {item.nomeProduto}
                        </span>
                        <span className="tabular shrink-0 font-semibold text-stone-900">{item.quantidade} un.</span>
                      </div>
                      <div className="mt-1 flex items-center gap-2">
                        <div className="h-2 flex-1 rounded-full bg-stone-100">
                          <div
                            className="h-2 rounded-full"
                            style={{ width: `${(item.quantidade / maiorQuantidade) * 100}%`, backgroundColor: COR_BARRA }}
                          />
                        </div>
                        <span className="tabular w-24 text-right text-xs text-stone-500">{moeda(item.valor)}</span>
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </Cartao>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Cartao className="p-4">
              <h2 className="mb-3 font-semibold text-stone-900">Vendas por garçom</h2>
              <table className="w-full text-sm">
                <thead className="text-left text-xs uppercase tracking-wide text-stone-500">
                  <tr>
                    <th className="py-1">Garçom</th>
                    <th className="py-1 text-right">Pedidos</th>
                    <th className="py-1 text-right">Valor</th>
                    <th className="py-1 text-right">%</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {resumo.porGarcom.map((g) => (
                    <tr key={g.garcom.id}>
                      <td className="py-2">{g.garcom.nome}</td>
                      <td className="tabular py-2 text-right">{g.pedidos}</td>
                      <td className="tabular py-2 text-right">{moeda(g.valor)}</td>
                      <td className="tabular py-2 text-right text-stone-500">{Math.round((g.valor / totalGarcons) * 100)}%</td>
                    </tr>
                  ))}
                  {resumo.porGarcom.length === 0 && (
                    <tr>
                      <td colSpan={4} className="py-3 text-stone-500">
                        Sem pedidos no período.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </Cartao>

            <Cartao className="p-4">
              <h2 className="mb-3 font-semibold text-stone-900">Formas de pagamento</h2>
              <table className="w-full text-sm">
                <thead className="text-left text-xs uppercase tracking-wide text-stone-500">
                  <tr>
                    <th className="py-1">Forma</th>
                    <th className="py-1 text-right">Contas</th>
                    <th className="py-1 text-right">Valor</th>
                    <th className="py-1 text-right">%</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {resumo.porFormaPagamento.map((f) => (
                    <tr key={f.forma}>
                      <td className="py-2">{FORMAS_PAGAMENTO[f.forma]}</td>
                      <td className="tabular py-2 text-right">{f.quantidade}</td>
                      <td className="tabular py-2 text-right">{moeda(f.valor)}</td>
                      <td className="tabular py-2 text-right text-stone-500">
                        {resumo.faturamento ? Math.round((f.valor / resumo.faturamento) * 100) : 0}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Cartao>
          </div>
        </div>
      )}
    </>
  );
}
