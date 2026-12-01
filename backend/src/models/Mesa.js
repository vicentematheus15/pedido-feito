import { DataTypes } from 'sequelize';
import { sequelize } from '../database/conexao.js';

// A situação da mesa (livre, ocupada, aguardando pagamento) não é guardada:
// ela é calculada a partir da conta aberta na mesa.
export const Mesa = sequelize.define(
  'Mesa',
  {
    numero: {
      type: DataTypes.INTEGER,
      allowNull: false,
      unique: { msg: 'Já existe uma mesa com este número' },
      validate: { min: { args: [1], msg: 'O número da mesa deve ser maior que zero' } },
    },
    ativa: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
  },
  { tableName: 'mesas' },
);
