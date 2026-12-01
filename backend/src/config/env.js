import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Pasta "backend" (dois níveis acima deste arquivo)
const raizBackend = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

// Carrega o backend/.env usando o recurso nativo do Node (sem bibliotecas extras)
try {
  process.loadEnvFile(path.join(raizBackend, '.env'));
} catch {
  console.warn('[config] Arquivo backend/.env não encontrado. Usando valores padrão (veja backend/.env.example).');
}

if (!process.env.JWT_SECRET) {
  console.warn('[config] JWT_SECRET não definido. Usando uma chave de desenvolvimento (não use assim em produção).');
}

export const config = {
  porta: Number(process.env.PORT) || 3001,
  jwtSegredo: process.env.JWT_SECRET || 'chave-de-desenvolvimento-pedido-feito',
  jwtExpiracao: process.env.JWT_EXPIRES_IN || '12h',
  arquivoBanco: path.resolve(raizBackend, process.env.DB_STORAGE || 'database.sqlite'),
  raizBackend,
};
