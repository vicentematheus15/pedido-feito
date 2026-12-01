import { DataTypes } from 'sequelize';
import { sequelize } from '../database/conexao.js';

export const Categoria = sequelize.define(
  'Categoria',
  {
    nome: {
      type: DataTypes.STRING(40),
      allowNull: false,
      unique: { msg: 'Já existe uma categoria com este nome' },
      validate: { notEmpty: { msg: 'Informe o nome da categoria' } },
    },
    // Ordem de exibição no cardápio
    ordem: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
  },
  { tableName: 'categorias' },
);
