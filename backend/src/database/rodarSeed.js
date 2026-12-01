// Recria o banco do zero com os dados de exemplo.
// Uso: npm run seed            (com histórico de vendas)
//      npm run seed -- --vazio (só cadastros: usuários, mesas e cardápio)
import { sequelize } from './conexao.js';
import { popularBanco, SENHA_PADRAO } from './seed.js';

const comHistorico = !process.argv.includes('--vazio');

try {
  await popularBanco({ comHistorico });
  console.log('Banco recriado com sucesso!');
  console.log(`Usuários: gerente, joao, marina, cozinha, caixa (senha: ${SENHA_PADRAO})`);
} catch (erro) {
  console.error('Erro ao popular o banco:', erro);
  process.exitCode = 1;
} finally {
  await sequelize.close();
}
