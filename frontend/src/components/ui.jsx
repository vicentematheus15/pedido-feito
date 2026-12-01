// Componentes visuais reutilizados em todas as telas
import { useEffect } from 'react';
import { LoaderCircle, X } from 'lucide-react';

const juntar = (...classes) => classes.filter(Boolean).join(' ');

const VARIANTES_BOTAO = {
  primario: 'bg-orange-600 text-white hover:bg-orange-700 shadow-sm',
  secundario: 'bg-white text-stone-700 border border-stone-300 hover:bg-stone-50 shadow-sm',
  sucesso: 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm',
  perigo: 'bg-red-600 text-white hover:bg-red-700 shadow-sm',
  aviso: 'bg-amber-500 text-white hover:bg-amber-600 shadow-sm',
  fantasma: 'text-stone-600 hover:bg-stone-200/70',
};

const TAMANHOS_BOTAO = {
  sm: 'h-8 px-3 text-sm gap-1.5',
  md: 'h-10 px-4 text-sm gap-2',
  lg: 'h-12 px-5 text-base gap-2',
};

export function Botao({
  variante = 'primario',
  tamanho = 'md',
  carregando = false,
  icone: Icone,
  className,
  children,
  disabled,
  type = 'button',
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || carregando}
      className={juntar(
        'inline-flex shrink-0 items-center justify-center rounded-lg font-medium transition-colors',
        'disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500',
        VARIANTES_BOTAO[variante],
        TAMANHOS_BOTAO[tamanho],
        className,
      )}
      {...props}
    >
      {carregando ? <LoaderCircle className="animate-spin" size={16} /> : Icone && <Icone size={16} />}
      {children}
    </button>
  );
}

export function Campo({ rotulo, dica, className, id, ...props }) {
  const idCampo = id || props.name;
  return (
    <label className={juntar('flex flex-col gap-1 text-sm', className)} htmlFor={idCampo}>
      {rotulo && <span className="font-medium text-stone-700">{rotulo}</span>}
      <input
        id={idCampo}
        className="h-10 rounded-lg border border-stone-300 bg-white px-3 text-stone-800 outline-none transition placeholder:text-stone-400 focus:border-orange-500 focus:ring-2 focus:ring-orange-200 disabled:bg-stone-100"
        {...props}
      />
      {dica && <span className="text-xs text-stone-500">{dica}</span>}
    </label>
  );
}

export function Selecao({ rotulo, className, id, children, ...props }) {
  const idCampo = id || props.name;
  return (
    <label className={juntar('flex flex-col gap-1 text-sm', className)} htmlFor={idCampo}>
      {rotulo && <span className="font-medium text-stone-700">{rotulo}</span>}
      <select
        id={idCampo}
        className="h-10 rounded-lg border border-stone-300 bg-white px-3 text-stone-800 outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-200"
        {...props}
      >
        {children}
      </select>
    </label>
  );
}

// Chave liga/desliga
export function Interruptor({ ligado, aoMudar, rotulo, desabilitado }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={ligado}
      aria-label={rotulo}
      title={rotulo}
      disabled={desabilitado}
      onClick={() => aoMudar(!ligado)}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors disabled:opacity-50 ${
        ligado ? 'bg-emerald-500' : 'bg-stone-300'
      }`}
    >
      <span className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${ligado ? 'translate-x-5.5' : 'translate-x-0.5'}`} />
    </button>
  );
}

export function Cartao({ className, children, ...props }) {
  return (
    <div className={juntar('rounded-xl border border-stone-200 bg-white shadow-sm', className)} {...props}>
      {children}
    </div>
  );
}

const CORES_ETIQUETA = {
  cinza: 'bg-stone-100 text-stone-700 ring-stone-200',
  azul: 'bg-sky-50 text-sky-700 ring-sky-200',
  amarelo: 'bg-amber-50 text-amber-700 ring-amber-200',
  verde: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  vermelho: 'bg-red-50 text-red-700 ring-red-200',
  roxo: 'bg-violet-50 text-violet-700 ring-violet-200',
  laranja: 'bg-orange-50 text-orange-700 ring-orange-200',
};

export function Etiqueta({ cor = 'cinza', className, children }) {
  return (
    <span
      className={juntar(
        'inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset',
        CORES_ETIQUETA[cor],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function Carregando({ texto = 'Carregando...' }) {
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-stone-500">
      <LoaderCircle className="animate-spin" size={20} />
      <span>{texto}</span>
    </div>
  );
}

export function EstadoVazio({ icone: Icone, titulo, descricao, children }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-stone-300 px-6 py-12 text-center">
      {Icone && <Icone className="text-stone-400" size={36} />}
      <p className="font-medium text-stone-700">{titulo}</p>
      {descricao && <p className="max-w-sm text-sm text-stone-500">{descricao}</p>}
      {children}
    </div>
  );
}

export function TituloPagina({ titulo, subtitulo, children }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold text-stone-900">{titulo}</h1>
        {subtitulo && <p className="text-sm text-stone-500">{subtitulo}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

// Janela de confirmação simples ("Tem certeza?")
export function ModalConfirmacao({ aberto, titulo, children, textoConfirmar = 'Confirmar', variante = 'primario', icone, carregando, aoConfirmar, aoFechar }) {
  return (
    <Modal
      aberto={aberto}
      titulo={titulo}
      aoFechar={aoFechar}
      rodape={
        <>
          <Botao variante="secundario" onClick={aoFechar}>
            Voltar
          </Botao>
          <Botao variante={variante} icone={icone} carregando={carregando} onClick={aoConfirmar}>
            {textoConfirmar}
          </Botao>
        </>
      }
    >
      <div className="text-stone-700">{children}</div>
    </Modal>
  );
}

export function Modal({ aberto, titulo, aoFechar, children, rodape, largura = 'max-w-md' }) {
  // Fecha com a tecla Esc
  useEffect(() => {
    if (!aberto) return;
    const aoTeclar = (e) => e.key === 'Escape' && aoFechar?.();
    window.addEventListener('keydown', aoTeclar);
    return () => window.removeEventListener('keydown', aoTeclar);
  }, [aberto, aoFechar]);

  if (!aberto) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-stone-900/50 p-0 sm:items-center sm:p-4" onMouseDown={aoFechar}>
      <div
        role="dialog"
        aria-modal="true"
        className={juntar('flex max-h-[92vh] w-full flex-col rounded-t-2xl bg-white shadow-xl sm:rounded-2xl', largura)}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4">
          <h2 className="text-lg font-semibold text-stone-900">{titulo}</h2>
          <button onClick={aoFechar} className="rounded-lg p-1 text-stone-500 hover:bg-stone-100" aria-label="Fechar">
            <X size={20} />
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
        {rodape && <div className="flex justify-end gap-2 border-t border-stone-200 px-5 py-3">{rodape}</div>}
      </div>
    </div>
  );
}
