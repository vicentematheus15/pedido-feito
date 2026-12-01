import { DataTypes } from 'sequelize';
import { sequelize } from '../database/conexao.js';

// aberta -> aguardando_pagamento -> paga
// (cancelada: mesa liberada sem nenhum pedido válido)
export const STATUS_CONTA = ['aberta', 'aguardando_pagamento', 'paga', 'cancelada'];
export const FORMAS_PAGAMENTO = ['dinheiro', 'credito', 'debito', 'pix'];

// A conta reúne todos os pedidos de uma mesa durante o atendimento.
// A cobrança é feita por conta (por mesa), e não por pedido.
export const Conta = sequelize.define(
  'Conta',
  {
    nomeCliente: {
      type: DataTypes.STRING(80),
      allowNull: false,
      validate: { notEmpty: { msg: 'Informe o nome do cliente' } },
    },
    status: {
      type: DataTypes.ENUM(...STATUS_CONTA),
      allowNull: false,
      defaultValue: 'aberta',
    },
    // Valores em centavos
    subtotal: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    taxaServico: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    total: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    formaPagamento: { type: DataTypes.ENUM(...FORMAS_PAGAMENTO), allowNull: true },
    valorRecebido: { type: DataTypes.INTEGER, allowNull: true },
    troco: { type: DataTypes.INTEGER, allowNull: true },
    // Quando o garçom pediu a conta e quando ela foi encerrada
    solicitadaEm: { type: DataTypes.DATE, allowNull: true },
    fechadaEm: { type: DataTypes.DATE, allowNull: true },
  },
  { tableName: 'contas' },
);
