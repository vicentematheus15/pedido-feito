import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ArrowLeft, Banknote, CircleCheck, CreditCard, Minus, Plus, QrCode, Undo2, Wallet } from 'lucide-react';
import { api } from '../../services/api.js';
import { useDados } from '../../hooks/useDados.js';
import { useAviso } from '../../contexts/AvisoContext.jsx';
import { Botao, Cartao, Carregando, EstadoVazio, Etiqueta, Modal } from '../../components/ui.jsx';
import { FORMAS_PAGAMENTO, STATUS_CONTA } from '../../utils/status.js';
import { centavosDeTexto, hora, moeda, textoDeCentavos } from '../../utils/formatar.js';

// Mesmo percentual usado pelo backend
const TAXA_SERVICO_PERCENTUAL = 10;

const ICONES_FORMA = { dinheiro: Banknote, credito: CreditCard, debito: CreditCard, pix: QrCode };

// Junta os itens iguais de todos os pedidos válidos (ex.: 2 + 1 refrigerantes = 3)
function consolidarItens(pedidos) {
  const mapa = new Map();
  pedidos
    .filter((p) => p.status !== 'cancelado')
    .flatMap((p) => p.itens)
    .forEach((item) => {
      const chave = `${item.nomeProduto}|${item.precoUnitario}`;
      const atual = mapa.get(chave) ?? { nome: item.nomeProduto, preco: item.precoUnitario, quantidade: 0, subtotal: 0 };
      atual.quantidade += item.quantidade;
      atual.subtotal += item.subtotal;
      mapa.set(chave, atual);
    });
  return [...mapa.values()];
}

// Sugestões de valores recebidos em dinheiro: exato e arredondados para cima
function sugestoesDinheiro(total) {
  const valores = [total, Math.ceil(total / 1000) * 1000, Math.ceil(total / 5000) * 5000, Math.ceil(total / 10000) * 10000];
  return [...new Set(valores)].sort((a, b) => a - b);
}

// Fechamento da conta pelo caixa
export default function FechamentoConta() {
  const { id } = useParams();
  const navegar = useNavigate();
  const aviso = useAviso();
  const { dados: conta, carregando, erro } = useDados(`/contas/${id}`);
  const [cobrarTaxa, setCobrarTaxa] = useState(true);
  const [pessoas, setPessoas] = useState(1);
  const [forma, setForma] = useState(null);
  const [recebidoTexto, setRecebidoTexto] = useState('');
  const [processando, setProcessando] = useState(null);
  const [comprovante, setComprovante] = useState(null);

  const itens = useMemo(() => (conta ? consolidarItens(conta.pedidos) : []), [conta]);

  if (carregando) return <Carregando />;
  if (erro) return <EstadoVazio titulo="Não foi possível abrir a conta" descricao={erro} />;

  const subtotal = conta.subtotal;
  const taxa = cobrarTaxa ? Math.round((subtotal * TAXA_SERVICO_PERCENTUAL) / 100) : 0;
  const total = subtotal + taxa;
  const recebido = forma === 'dinheiro' ? centavosDeTexto(recebidoTexto) : total;
  const troco = Number.isFinite(recebido) ? recebido - total : NaN;
  const dinheiroInsuficiente = forma === 'dinheiro' && !(troco >= 0);
  const cancelados = conta.pedidos.filter((p) => p.status === 'cancelado').length;

  async function confirmarPagamento() {
    setProcessando('pagar');
    try {
      const paga = await api.post(`/contas/${id}/pagar`, {
        formaPagamento: forma,
        cobrarTaxaServico: cobrarTaxa,
        valorRecebido: forma === 'dinheiro' ? recebido : undefined,
      });
      setComprovante(paga);
    } catch (falha) {
      aviso.erro(falha.message);
    } finally {
      setProcessando(null);
    }
  }

  async function devolverAoGarcom() {
    setProcessando('devolver');
    try {
      await api.post(`/contas/${id}/reabrir`);
      aviso.sucesso(`Conta da mesa ${conta.mesa.numero} devolvida ao garçom`);
      navegar('/caixa');
    } catch (falha) {
      aviso.erro(falha.message);
      setProcessando(null);
    }
  }

  const voltar = (
    <Link to="/caixa" className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-stone-500 hover:text-stone-800">
      <ArrowLeft size={16} /> Contas
    </Link>
  );

  if (conta.status !== 'aguardando_pagamento' && !comprovante) {
    return (
      <div className="mx-auto max-w-xl">
        {voltar}
        <EstadoVazio
          icone={Wallet}
          titulo={`Conta da mesa ${conta.mesa.numero}: ${STATUS_CONTA[conta.status].rotulo}`}
          descricao="Esta conta não está aguardando pagamento."
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl">
      {voltar}
      <div className="grid items-start gap-4 lg:grid-cols-[1fr_400px]">
        {/* Consumo */}
        <Cartao>
          <div className="flex flex-wrap items-center gap-2 border-b border-stone-100 p-4">
            <h1 className="text-2xl font-bold text-stone-900">Mesa {String(conta.mesa.numero).padStart(2, '0')}</h1>
            <Etiqueta cor="roxo">Aguardando pagamento</Etiqueta>
            <p className="w-full text-sm text-stone-500">
              {conta.nomeCliente} · Garçom: {conta.garcom.nome} · aberta às {hora(conta.criadoEm)}
              {conta.solicitadaEm && ` · pediu a conta às ${hora(conta.solicitadaEm)}`}
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs uppercase tracking-wide text-stone-500">
                <tr>
                  <th className="px-4 py-2">Qtd</th>
                  <th className="px-4 py-2">Item</th>
                  <th className="px-4 py-2 text-right">Unitário</th>
                  <th className="px-4 py-2 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {itens.map((item) => (
                  <tr key={`${item.nome}-${item.preco}`}>
                    <td className="tabular px-4 py-2 font-semibold">{item.quantidade}</td>
                    <td className="px-4 py-2">{item.nome}</td>
                    <td className="tabular px-4 py-2 text-right text-stone-500">{moeda(item.preco)}</td>
                    <td className="tabular px-4 py-2 text-right">{moeda(item.subtotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="border-t border-stone-100 px-4 py-3 text-xs text-stone-500">
            {conta.pedidos.length} {conta.pedidos.length === 1 ? 'pedido' : 'pedidos'}
            {cancelados > 0 && ` (${cancelados} cancelado${cancelados > 1 ? 's' : ''}, fora da conta)`}
          </p>
        </Cartao>

        {/* Pagamento */}
        <Cartao className="flex flex-col gap-4 p-4">
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-stone-600">Consumo</span>
              <span className="tabular">{moeda(subtotal)}</span>
            </div>
            <label className="flex cursor-pointer items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-stone-600">
                <input
                  type="checkbox"
                  checked={cobrarTaxa}
                  onChange={(e) => setCobrarTaxa(e.target.checked)}
                  className="h-4 w-4 accent-orange-600"
                />
                Taxa de serviço ({TAXA_SERVICO_PERCENTUAL}%)
              </span>
              <span className="tabular">{moeda(taxa)}</span>
            </label>
            <div className="flex items-end justify-between border-t border-stone-200 pt-2">
              <span className="font-medium text-stone-800">Total</span>
              <span className="tabular text-3xl font-bold text-stone-900">{moeda(total)}</span>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-lg bg-stone-50 p-2 text-sm">
            <span className="text-stone-600">Dividir por</span>
            <div className="flex items-center gap-2">
              <button onClick={() => setPessoas((n) => Math.max(1, n - 1))} className="rounded-md p-1.5 hover:bg-stone-200" aria-label="Menos pessoas">
                <Minus size={16} />
              </button>
              <span className="tabular w-16 text-center font-semibold">
                {pessoas} {pessoas === 1 ? 'pessoa' : 'pessoas'}
              </span>
              <button onClick={() => setPessoas((n) => Math.min(30, n + 1))} className="rounded-md p-1.5 hover:bg-stone-200" aria-label="Mais pessoas">
                <Plus size={16} />
              </button>
            </div>
            <span className="tabular font-semibold">{moeda(Math.ceil(total / pessoas))}</span>
          </div>

          <div>
            <p className="mb-2 text-sm font-medium text-stone-700">Forma de pagamento</p>
            <div className="grid grid-cols-2 gap-2">
              {Object.entries(FORMAS_PAGAMENTO).map(([chave, rotulo]) => {
                const Icone = ICONES_FORMA[chave];
                return (
                  <button
                    key={chave}
                    onClick={() => setForma(chave)}
                    className={`flex items-center gap-2 rounded-lg border-2 px-3 py-2.5 text-left text-sm font-medium transition ${
                      forma === chave ? 'border-orange-500 bg-orange-50 text-orange-800' : 'border-stone-200 hover:border-stone-300'
                    }`}
                  >
                    <Icone size={18} /> {rotulo}
                  </button>
                );
              })}
            </div>
          </div>

          {forma === 'dinheiro' && (
            <div className="space-y-2">
              <label className="flex flex-col gap-1 text-sm">
                <span className="font-medium text-stone-700">Valor recebido</span>
                <input
                  inputMode="decimal"
                  value={recebidoTexto}
                  onChange={(e) => setRecebidoTexto(e.target.value)}
                  placeholder="0,00"
                  className="tabular h-11 rounded-lg border border-stone-300 px-3 text-lg outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-200"
                  autoFocus
                />
              </label>
              <div className="flex flex-wrap gap-2">
                {sugestoesDinheiro(total).map((valor) => (
                  <button
                    key={valor}
                    onClick={() => setRecebidoTexto(textoDeCentavos(valor))}
                    className="tabular rounded-full bg-stone-100 px-3 py-1 text-sm hover:bg-stone-200"
                  >
                    {valor === total ? 'Valor exato' : moeda(valor)}
                  </button>
                ))}
              </div>
              {recebidoTexto && (
                <p className={`tabular rounded-lg px-3 py-2 text-sm font-semibold ${dinheiroInsuficiente ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-800'}`}>
                  {dinheiroInsuficiente
                    ? Number.isFinite(troco)
                      ? `Faltam ${moeda(-troco)}`
                      : 'Valor inválido'
                    : `Troco: ${moeda(troco)}`}
                </p>
              )}
            </div>
          )}

          <Botao
            variante="sucesso"
            tamanho="lg"
            icone={CircleCheck}
            disabled={!forma || dinheiroInsuficiente}
            carregando={processando === 'pagar'}
            onClick={confirmarPagamento}
          >
            Confirmar pagamento
          </Botao>
          <Botao variante="fantasma" icone={Undo2} carregando={processando === 'devolver'} onClick={devolverAoGarcom}>
            Devolver ao garçom
          </Botao>
        </Cartao>
      </div>

      <Modal aberto={Boolean(comprovante)} titulo="Pagamento registrado" aoFechar={() => navegar('/caixa')}>
        {comprovante && (
          <div className="flex flex-col items-center gap-3 text-center">
            <CircleCheck size={48} className="text-emerald-600" />
            <p className="text-stone-600">
              Mesa {comprovante.mesa.numero} · {comprovante.nomeCliente}
            </p>
            <p className="tabular text-3xl font-bold text-stone-900">{moeda(comprovante.total)}</p>
            <p className="text-sm text-stone-500">
              {FORMAS_PAGAMENTO[comprovante.formaPagamento]}
              {comprovante.taxaServico > 0 && ` · taxa de serviço ${moeda(comprovante.taxaServico)}`}
            </p>
            {comprovante.formaPagamento === 'dinheiro' && (
              <p className="tabular w-full rounded-lg bg-emerald-50 py-3 text-lg font-semibold text-emerald-800">
                Recebido {moeda(comprovante.valorRecebido)} · Troco {moeda(comprovante.troco)}
              </p>
            )}
            <Botao tamanho="lg" className="mt-2 w-full" onClick={() => navegar('/caixa')}>
              Voltar ao caixa
            </Botao>
          </div>
        )}
      </Modal>
    </div>
  );
}
