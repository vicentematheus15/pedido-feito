// Funções de formatação usadas nas telas

const formatoMoeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

// Os valores chegam da API em centavos: 2490 -> "R$ 24,90"
export const moeda = (centavos) => formatoMoeda.format((centavos ?? 0) / 100);

// Converte o texto digitado ("24,90", "24.90", "R$ 1.234,50") para centavos
export function centavosDeTexto(texto) {
  let limpo = String(texto ?? '').trim().replace(/[R$\s]/g, '');
  if (limpo.includes(',')) limpo = limpo.replace(/\./g, '').replace(',', '.');
  const numero = Number(limpo);
  return limpo !== '' && Number.isFinite(numero) ? Math.round(numero * 100) : NaN;
}

// 2490 -> "24,90" (para preencher campos de formulário)
export const textoDeCentavos = (centavos) => (centavos / 100).toFixed(2).replace('.', ',');

export const hora = (data) =>
  new Date(data).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

export const dataHora = (data) =>
  new Date(data).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });

export function minutosDesde(data, agora = Date.now()) {
  return Math.max(0, Math.floor((agora - new Date(data).getTime()) / 60000));
}

// "agora", "12 min", "1h05"
export function tempoDecorrido(data, agora) {
  const minutos = minutosDesde(data, agora);
  if (minutos < 1) return 'agora';
  if (minutos < 60) return `${minutos} min`;
  return `${Math.floor(minutos / 60)}h${String(minutos % 60).padStart(2, '0')}`;
}

export const primeiroNome = (nome = '') => nome.split(' ')[0];
