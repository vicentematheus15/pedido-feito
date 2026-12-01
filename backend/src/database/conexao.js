import { Sequelize } from 'sequelize';
import { config } from '../config/env.js';

// Conexão única com o banco SQLite (o banco é um arquivo dentro da pasta backend)
export const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: config.arquivoBanco,
  logging: false,
  define: {
    // Usa o nome de tabela informado em cada model, sem pluralizar em inglês
    freezeTableName: true,
    // Nomes das colunas de data automáticas em português
    createdAt: 'criadoEm',
    updatedAt: 'atualizadoEm',
  },
});
