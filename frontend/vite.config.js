import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // "host: true" permite abrir o sistema pelo celular/tablet na mesma rede
    // (ex.: http://192.168.0.10:5173), como o garçom faria no restaurante.
    host: true,
    port: 5173,
    // Durante o desenvolvimento, as chamadas para /api e o tempo real
    // (/socket.io) são repassados para o backend na porta 3001.
    proxy: {
      '/api': 'http://localhost:3001',
      '/socket.io': { target: 'http://localhost:3001', ws: true },
    },
  },
});
