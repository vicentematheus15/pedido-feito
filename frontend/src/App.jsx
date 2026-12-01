import { Route, Routes } from 'react-router';
import { AuthProvider } from './contexts/AuthContext.jsx';
import { RedirecionarInicio, RotaProtegida } from './components/RotaProtegida.jsx';
import { Layout } from './components/Layout.jsx';
import Login from './pages/Login.jsx';
import NaoEncontrada from './pages/NaoEncontrada.jsx';
import EmBreve from './pages/EmBreve.jsx';

// Mapa de telas do sistema e quais perfis podem acessar cada uma
export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<Login />} />

        <Route
          element={
            <RotaProtegida>
              <Layout />
            </RotaProtegida>
          }
        >
          <Route index element={<RedirecionarInicio />} />

          {/* Garçom */}
          <Route path="garcom" element={<RotaProtegida perfis={['garcom']}><EmBreve titulo="Mesas" /></RotaProtegida>} />

          {/* Cozinha */}
          <Route path="cozinha" element={<RotaProtegida perfis={['cozinha']}><EmBreve titulo="Cozinha" /></RotaProtegida>} />

          {/* Caixa */}
          <Route path="caixa" element={<RotaProtegida perfis={['caixa']}><EmBreve titulo="Caixa" /></RotaProtegida>} />

          {/* Gerência */}
          <Route path="gerencia" element={<RotaProtegida perfis={['gerente']}><EmBreve titulo="Painel" /></RotaProtegida>} />
          <Route path="gerencia/pedidos" element={<RotaProtegida perfis={['gerente']}><EmBreve titulo="Pedidos" /></RotaProtegida>} />
          <Route path="gerencia/cardapio" element={<RotaProtegida perfis={['gerente']}><EmBreve titulo="Cardápio" /></RotaProtegida>} />
          <Route path="gerencia/mesas" element={<RotaProtegida perfis={['gerente']}><EmBreve titulo="Mesas" /></RotaProtegida>} />
          <Route path="gerencia/usuarios" element={<RotaProtegida perfis={['gerente']}><EmBreve titulo="Usuários" /></RotaProtegida>} />
        </Route>

        <Route path="*" element={<NaoEncontrada />} />
      </Routes>
    </AuthProvider>
  );
}
