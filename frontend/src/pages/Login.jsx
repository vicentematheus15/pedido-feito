import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { LogIn, UtensilsCrossed } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { PERFIS } from '../utils/perfis.js';
import { Botao, Campo } from '../components/ui.jsx';

// Usuários criados pelo seed, exibidos para facilitar a demonstração
const USUARIOS_DEMO = [
  { login: 'joao', perfil: 'Garçom' },
  { login: 'cozinha', perfil: 'Cozinha' },
  { login: 'caixa', perfil: 'Caixa' },
  { login: 'gerente', perfil: 'Gerente' },
];

export default function Login() {
  const { usuario, entrar } = useAuth();
  const navegar = useNavigate();
  const local = useLocation();
  const [login, setLogin] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  if (usuario) return <Navigate to="/" replace />;

  async function enviar(e) {
    e.preventDefault();
    setErro('');
    setEnviando(true);
    try {
      const logado = await entrar(login, senha);
      navegar(local.state?.de || PERFIS[logado.perfil].inicio, { replace: true });
    } catch (falha) {
      setErro(falha.message);
      setEnviando(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-orange-50 via-stone-100 to-stone-200 p-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center gap-3 text-center">
          <span className="rounded-2xl bg-orange-600 p-3 text-white shadow-lg shadow-orange-600/30">
            <UtensilsCrossed size={32} />
          </span>
          <div>
            <h1 className="text-2xl font-bold text-stone-900">Pedido Feito</h1>
            <p className="text-sm text-stone-500">Sistema de pedidos</p>
          </div>
        </div>

        <form onSubmit={enviar} className="flex flex-col gap-4 rounded-2xl bg-white p-6 shadow-xl shadow-stone-900/5">
          <Campo
            rotulo="Usuário"
            name="login"
            autoComplete="username"
            autoCapitalize="none"
            value={login}
            onChange={(e) => setLogin(e.target.value)}
            required
            autoFocus
          />
          <Campo
            rotulo="Senha"
            name="senha"
            type="password"
            autoComplete="current-password"
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            required
          />
          {erro && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{erro}</p>}
          <Botao type="submit" tamanho="lg" carregando={enviando} icone={LogIn}>
            Entrar
          </Botao>
        </form>

        <div className="mt-5 rounded-xl bg-white/60 p-4 text-sm">
          <p className="mb-2 font-medium text-stone-600">Usuários de demonstração (senha 123456)</p>
          <div className="grid grid-cols-2 gap-2">
            {USUARIOS_DEMO.map((u) => (
              <button
                key={u.login}
                type="button"
                onClick={() => {
                  setLogin(u.login);
                  setSenha('123456');
                }}
                className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-left hover:border-orange-300"
              >
                <span className="block font-medium text-stone-800">{u.login}</span>
                <span className="text-xs text-stone-500">{u.perfil}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
