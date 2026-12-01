import { Link } from 'react-router';
import { MapPinOff } from 'lucide-react';
import { EstadoVazio } from '../components/ui.jsx';

export default function NaoEncontrada() {
  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <EstadoVazio icone={MapPinOff} titulo="Página não encontrada" descricao="O endereço acessado não existe.">
        <Link to="/" className="mt-2 font-medium text-orange-700 hover:underline">
          Voltar ao início
        </Link>
      </EstadoVazio>
    </main>
  );
}
