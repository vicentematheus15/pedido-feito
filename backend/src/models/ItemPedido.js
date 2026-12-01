import { DataTypes } from 'sequelize';
import { sequelize } from '../database/conexao.js';

// O nome e o preço do produto são copiados para o item no momento do pedido.
// Assim, se a gerência alterar o cardápio depois, os pedidos antigos não mudam.
export const ItemPedido = sequelize.define(
  'ItemPedido',
  {
    nomeProduto: { type: DataTypes.STRING(80), allowNull: false },
    precoUnitario: { type: DataTypes.INTEGER, allowNull: false }, // centavos
    quantidade: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: { min: 1, max: 99 },
    },
    observacao: { type: DataTypes.STRING(200), allowNull: true },
    subtotal: { type: DataTypes.INTEGER, allowNull: false }, // centavos
  },
  { tableName: 'itens_pedido' },
);
