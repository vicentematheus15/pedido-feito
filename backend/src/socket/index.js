// Comunicação em tempo real (Socket.IO).
// Faz o papel que o MQTT tinha no enunciado original: quando algo muda
// (novo pedido, pedido pronto, conta fechada...), o servidor avisa as telas
// abertas, que se atualizam sozinhas.
import { Server } from 'socket.io';
import { usuarioDoToken } from '../middlewares/autenticacao.js';

let io = null;

export function iniciarSocket(servidorHttp) {
  io = new Server(servidorHttp);

  // Só aceita conexões com token de login válido
  io.use(async (socket, next) => {
    try {
      socket.data.usuario = await usuarioDoToken(socket.handshake.auth?.token);
      next();
    } catch (erro) {
      next(new Error(erro.message));
    }
  });

  // Cada conexão entra em "salas": uma do perfil e uma do próprio usuário.
  // Assim é possível mandar um aviso só para a cozinha ou só para um garçom.
  io.on('connection', (socket) => {
    const { id, perfil } = socket.data.usuario;
    socket.join(`perfil:${perfil}`);
    socket.join(`usuario:${id}`);
  });

  return io;
}

// Eventos de atualização enviados a todas as telas conectadas:
//   pedido:criado     -> um pedido novo foi lançado (a cozinha toca o alerta)
//   pedido:atualizado -> um pedido mudou de etapa ou foi cancelado
//   conta:atualizada  -> uma conta foi aberta, pedida, reaberta ou paga
export function emitirAtualizacao(evento, dados) {
  io?.emit(evento, dados);
}

// Aviso para um perfil inteiro (ex.: todos do caixa)
export function notificarPerfil(perfil, mensagem, extra = {}) {
  io?.to(`perfil:${perfil}`).emit('notificacao', { mensagem, ...extra });
}

// Aviso para um usuário específico (ex.: o garçom que lançou o pedido)
export function notificarUsuario(usuarioId, mensagem, extra = {}) {
  io?.to(`usuario:${usuarioId}`).emit('notificacao', { mensagem, ...extra });
}
