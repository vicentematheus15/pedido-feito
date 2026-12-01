import { DataTypes } from 'sequelize';
import { sequelize } from '../database/conexao.js';

export const PERFIS = ['garcom', 'cozinha', 'caixa', 'gerente'];

export const Usuario = sequelize.define(
  'Usuario',
  {
    nome: {
      type: DataTypes.STRING(80),
      allowNull: false,
      validate: { notEmpty: { msg: 'Informe o nome' } },
    },
    login: {
      type: DataTypes.STRING(40),
      allowNull: false,
      unique: { msg: 'Já existe um usuário com este login' },
      validate: { notEmpty: { msg: 'Informe o login' } },
    },
    // Nunca guardamos a senha em texto puro, apenas o hash gerado pelo bcrypt
    senhaHash: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    perfil: {
      type: DataTypes.ENUM(...PERFIS),
      allowNull: false,
      validate: { isIn: { args: [PERFIS], msg: 'Perfil inválido' } },
    },
    ativo: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
  },
  { tableName: 'usuarios' },
);

// Garante que o hash da senha nunca seja enviado nas respostas da API
Usuario.prototype.toJSON = function () {
  const dados = { ...this.get() };
  delete dados.senhaHash;
  return dados;
};
