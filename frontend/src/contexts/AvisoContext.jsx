import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { CircleAlert, CircleCheck, Info, X } from 'lucide-react';

const AvisoContext = createContext(null);

const ESTILOS = {
  sucesso: { classe: 'border-emerald-200 bg-emerald-50 text-emerald-800', icone: CircleCheck },
  erro: { classe: 'border-red-200 bg-red-50 text-red-800', icone: CircleAlert },
  info: { classe: 'border-sky-200 bg-sky-50 text-sky-800', icone: Info },
};

// Avisos rápidos ("toasts") que aparecem no canto da tela
export function AvisoProvider({ children }) {
  const [avisos, setAvisos] = useState([]);
  const proximoId = useRef(1);

  const remover = useCallback((id) => setAvisos((lista) => lista.filter((a) => a.id !== id)), []);

  const mostrar = useCallback(
    (mensagem, tipo, duracao) => {
      const id = proximoId.current++;
      setAvisos((lista) => [...lista.slice(-3), { id, mensagem, tipo }]);
      setTimeout(() => remover(id), duracao);
    },
    [remover],
  );

  const valor = useMemo(
    () => ({
      sucesso: (mensagem) => mostrar(mensagem, 'sucesso', 4000),
      erro: (mensagem) => mostrar(mensagem, 'erro', 6000),
      info: (mensagem) => mostrar(mensagem, 'info', 7000),
    }),
    [mostrar],
  );

  return (
    <AvisoContext.Provider value={valor}>
      {children}
      {/* No celular os avisos ficam no topo para não cobrir os botões da parte de baixo */}
      <div className="pointer-events-none fixed inset-x-4 top-16 z-[60] flex flex-col items-center gap-2 sm:inset-x-auto sm:top-auto sm:right-4 sm:bottom-4 sm:items-end">
        {avisos.map((aviso) => {
          const { classe, icone: Icone } = ESTILOS[aviso.tipo];
          return (
            <div
              key={aviso.id}
              role="status"
              className={`pointer-events-auto flex w-full max-w-sm items-start gap-2 rounded-xl border px-4 py-3 text-sm shadow-lg ${classe}`}
            >
              <Icone size={18} className="mt-0.5 shrink-0" />
              <p className="flex-1 font-medium">{aviso.mensagem}</p>
              <button onClick={() => remover(aviso.id)} className="opacity-60 hover:opacity-100" aria-label="Fechar aviso">
                <X size={16} />
              </button>
            </div>
          );
        })}
      </div>
    </AvisoContext.Provider>
  );
}

export function useAviso() {
  return useContext(AvisoContext);
}
