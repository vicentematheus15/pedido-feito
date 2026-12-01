import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, definirAoExpirarSessao, tokenSalvo } from '../services/api.js';

const AuthContext = createContext(null);

// Guarda o usuário logado e oferece as funções de entrar e sair
export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [carregando, setCarregando] = useState(true);

  const sair = useCallback(() => {
    tokenSalvo.apagar();
    setUsuario(null);
  }, []);

  // Ao abrir o sistema, se houver um token salvo, recupera o usuário
  useEffect(() => {
    definirAoExpirarSessao(sair);
    if (!tokenSalvo.ler()) {
      setCarregando(false);
      return;
    }
    api
      .get('/auth/me')
      .then(setUsuario)
      .catch(() => tokenSalvo.apagar())
      .finally(() => setCarregando(false));
  }, [sair]);

  const entrar = useCallback(async (login, senha) => {
    const resposta = await api.post('/auth/login', { login, senha });
    tokenSalvo.salvar(resposta.token);
    setUsuario(resposta.usuario);
    return resposta.usuario;
  }, []);

  return (
    <AuthContext.Provider value={{ usuario, carregando, entrar, sair }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
