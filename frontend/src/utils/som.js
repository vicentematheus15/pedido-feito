// Alertas sonoros gerados pelo próprio navegador (Web Audio API),
// sem precisar de arquivos de áudio.
let contextoAudio = null;

const MELODIAS = {
  novoPedido: [660, 880, 660],
  pronto: [880, 1175],
  aviso: [740, 740],
};

export function tocarAlerta(tipo = 'aviso') {
  try {
    const Contexto = window.AudioContext || window.webkitAudioContext;
    if (!Contexto) return;
    contextoAudio ??= new Contexto();
    if (contextoAudio.state === 'suspended') contextoAudio.resume();

    MELODIAS[tipo].forEach((frequencia, i) => {
      const oscilador = contextoAudio.createOscillator();
      const volume = contextoAudio.createGain();
      const inicio = contextoAudio.currentTime + i * 0.18;
      oscilador.type = 'sine';
      oscilador.frequency.value = frequencia;
      volume.gain.setValueAtTime(0.0001, inicio);
      volume.gain.exponentialRampToValueAtTime(0.3, inicio + 0.02);
      volume.gain.exponentialRampToValueAtTime(0.0001, inicio + 0.16);
      oscilador.connect(volume).connect(contextoAudio.destination);
      oscilador.start(inicio);
      oscilador.stop(inicio + 0.17);
    });
  } catch {
    // Navegador sem suporte a áudio: apenas ignora
  }
}

// Os navegadores só liberam o som depois de um clique do usuário.
// Chamar esta função dentro de um clique "destrava" o áudio.
export function liberarAudio() {
  try {
    const Contexto = window.AudioContext || window.webkitAudioContext;
    contextoAudio ??= new Contexto();
    contextoAudio.resume();
  } catch {
    // ignora
  }
}
