import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { api, definirAoExpirarSessao, tokenSalvo } from '../services/api.js';

const AuthContext = createContext(null);

// Guarda o usuário logado, oferece as funções de entrar e sair
// e mantém a conexão de tempo real (Socket.IO) enquanto houver login.
export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [socket, setSocket] = useState(null);
  const [conectado, setConectado] = useState(false);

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

  // Conecta ao tempo real quando há usuário logado e desconecta ao sair
  const usuarioId = usuario?.id;
  useEffect(() => {
    if (!usuarioId) return;
    const conexao = io({ auth: { token: tokenSalvo.ler() } });
    conexao.on('connect', () => setConectado(true));
    conexao.on('disconnect', () => setConectado(false));
    conexao.on('connect_error', () => setConectado(false));
    setSocket(conexao);
    return () => {
      conexao.disconnect();
      setSocket(null);
      setConectado(false);
    };
  }, [usuarioId]);

  const entrar = useCallback(async (login, senha) => {
    const resposta = await api.post('/auth/login', { login, senha });
    tokenSalvo.salvar(resposta.token);
    setUsuario(resposta.usuario);
    return resposta.usuario;
  }, []);

  return (
    <AuthContext.Provider value={{ usuario, carregando, entrar, sair, socket, conectado }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
