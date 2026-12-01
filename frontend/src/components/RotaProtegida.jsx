import { Navigate, useLocation } from 'react-router';
import { useAuth } from '../contexts/AuthContext.jsx';
import { PERFIS } from '../utils/perfis.js';
import { Carregando } from './ui.jsx';

// Só mostra o conteúdo se houver usuário logado e, quando informado,
// se o perfil dele for um dos permitidos (o gerente acessa tudo).
export function RotaProtegida({ perfis, children }) {
  const { usuario, carregando } = useAuth();
  const local = useLocation();

  if (carregando) return <Carregando />;
  if (!usuario) return <Navigate to="/login" replace state={{ de: local.pathname }} />;

  const permitido = !perfis || usuario.perfil === 'gerente' || perfis.includes(usuario.perfil);
  if (!permitido) return <Navigate to={PERFIS[usuario.perfil].inicio} replace />;

  return children;
}

// Envia cada perfil para a sua tela inicial
export function RedirecionarInicio() {
  const { usuario } = useAuth();
  return <Navigate to={PERFIS[usuario.perfil].inicio} replace />;
}
