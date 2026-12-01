// Nomes e cores de cada situação, usados nas etiquetas das telas

export const STATUS_PEDIDO = {
  recebido: { rotulo: 'Recebido', cor: 'azul' },
  em_preparo: { rotulo: 'Em preparo', cor: 'amarelo' },
  pronto: { rotulo: 'Pronto', cor: 'verde' },
  entregue: { rotulo: 'Entregue', cor: 'cinza' },
  cancelado: { rotulo: 'Cancelado', cor: 'vermelho' },
};

export const STATUS_CONTA = {
  aberta: { rotulo: 'Aberta', cor: 'verde' },
  aguardando_pagamento: { rotulo: 'Aguardando pagamento', cor: 'roxo' },
  paga: { rotulo: 'Paga', cor: 'cinza' },
  cancelada: { rotulo: 'Cancelada', cor: 'vermelho' },
};

export const STATUS_MESA = {
  livre: {
    rotulo: 'Livre',
    cartao: 'bg-white border-stone-200 hover:border-emerald-400',
    ponto: 'bg-emerald-500',
  },
  ocupada: {
    rotulo: 'Ocupada',
    cartao: 'bg-amber-50 border-amber-300 hover:border-amber-500',
    ponto: 'bg-amber-500',
  },
  aguardando_pagamento: {
    rotulo: 'Pediu a conta',
    cartao: 'bg-violet-50 border-violet-300 hover:border-violet-500',
    ponto: 'bg-violet-500',
  },
};

export const FORMAS_PAGAMENTO = {
  dinheiro: 'Dinheiro',
  credito: 'Cartão de crédito',
  debito: 'Cartão de débito',
  pix: 'Pix',
};
