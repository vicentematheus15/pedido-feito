import { useEffect, useState } from 'react';

// Devolve o horário atual, atualizado a cada "intervalo" milissegundos.
// Usado para os cronômetros (ex.: há quanto tempo o pedido está na cozinha).
export function useAgora(intervalo = 30000) {
  const [agora, setAgora] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setAgora(Date.now()), intervalo);
    return () => clearInterval(id);
  }, [intervalo]);
  return agora;
}
