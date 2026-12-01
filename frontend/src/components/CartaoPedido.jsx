import { MessageSquareText } from 'lucide-react';
import { Etiqueta } from './ui.jsx';
import { STATUS_PEDIDO } from '../utils/status.js';
import { hora, moeda, primeiroNome } from '../utils/formatar.js';

// Exibe um pedido com seus itens. "acoes" recebe os botões de cada tela.
export function CartaoPedido({ pedido, acoes }) {
  const status = STATUS_PEDIDO[pedido.status];
  const cancelado = pedido.status === 'cancelado';

  return (
    <article className={`rounded-xl border bg-white shadow-sm ${cancelado ? 'border-red-200 opacity-75' : 'border-stone-200'}`}>
      <header className="flex flex-wrap items-center gap-2 border-b border-stone-100 px-4 py-2.5">
        <span className="font-semibold text-stone-900">Pedido #{pedido.id}</span>
        <span className="tabular text-sm text-stone-500">
          {hora(pedido.criadoEm)}
          {pedido.garcom && ` · ${primeiroNome(pedido.garcom.nome)}`}
        </span>
        <Etiqueta cor={status.cor} className="ml-auto">
          {status.rotulo}
        </Etiqueta>
      </header>

      <ul className={`divide-y divide-stone-100 px-4 ${cancelado ? 'line-through decoration-red-300' : ''}`}>
        {pedido.itens.map((item) => (
          <li key={item.id} className="flex gap-3 py-2 text-sm">
            <span className="tabular w-7 shrink-0 font-semibold text-stone-900">{item.quantidade}×</span>
            <div className="min-w-0 flex-1">
              <p className="text-stone-800">{item.nomeProduto}</p>
              {item.observacao && (
                <p className="flex items-center gap-1 text-xs font-medium text-amber-700">
                  <MessageSquareText size={12} /> {item.observacao}
                </p>
              )}
            </div>
            <span className="tabular shrink-0 text-stone-600">{moeda(item.subtotal)}</span>
          </li>
        ))}
      </ul>

      {cancelado && (
        <p className="mx-4 mb-2 rounded-lg bg-red-50 px-3 py-1.5 text-xs text-red-700">
          Cancelado{pedido.canceladoPor && ` por ${primeiroNome(pedido.canceladoPor.nome)}`}
          {pedido.motivoCancelamento && `: ${pedido.motivoCancelamento}`}
        </p>
      )}

      <footer className="flex flex-wrap items-center gap-2 border-t border-stone-100 px-4 py-2.5">
        <span className="text-sm text-stone-500">Total</span>
        <span className="tabular font-semibold text-stone-900">{moeda(pedido.total)}</span>
        {acoes && <div className="ml-auto flex flex-wrap gap-2">{acoes}</div>}
      </footer>
    </article>
  );
}
