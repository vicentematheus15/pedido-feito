import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../services/api.js';

// Busca dados da API ao abrir a tela e oferece "recarregar" para atualizar.
// Ex.: const { dados, carregando, erro, recarregar } = useDados('/mesas');
export function useDados(caminho) {
  const [dados, setDados] = useState(null);
  const [erro, setErro] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const ultimaRequisicao = useRef(0);

  const recarregar = useCallback(async () => {
    if (!caminho) return;
    const numero = ++ultimaRequisicao.current;
    try {
      const resposta = await api.get(caminho);
      // Ignora respostas antigas que chegarem depois de uma mais nova
      if (numero !== ultimaRequisicao.current) return;
      setDados(resposta);
      setErro(null);
    } catch (falha) {
      if (numero === ultimaRequisicao.current) setErro(falha.message);
    } finally {
      if (numero === ultimaRequisicao.current) setCarregando(false);
    }
  }, [caminho]);

  useEffect(() => {
    setCarregando(true);
    recarregar();
  }, [recarregar]);

  return { dados, setDados, erro, carregando, recarregar };
}
