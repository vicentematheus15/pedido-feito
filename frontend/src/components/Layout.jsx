import { Suspense } from 'react';
import { Link, NavLink, Outlet } from 'react-router';
import { Carregando } from './ui.jsx';
import { LogOut, UtensilsCrossed } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { PERFIS, menuDoPerfil } from '../utils/perfis.js';
import { IndicadorAoVivo, NotificacoesAoVivo } from './NotificacoesAoVivo.jsx';

function ItensMenu({ itens }) {
  return itens.map((item, i) =>
    item.separador ? (
      <span key={`sep-${i}`} className="mx-1 h-5 w-px shrink-0 self-center bg-stone-200" />
    ) : (
      <NavLink
        key={item.para}
        to={item.para}
        end={item.exato}
        className={({ isActive }) =>
          `flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
            isActive ? 'bg-orange-50 text-orange-700' : 'text-stone-600 hover:bg-stone-100'
          }`
        }
      >
        <item.icone size={16} />
        {item.rotulo}
      </NavLink>
    ),
  );
}

// Estrutura comum das telas internas: cabeçalho com menu e área de conteúdo
export function Layout() {
  const { usuario, sair } = useAuth();
  const itens = menuDoPerfil(usuario.perfil);
  const mostrarMenu = itens.length > 1;

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 border-b border-stone-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-14 w-full max-w-[1600px] items-center gap-4 px-4">
          <Link to="/" className="flex items-center gap-2 font-bold text-stone-900">
            <span className="rounded-lg bg-orange-600 p-1.5 text-white">
              <UtensilsCrossed size={16} />
            </span>
            <span className="hidden sm:inline">Pedido Feito</span>
          </Link>

          {mostrarMenu && (
            <nav className="hidden items-center gap-1 lg:flex">
              <ItensMenu itens={itens} />
            </nav>
          )}

          <div className="ml-auto flex items-center gap-3">
            <IndicadorAoVivo />
            <div className="text-right leading-tight">
              <p className="text-sm font-medium text-stone-800">{usuario.nome}</p>
              <p className="text-xs text-stone-500">{PERFIS[usuario.perfil].nome}</p>
            </div>
            <button
              onClick={sair}
              className="rounded-lg p-2 text-stone-500 hover:bg-stone-100 hover:text-stone-800"
              title="Sair"
              aria-label="Sair"
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>

        {mostrarMenu && (
          <nav className="flex items-center gap-1 overflow-x-auto px-4 pb-2 lg:hidden">
            <ItensMenu itens={itens} />
          </nav>
        )}
      </header>

      <main className="mx-auto w-full max-w-[1600px] flex-1 p-4 md:p-6">
        {/* Suspense mostra "Carregando..." enquanto uma tela carregada sob demanda é baixada */}
        <Suspense fallback={<Carregando />}>
          <Outlet />
        </Suspense>
      </main>

      <NotificacoesAoVivo />
    </div>
  );
}
