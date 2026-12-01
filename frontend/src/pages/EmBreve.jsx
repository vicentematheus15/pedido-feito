import { Construction } from 'lucide-react';
import { EstadoVazio, TituloPagina } from '../components/ui.jsx';

// Tela provisória para as funções ainda não implementadas
export default function EmBreve({ titulo }) {
  return (
    <>
      <TituloPagina titulo={titulo} />
      <EstadoVazio icone={Construction} titulo="Em construção" descricao="Esta tela será implementada nas próximas etapas." />
    </>
  );
}
