import { useEffect, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext.jsx';

// Executa "aoReceber(evento, dados)" sempre que o servidor enviar um dos eventos.
// Também executa ao reconectar ("connect"), para recuperar o que foi perdido
// enquanto a conexão esteve fora.
// Ex.: useAoVivo(['pedido:criado', 'pedido:atualizado'], () => recarregar());
export function useAoVivo(eventos, aoReceber) {
  const { socket } = useAuth();
  const funcao = useRef(aoReceber);

  useEffect(() => {
    funcao.current = aoReceber;
  });

  const chave = eventos.join('|');
  useEffect(() => {
    if (!socket) return;
    const tratadores = [...chave.split('|'), 'connect'].map((evento) => [
      evento,
      (dados) => funcao.current(evento, dados),
    ]);
    tratadores.forEach(([evento, tratador]) => socket.on(evento, tratador));
    return () => tratadores.forEach(([evento, tratador]) => socket.off(evento, tratador));
  }, [socket, chave]);
}
