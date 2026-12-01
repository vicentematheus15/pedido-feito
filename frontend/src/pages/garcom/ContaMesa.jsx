import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ArrowLeft, Ban, ClipboardList, HandPlatter, Plus } from 'lucide-react';
import { api } from '../../services/api.js';
import { useDados } from '../../hooks/useDados.js';
import { useAoVivo } from '../../hooks/useAoVivo.js';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useAviso } from '../../contexts/AvisoContext.jsx';
import { Botao, Cartao, Carregando, EstadoVazio, Etiqueta } from '../../components/ui.jsx';
import { CartaoPedido } from '../../components/CartaoPedido.jsx';
import { ModalCancelarPedido } from '../../components/ModalCancelarPedido.jsx';
import { STATUS_CONTA } from '../../utils/status.js';
import { hora, moeda, tempoDecorrido } from '../../utils/formatar.js';

// Conta da mesa: pedidos lançados e ações do garçom
export default function ContaMesa() {
  const { id } = useParams();
  const navegar = useNavigate();
  const { usuario } = useAuth();
  const aviso = useAviso();
  const { dados: conta, carregando, erro, recarregar } = useDados(`/contas/${id}`);
  const [pedidoParaCancelar, setPedidoParaCancelar] = useState(null);
  const [processando, setProcessando] = useState(null);

  // Atualiza a tela quando um pedido desta conta muda (ex.: a cozinha marcou como pronto)
  useAoVivo(['pedido:criado', 'pedido:atualizado', 'conta:atualizada'], (evento, dados) => {
    const daConta = evento === 'conta:atualizada' ? dados?.id : dados?.contaId;
    if (evento === 'connect' || String(daConta) === String(id)) recarregar();
  });

  async function marcarEntregue(pedido) {
    setProcessando(pedido.id);
    try {
      await api.patch(`/pedidos/${pedido.id}/status`, { status: 'entregue' });
      await recarregar();
    } catch (falha) {
      aviso.erro(falha.message);
    } finally {
      setProcessando(null);
    }
  }

  if (carregando) return <Carregando />;
  if (erro) return <EstadoVazio icone={ClipboardList} titulo="Não foi possível abrir a conta" descricao={erro} />;

  const ehGerente = usuario.perfil === 'gerente';
  const aberta = conta.status === 'aberta';
  const emAndamento = ['aberta', 'aguardando_pagamento'].includes(conta.status);
  const pedidosRecentesPrimeiro = [...conta.pedidos].reverse();

  // Garçom cancela só pedido "recebido"; gerente cancela qualquer um (com motivo)
  const podeCancelar = (pedido) =>
    emAndamento && pedido.status !== 'cancelado' && (ehGerente || pedido.status === 'recebido');

  return (
    <div className="mx-auto max-w-3xl">
      <Link to="/garcom" className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-stone-500 hover:text-stone-800">
        <ArrowLeft size={16} /> Mesas
      </Link>

      <Cartao className="mb-4 p-4">
        <div className="flex flex-wrap items-start gap-4">
          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold text-stone-900">Mesa {String(conta.mesa.numero).padStart(2, '0')}</h1>
              <Etiqueta cor={STATUS_CONTA[conta.status].cor}>{STATUS_CONTA[conta.status].rotulo}</Etiqueta>
            </div>
            <p className="text-stone-700">{conta.nomeCliente}</p>
            <p className="tabular text-sm text-stone-500">
              Aberta às {hora(conta.criadoEm)} ({tempoDecorrido(conta.criadoEm)}) · Garçom: {conta.garcom.nome}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs uppercase tracking-wide text-stone-500">Consumo</p>
            <p className="tabular text-2xl font-bold text-stone-900">{moeda(conta.subtotal)}</p>
          </div>
        </div>

        {aberta && (
          <div className="mt-4 flex flex-wrap gap-2 border-t border-stone-100 pt-4">
            <Botao icone={Plus} tamanho="lg" onClick={() => navegar(`/garcom/conta/${conta.id}/novo-pedido`)}>
              Novo pedido
            </Botao>
          </div>
        )}
      </Cartao>

      <h2 className="mb-2 font-semibold text-stone-700">Pedidos ({conta.pedidos.length})</h2>
      {conta.pedidos.length === 0 ? (
        <EstadoVazio icone={ClipboardList} titulo="Nenhum pedido ainda" descricao="Use o botão Novo pedido para lançar os itens desta mesa." />
      ) : (
        <div className="flex flex-col gap-3">
          {pedidosRecentesPrimeiro.map((pedido) => (
            <CartaoPedido
              key={pedido.id}
              pedido={pedido}
              acoes={
                <>
                  {podeCancelar(pedido) && (
                    <Botao variante="fantasma" tamanho="sm" icone={Ban} onClick={() => setPedidoParaCancelar(pedido)}>
                      Cancelar
                    </Botao>
                  )}
                  {pedido.status === 'pronto' && (
                    <Botao
                      variante="sucesso"
                      tamanho="sm"
                      icone={HandPlatter}
                      carregando={processando === pedido.id}
                      onClick={() => marcarEntregue(pedido)}
                    >
                      Marcar entregue
                    </Botao>
                  )}
                </>
              }
            />
          ))}
        </div>
      )}

      {pedidoParaCancelar && (
        <ModalCancelarPedido
          pedido={pedidoParaCancelar}
          aoFechar={() => setPedidoParaCancelar(null)}
          aoCancelar={recarregar}
        />
      )}
    </div>
  );
}
