import { useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { useAviso } from '../contexts/AvisoContext.jsx';
import { useAoVivo } from '../hooks/useAoVivo.js';
import { liberarAudio, tocarAlerta } from '../utils/som.js';

// Mostra (com som) as notificações enviadas pelo servidor para este usuário,
// como "Pedido #12 da mesa 4 está pronto!" para o garçom.
export function NotificacoesAoVivo() {
  const aviso = useAviso();

  useAoVivo(['notificacao'], (evento, dados) => {
    if (evento !== 'notificacao') return;
    aviso.info(dados.mensagem);
    tocarAlerta(dados.tipo === 'pedido-pronto' ? 'pronto' : 'aviso');
  });

  // Destrava o áudio no primeiro clique em qualquer lugar da página
  useEffect(() => {
    const destravar = () => liberarAudio();
    window.addEventListener('pointerdown', destravar, { once: true });
    return () => window.removeEventListener('pointerdown', destravar);
  }, []);

  return null;
}

// Indicador de conexão em tempo real exibido no cabeçalho
export function IndicadorAoVivo() {
  const { conectado } = useAuth();
  return (
    <span
      className={`hidden items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium sm:flex ${
        conectado ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
      }`}
      title={conectado ? 'Recebendo atualizações em tempo real' : 'Tentando reconectar ao servidor'}
    >
      <span className={`h-2 w-2 rounded-full ${conectado ? 'animate-pulse bg-emerald-500' : 'bg-amber-500'}`} />
      {conectado ? 'Ao vivo' : 'Reconectando...'}
    </span>
  );
}
