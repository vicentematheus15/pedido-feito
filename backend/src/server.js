import http from 'node:http';
import os from 'node:os';
import { app, frontendCompilado } from './app.js';
import { config } from './config/env.js';
import { sequelize } from './database/conexao.js';
import { Usuario } from './models/index.js';
import { popularBanco } from './database/seed.js';
import { iniciarSocket } from './socket/index.js';

// Endereços IPv4 da máquina na rede local (para abrir no celular/tablet)
function enderecosNaRede() {
  return Object.values(os.networkInterfaces())
    .flat()
    .filter((rede) => rede && rede.family === 'IPv4' && !rede.internal)
    .map((rede) => rede.address);
}

async function iniciar() {
  // Cria as tabelas que ainda não existem
  await sequelize.sync();

  // Na primeira execução o banco está vazio: cria os dados de exemplo
  if ((await Usuario.count()) === 0) {
    console.log('Banco vazio: criando dados de exemplo...');
    await popularBanco();
  }

  // O mesmo servidor atende a API (Express) e o tempo real (Socket.IO)
  const servidor = http.createServer(app);
  iniciarSocket(servidor);

  servidor.listen(config.porta, () => {
    console.log(`API rodando em http://localhost:${config.porta}/api`);
    if (frontendCompilado) {
      console.log(`Sistema disponível em http://localhost:${config.porta}`);
      for (const ip of enderecosNaRede()) {
        console.log(`  na rede (celular/tablet): http://${ip}:${config.porta}`);
      }
    }
  });
}

iniciar().catch((erro) => {
  console.error('Falha ao iniciar o servidor:', erro);
  process.exit(1);
});
