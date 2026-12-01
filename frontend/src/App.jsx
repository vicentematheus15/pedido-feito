import { Route, Routes } from 'react-router';
import { AuthProvider } from './contexts/AuthContext.jsx';
import { AvisoProvider } from './contexts/AvisoContext.jsx';
import { RedirecionarInicio, RotaProtegida } from './components/RotaProtegida.jsx';
import { Layout } from './components/Layout.jsx';
import Login from './pages/Login.jsx';
import NaoEncontrada from './pages/NaoEncontrada.jsx';
import EmBreve from './pages/EmBreve.jsx';
import Mesas from './pages/garcom/Mesas.jsx';
import ContaMesa from './pages/garcom/ContaMesa.jsx';
import NovoPedido from './pages/garcom/NovoPedido.jsx';
import PainelCozinha from './pages/cozinha/PainelCozinha.jsx';
import ContasCaixa from './pages/caixa/ContasCaixa.jsx';
import FechamentoConta from './pages/caixa/FechamentoConta.jsx';
import Cardapio from './pages/gerencia/Cardapio.jsx';
import GerenciaMesas from './pages/gerencia/GerenciaMesas.jsx';
import Usuarios from './pages/gerencia/Usuarios.jsx';

// Atalho para proteger uma tela por perfil
const Protegida = ({ perfis, children }) => <RotaProtegida perfis={perfis}>{children}</RotaProtegida>;

// Mapa de telas do sistema e quais perfis podem acessar cada uma
export default function App() {
  return (
    <AvisoProvider>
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
            <Route path="garcom" element={<Protegida perfis={['garcom']}><Mesas /></Protegida>} />
            <Route path="garcom/conta/:id" element={<Protegida perfis={['garcom']}><ContaMesa /></Protegida>} />
            <Route path="garcom/conta/:id/novo-pedido" element={<Protegida perfis={['garcom']}><NovoPedido /></Protegida>} />

            {/* Cozinha */}
            <Route path="cozinha" element={<Protegida perfis={['cozinha']}><PainelCozinha /></Protegida>} />

            {/* Caixa */}
            <Route path="caixa" element={<Protegida perfis={['caixa']}><ContasCaixa /></Protegida>} />
            <Route path="caixa/conta/:id" element={<Protegida perfis={['caixa']}><FechamentoConta /></Protegida>} />

            {/* Gerência */}
            <Route path="gerencia" element={<Protegida perfis={['gerente']}><EmBreve titulo="Painel" /></Protegida>} />
            <Route path="gerencia/pedidos" element={<Protegida perfis={['gerente']}><EmBreve titulo="Pedidos" /></Protegida>} />
            <Route path="gerencia/cardapio" element={<Protegida perfis={['gerente']}><Cardapio /></Protegida>} />
            <Route path="gerencia/mesas" element={<Protegida perfis={['gerente']}><GerenciaMesas /></Protegida>} />
            <Route path="gerencia/usuarios" element={<Protegida perfis={['gerente']}><Usuarios /></Protegida>} />
          </Route>

          <Route path="*" element={<NaoEncontrada />} />
        </Routes>
      </AuthProvider>
    </AvisoProvider>
  );
}
