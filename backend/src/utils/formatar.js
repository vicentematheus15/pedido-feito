// Formata centavos como dinheiro: 2490 -> "R$ 24,90"
export const moeda = (centavos) =>
  (centavos / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
