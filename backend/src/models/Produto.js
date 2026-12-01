import { DataTypes } from 'sequelize';
import { sequelize } from '../database/conexao.js';

export const Produto = sequelize.define(
  'Produto',
  {
    nome: {
      type: DataTypes.STRING(80),
      allowNull: false,
      validate: { notEmpty: { msg: 'Informe o nome do produto' } },
    },
    descricao: {
      type: DataTypes.STRING(200),
      allowNull: true,
    },
    // Valores em dinheiro são guardados em CENTAVOS (inteiro) para evitar
    // erros de arredondamento. Ex.: R$ 24,90 = 2490
    preco: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: { min: { args: [0], msg: 'O preço não pode ser negativo' } },
    },
    disponivel: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
  },
  { tableName: 'produtos' },
);
