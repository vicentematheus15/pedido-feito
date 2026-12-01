import { DataTypes } from 'sequelize';
import { sequelize } from '../database/conexao.js';

// recebido -> em_preparo -> pronto -> entregue   (ou cancelado)
export const STATUS_PEDIDO = ['recebido', 'em_preparo', 'pronto', 'entregue', 'cancelado'];

export const Pedido = sequelize.define(
  'Pedido',
  {
    status: {
      type: DataTypes.ENUM(...STATUS_PEDIDO),
      allowNull: false,
      defaultValue: 'recebido',
    },
    // Soma dos itens, em centavos
    total: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    motivoCancelamento: { type: DataTypes.STRING(200), allowNull: true },
    // Horário de cada etapa (o horário de criação fica em "criadoEm")
    iniciadoEm: { type: DataTypes.DATE, allowNull: true },
    prontoEm: { type: DataTypes.DATE, allowNull: true },
    entregueEm: { type: DataTypes.DATE, allowNull: true },
    canceladoEm: { type: DataTypes.DATE, allowNull: true },
  },
  { tableName: 'pedidos' },
);
