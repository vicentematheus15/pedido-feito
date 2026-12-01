// Períodos prontos usados nos filtros dos relatórios

export const PERIODOS = [
  { id: 'hoje', rotulo: 'Hoje', dias: 0 },
  { id: '7d', rotulo: '7 dias', dias: 6 },
  { id: '30d', rotulo: '30 dias', dias: 29 },
];

// Do início do dia (há N dias) até agora
export function periodoDosUltimosDias(dias) {
  const inicio = new Date();
  inicio.setDate(inicio.getDate() - dias);
  inicio.setHours(0, 0, 0, 0);
  return { inicio, fim: new Date() };
}

// Date -> "2026-12-01T18:30" (formato do campo datetime-local)
export function paraCampoData(data) {
  const doisDigitos = (n) => String(n).padStart(2, '0');
  return `${data.getFullYear()}-${doisDigitos(data.getMonth() + 1)}-${doisDigitos(data.getDate())}T${doisDigitos(data.getHours())}:${doisDigitos(data.getMinutes())}`;
}

// Monta "?inicio=...&fim=..." com as datas em ISO
export function consultaPeriodo({ inicio, fim }) {
  return `inicio=${encodeURIComponent(inicio.toISOString())}&fim=${encodeURIComponent(fim.toISOString())}`;
}
