import { useState } from 'react';
import { Ban } from 'lucide-react';
import { Botao, Modal } from './ui.jsx';
import { api } from '../services/api.js';
import { useAviso } from '../contexts/AvisoContext.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';

// Confirmação de cancelamento de pedido (o gerente precisa informar o motivo)
export function ModalCancelarPedido({ pedido, aoFechar, aoCancelar }) {
  const { usuario } = useAuth();
  const aviso = useAviso();
  const [motivo, setMotivo] = useState('');
  const [enviando, setEnviando] = useState(false);
  const motivoObrigatorio = usuario.perfil === 'gerente';

  async function confirmar() {
    setEnviando(true);
    try {
      await api.post(`/pedidos/${pedido.id}/cancelar`, { motivo });
      aviso.sucesso(`Pedido #${pedido.id} cancelado`);
      aoCancelar?.();
      aoFechar();
    } catch (falha) {
      aviso.erro(falha.message);
      setEnviando(false);
    }
  }

  return (
    <Modal
      aberto={Boolean(pedido)}
      titulo={`Cancelar pedido #${pedido?.id}`}
      aoFechar={aoFechar}
      rodape={
        <>
          <Botao variante="secundario" onClick={aoFechar}>
            Voltar
          </Botao>
          <Botao
            variante="perigo"
            icone={Ban}
            carregando={enviando}
            disabled={motivoObrigatorio && !motivo.trim()}
            onClick={confirmar}
          >
            Cancelar pedido
          </Botao>
        </>
      }
    >
      <label className="flex flex-col gap-1 text-sm">
        <span className="font-medium text-stone-700">
          Motivo {motivoObrigatorio ? '(obrigatório)' : '(opcional)'}
        </span>
        <textarea
          rows={3}
          maxLength={200}
          value={motivo}
          onChange={(e) => setMotivo(e.target.value)}
          placeholder="Ex.: cliente desistiu, item errado..."
          className="rounded-lg border border-stone-300 px-3 py-2 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-200"
          autoFocus
        />
      </label>
    </Modal>
  );
}
