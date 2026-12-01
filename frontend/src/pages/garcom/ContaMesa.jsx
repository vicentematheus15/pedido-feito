import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ArrowLeft, Ban, ClipboardList, DoorOpen, HandPlatter, Plus, Receipt, Undo2 } from 'lucide-react';
import { api } from '../../services/api.js';
import { useDados } from '../../hooks/useDados.js';
import { useAoVivo } from '../../hooks/useAoVivo.js';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useAviso } from '../../contexts/AvisoContext.jsx';
import { Botao, Cartao, Carregando, EstadoVazio, Etiqueta, ModalConfirmacao } from '../../components/ui.jsx';
import { CartaoPedido } from '../../components/CartaoPedido.jsx';
import { ModalCancelarPedido } from '../../components/ModalCancelarPedido.jsx';
import { FORMAS_PAGAMENTO, STATUS_CONTA } from '../../utils/status.js';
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
  const [confirmacao, setConfirmacao] = useState(null); // 'solicitar' | 'liberar'

  // Atualiza a tela quando um pedido desta conta muda (ex.: a cozinha marcou como pronto)
  useAoVivo(['pedido:criado', 'pedido:atualizado', 'conta:atualizada'], (evento, dados) => {
    const daConta = evento === 'conta:atualizada' ? dados?.id : dados?.contaId;
    if (evento === 'connect' || String(daConta) === String(id)) recarregar();
  });

  // Executa uma ação na API mostrando o carregamento e os erros
  async function executar(chave, acao) {
    setProcessando(chave);
    try {
      await acao();
    } catch (falha) {
      aviso.erro(falha.message);
    } finally {
      setProcessando(null);
    }
  }

  const marcarEntregue = (pedido) =>
    executar(pedido.id, async () => {
      await api.patch(`/pedidos/${pedido.id}/status`, { status: 'entregue' });
      await recarregar();
    });

  const pedirConta = () =>
    executar('solicitar', async () => {
      await api.post(`/contas/${id}/solicitar`);
      aviso.sucesso(`Conta da mesa ${conta.mesa.numero} enviada ao caixa`);
      navegar('/garcom');
    });

  const liberarMesa = () =>
    executar('liberar', async () => {
      await api.post(`/contas/${id}/cancelar`);
      aviso.sucesso(`Mesa ${conta.mesa.numero} liberada`);
      navegar('/garcom');
    });

  const reabrir = () =>
    executar('reabrir', async () => {
      await api.post(`/contas/${id}/reabrir`);
      aviso.sucesso('Conta reaberta. Já é possível lançar novos pedidos.');
      await recarregar();
    });

  if (carregando) return <Carregando />;
  if (erro) return <EstadoVazio icone={ClipboardList} titulo="Não foi possível abrir a conta" descricao={erro} />;

  const ehGerente = usuario.perfil === 'gerente';
  const aberta = conta.status === 'aberta';
  const emAndamento = ['aberta', 'aguardando_pagamento'].includes(conta.status);
  const pedidosRecentesPrimeiro = [...conta.pedidos].reverse();
  const pendentes = conta.pedidos.filter((p) => !['entregue', 'cancelado'].includes(p.status));
  const validos = conta.pedidos.filter((p) => p.status !== 'cancelado');
  const podePedirConta = pendentes.length === 0 && conta.pedidos.some((p) => p.status === 'entregue');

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
            <p className="text-xs uppercase tracking-wide text-stone-500">{conta.status === 'paga' ? 'Total pago' : 'Consumo'}</p>
            <p className="tabular text-2xl font-bold text-stone-900">{moeda(conta.status === 'paga' ? conta.total : conta.subtotal)}</p>
          </div>
        </div>

        {aberta && (
          <div className="mt-4 border-t border-stone-100 pt-4">
            <div className="flex flex-wrap gap-2">
              <Botao icone={Plus} tamanho="lg" onClick={() => navegar(`/garcom/conta/${conta.id}/novo-pedido`)}>
                Novo pedido
              </Botao>
              {validos.length > 0 ? (
                <Botao variante="secundario" icone={Receipt} tamanho="lg" disabled={!podePedirConta} onClick={() => setConfirmacao('solicitar')}>
                  Pedir a conta
                </Botao>
              ) : (
                <Botao variante="secundario" icone={DoorOpen} tamanho="lg" onClick={() => setConfirmacao('liberar')}>
                  Liberar mesa
                </Botao>
              )}
            </div>
            {validos.length > 0 && !podePedirConta && (
              <p className="mt-2 text-xs text-stone-500">
                Para pedir a conta, todos os pedidos precisam estar entregues
                {pendentes.length > 0 && ` (faltam ${pendentes.length})`}.
              </p>
            )}
          </div>
        )}

        {conta.status === 'aguardando_pagamento' && (
          <div className="mt-4 flex flex-wrap items-center gap-3 rounded-lg bg-violet-50 p-3 text-sm text-violet-800">
            <Receipt size={18} />
            <p className="flex-1">
              Conta enviada ao caixa às {hora(conta.solicitadaEm)}. Se o cliente quiser pedir mais, reabra a conta.
            </p>
            <Botao variante="secundario" tamanho="sm" icone={Undo2} carregando={processando === 'reabrir'} onClick={reabrir}>
              Reabrir conta
            </Botao>
          </div>
        )}

        {conta.status === 'paga' && (
          <p className="mt-4 rounded-lg bg-stone-100 p-3 text-sm text-stone-700">
            Conta paga às {hora(conta.fechadaEm)} · {FORMAS_PAGAMENTO[conta.formaPagamento]}
            {conta.taxaServico > 0 && ` · inclui taxa de serviço de ${moeda(conta.taxaServico)}`}
          </p>
        )}
        {conta.status === 'cancelada' && (
          <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">Conta cancelada às {hora(conta.fechadaEm)}, sem consumo.</p>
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

      <ModalConfirmacao
        aberto={confirmacao === 'solicitar'}
        titulo="Pedir a conta"
        textoConfirmar="Enviar ao caixa"
        icone={Receipt}
        carregando={processando === 'solicitar'}
        aoConfirmar={pedirConta}
        aoFechar={() => setConfirmacao(null)}
      >
        Enviar a conta da <strong>mesa {conta.mesa.numero}</strong> ({conta.nomeCliente}) no valor de{' '}
        <strong>{moeda(conta.subtotal)}</strong> para o caixa?
      </ModalConfirmacao>

      <ModalConfirmacao
        aberto={confirmacao === 'liberar'}
        titulo="Liberar mesa"
        textoConfirmar="Liberar mesa"
        variante="perigo"
        icone={DoorOpen}
        carregando={processando === 'liberar'}
        aoConfirmar={liberarMesa}
        aoFechar={() => setConfirmacao(null)}
      >
        A conta da mesa {conta.mesa.numero} não tem consumo. Deseja cancelá-la e deixar a mesa livre?
      </ModalConfirmacao>
    </div>
  );
}
