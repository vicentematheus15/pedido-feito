import {
  Armchair,
  BookOpen,
  ChefHat,
  ClipboardList,
  LayoutDashboard,
  LayoutGrid,
  Users,
  Wallet,
} from 'lucide-react';

export const PERFIS = {
  garcom: { nome: 'Garçom', inicio: '/garcom' },
  cozinha: { nome: 'Cozinha', inicio: '/cozinha' },
  caixa: { nome: 'Caixa', inicio: '/caixa' },
  gerente: { nome: 'Gerente', inicio: '/gerencia' },
};

const OPERACAO = {
  garcom: { para: '/garcom', rotulo: 'Mesas', icone: LayoutGrid },
  cozinha: { para: '/cozinha', rotulo: 'Cozinha', icone: ChefHat },
  caixa: { para: '/caixa', rotulo: 'Caixa', icone: Wallet },
};

// Itens do menu de cada perfil. O gerente vê a gerência e também as telas de operação.
export function menuDoPerfil(perfil) {
  if (perfil !== 'gerente') return [OPERACAO[perfil]];
  return [
    { para: '/gerencia', rotulo: 'Painel', icone: LayoutDashboard, exato: true },
    { para: '/gerencia/pedidos', rotulo: 'Pedidos', icone: ClipboardList },
    { para: '/gerencia/cardapio', rotulo: 'Cardápio', icone: BookOpen },
    { para: '/gerencia/mesas', rotulo: 'Mesas', icone: Armchair },
    { para: '/gerencia/usuarios', rotulo: 'Usuários', icone: Users },
    { separador: true },
    { ...OPERACAO.garcom, rotulo: 'Garçom' },
    OPERACAO.cozinha,
    OPERACAO.caixa,
  ];
}
