import { Fragment, useState } from 'react';
import { ChevronDown, ChevronRight, ClipboardList, Download, Eraser, Filter } from 'lucide-react';
import { useDados } from '../../hooks/useDados.js';
import { Botao, Campo, Cartao, Carregando, EstadoVazio, Etiqueta, Selecao, TituloPagina } from '../../components/ui.jsx';
import { FORMAS_PAGAMENTO, STATUS_PEDIDO } from '../../utils/status.js';
import { centavosDeTexto, dataHora, moeda } from '../../utils/formatar.js';
import { paraCampoData, periodoDosUltimosDias } from '../../utils/periodo.js';

function filtrosIniciais() {
  const { inicio, fim } = periodoDosUltimosDias(6);
  fim.setHours(23, 59, 0, 0);
  return {
    inicio: paraCampoData(inicio),
    fim: paraCampoData(fim),
    mesa: '',
    garcomId: '',
    status: '',
    formaPagamento: '',
    valorMin: '',
    valorMax: '',
  };
}

// Transforma os filtros do formulário na consulta enviada à API
function montarConsulta(filtros) {
  const parametros = new URLSearchParams();
  parametros.set('inicio', new Date(filtros.inicio).toISOString());
  parametros.set('fim', new Date(filtros.fim).toISOString());
  for (const campo of ['mesa', 'garcomId', 'status', 'formaPagamento']) {
    if (filtros[campo]) parametros.set(campo, filtros[campo]);
  }
  for (const campo of ['valorMin', 'valorMax']) {
    const centavos = centavosDeTexto(filtros[campo]);
    if (Number.isFinite(centavos)) parametros.set(campo, String(centavos));
  }
  return parametros.toString();
}

// Gera e baixa um arquivo CSV (abre no Excel) com os pedidos listados
function exportarCsv(pedidos) {
  const cabecalho = ['Pedido', 'Data/hora', 'Mesa', 'Cliente', 'Garçom', 'Status', 'Itens', 'Total (R$)', 'Pagamento'];
  const linhas = pedidos.map((p) => [
    p.id,
    dataHora(p.criadoEm),
    p.conta.mesa.numero,
    p.conta.nomeCliente,
    p.garcom.nome,
    STATUS_PEDIDO[p.status].rotulo,
    p.itens.map((i) => `${i.quantidade}x ${i.nomeProduto}`).join(' | '),
    (p.total / 100).toFixed(2).replace('.', ','),
    p.conta.formaPagamento ? FORMAS_PAGAMENTO[p.conta.formaPagamento] : '',
  ]);
  const escapar = (valor) => `"${String(valor).replace(/"/g, '""')}"`;
  const conteudo = [cabecalho, ...linhas].map((linha) => linha.map(escapar).join(';')).join('\r\n');
  // O "﻿" no início faz o Excel reconhecer os acentos (UTF-8)
  const arquivo = new Blob(['﻿' + conteudo], { type: 'text/csv;charset=utf-8' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(arquivo);
  link.download = `pedidos-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(link.href);
}

// Relatório de pedidos com filtros por período, mesa, garçom, status, pagamento e valor
export default function Pedidos() {
  const [filtros, setFiltros] = useState(filtrosIniciais);
  const [consulta, setConsulta] = useState(() => montarConsulta(filtrosIniciais()));
  const [aberto, setAberto] = useState(null);
  const { dados: usuarios } = useDados('/usuarios');
  const { dados: resultado, carregando, erro } = useDados(`/relatorios/pedidos?${consulta}`);

  const garcons = usuarios?.filter((u) => ['garcom', 'gerente'].includes(u.perfil)) ?? [];
  const alterar = (campo) => (e) => setFiltros({ ...filtros, [campo]: e.target.value });

  function aplicar(e) {
    e.preventDefault();
    setAberto(null);
    setConsulta(montarConsulta(filtros));
  }

  function limpar() {
    const iniciais = filtrosIniciais();
    setFiltros(iniciais);
    setConsulta(montarConsulta(iniciais));
  }

  return (
    <>
      <TituloPagina titulo="Pedidos" subtitulo="Histórico com filtros por mesa, valor, horário e mais">
        <Botao
          variante="secundario"
          icone={Download}
          disabled={!resultado?.pedidos.length}
          onClick={() => exportarCsv(resultado.pedidos)}
        >
          Exportar CSV
        </Botao>
      </TituloPagina>

      <Cartao className="mb-4 p-4">
        <form onSubmit={aplicar} className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-8">
          <Campo rotulo="De" name="inicio" type="datetime-local" value={filtros.inicio} onChange={alterar('inicio')} className="col-span-2 md:col-span-2" required />
          <Campo rotulo="Até" name="fim" type="datetime-local" value={filtros.fim} onChange={alterar('fim')} className="col-span-2 md:col-span-2" required />
          <Campo rotulo="Mesa" name="mesa" type="number" min={1} value={filtros.mesa} onChange={alterar('mesa')} placeholder="Todas" />
          <Selecao rotulo="Garçom" name="garcomId" value={filtros.garcomId} onChange={alterar('garcomId')}>
            <option value="">Todos</option>
            {garcons.map((u) => (
              <option key={u.id} value={u.id}>
                {u.nome}
              </option>
            ))}
          </Selecao>
          <Selecao rotulo="Status" name="status" value={filtros.status} onChange={alterar('status')}>
            <option value="">Todos</option>
            {Object.entries(STATUS_PEDIDO).map(([chave, { rotulo }]) => (
              <option key={chave} value={chave}>
                {rotulo}
              </option>
            ))}
          </Selecao>
          <Selecao rotulo="Pagamento" name="formaPagamento" value={filtros.formaPagamento} onChange={alterar('formaPagamento')}>
            <option value="">Todos</option>
            {Object.entries(FORMAS_PAGAMENTO).map(([chave, rotulo]) => (
              <option key={chave} value={chave}>
                {rotulo}
              </option>
            ))}
          </Selecao>
          <Campo rotulo="Valor mínimo (R$)" name="valorMin" inputMode="decimal" value={filtros.valorMin} onChange={alterar('valorMin')} placeholder="0,00" />
          <Campo rotulo="Valor máximo (R$)" name="valorMax" inputMode="decimal" value={filtros.valorMax} onChange={alterar('valorMax')} placeholder="0,00" />
          <div className="col-span-2 flex items-end gap-2 md:col-span-4 xl:col-span-6 xl:justify-end">
            <Botao variante="fantasma" icone={Eraser} onClick={limpar}>
              Limpar
            </Botao>
            <Botao type="submit" icone={Filter}>
              Filtrar
            </Botao>
          </div>
        </form>
      </Cartao>

      {carregando && <Carregando />}
      {erro && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{erro}</p>}

      {!carregando && resultado && (
        <>
          <p className="mb-2 text-sm text-stone-600">
            <strong>{resultado.totais.quantidade}</strong> {resultado.totais.quantidade === 1 ? 'pedido' : 'pedidos'} ·{' '}
            <strong className="tabular">{moeda(resultado.totais.valor)}</strong> em pedidos válidos
            {resultado.limitado && ' · mostrando os 500 mais recentes'}
          </p>

          {resultado.pedidos.length === 0 ? (
            <EstadoVazio icone={ClipboardList} titulo="Nenhum pedido encontrado" descricao="Ajuste os filtros e tente novamente." />
          ) : (
            <Cartao className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-sm">
                <thead className="bg-stone-50 text-left text-xs uppercase tracking-wide text-stone-500">
                  <tr>
                    <th className="w-8 px-3 py-2" />
                    <th className="px-3 py-2">Pedido</th>
                    <th className="px-3 py-2">Data/hora</th>
                    <th className="px-3 py-2">Mesa</th>
                    <th className="px-3 py-2">Cliente</th>
                    <th className="px-3 py-2">Garçom</th>
                    <th className="px-3 py-2">Status</th>
                    <th className="px-3 py-2">Pagamento</th>
                    <th className="px-3 py-2 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {resultado.pedidos.map((p) => (
                    <Fragment key={p.id}>
                      <tr
                        onClick={() => setAberto(aberto === p.id ? null : p.id)}
                        className={`cursor-pointer hover:bg-stone-50 ${p.status === 'cancelado' ? 'text-stone-400' : ''}`}
                      >
                        <td className="px-3 py-2 text-stone-400">{aberto === p.id ? <ChevronDown size={16} /> : <ChevronRight size={16} />}</td>
                        <td className="tabular px-3 py-2 font-medium">#{p.id}</td>
                        <td className="tabular px-3 py-2">{dataHora(p.criadoEm)}</td>
                        <td className="tabular px-3 py-2">{p.conta.mesa.numero}</td>
                        <td className="px-3 py-2">{p.conta.nomeCliente}</td>
                        <td className="px-3 py-2">{p.garcom.nome}</td>
                        <td className="px-3 py-2">
                          <Etiqueta cor={STATUS_PEDIDO[p.status].cor}>{STATUS_PEDIDO[p.status].rotulo}</Etiqueta>
                        </td>
                        <td className="px-3 py-2 text-stone-600">
                          {p.conta.formaPagamento ? FORMAS_PAGAMENTO[p.conta.formaPagamento] : <span className="text-stone-400">em aberto</span>}
                        </td>
                        <td className="tabular px-3 py-2 text-right font-medium">{moeda(p.total)}</td>
                      </tr>
                      {aberto === p.id && (
                        <tr className="bg-stone-50">
                          <td />
                          <td colSpan={8} className="px-3 py-3">
                            <ul className="space-y-1">
                              {p.itens.map((item) => (
                                <li key={item.id} className="flex gap-3">
                                  <span className="tabular w-8 font-semibold">{item.quantidade}×</span>
                                  <span className="flex-1">
                                    {item.nomeProduto}
                                    {item.observacao && <span className="ml-2 text-xs text-amber-700">({item.observacao})</span>}
                                  </span>
                                  <span className="tabular text-stone-500">{moeda(item.subtotal)}</span>
                                </li>
                              ))}
                            </ul>
                            {p.motivoCancelamento && <p className="mt-2 text-xs text-red-700">Motivo do cancelamento: {p.motivoCancelamento}</p>}
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  ))}
                </tbody>
              </table>
            </Cartao>
          )}
        </>
      )}
    </>
  );
}
