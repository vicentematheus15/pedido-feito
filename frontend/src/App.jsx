import { useEffect, useState } from 'react';
import { UtensilsCrossed } from 'lucide-react';

// Tela provisória: confirma que o frontend se comunica com a API.
export default function App() {
  const [situacao, setSituacao] = useState('verificando...');

  useEffect(() => {
    fetch('/api/saude')
      .then((resposta) => resposta.json())
      .then(() => setSituacao('API conectada'))
      .catch(() => setSituacao('API fora do ar'));
  }, []);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
      <div className="rounded-2xl bg-orange-600 p-4 text-white">
        <UtensilsCrossed size={40} />
      </div>
      <h1 className="text-3xl font-bold">SA Foods</h1>
      <p className="text-stone-500">Sistema de pedidos em construção</p>
      <span className="rounded-full bg-white px-4 py-1 text-sm shadow">{situacao}</span>
    </main>
  );
}
