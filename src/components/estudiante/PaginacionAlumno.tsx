"use client";

import IconoAccion from "@/components/IconoAccion";

export default function PaginacionAlumno({
  pagina,
  totalPaginas,
  onCambiar,
  etiqueta = "Paginación",
}: {
  /** Página actual (empezando en 0). */
  pagina: number;
  totalPaginas: number;
  onCambiar: (nuevaPagina: number) => void;
  etiqueta?: string;
}) {
  if (totalPaginas <= 1) return null;

  const esPrimera = pagina <= 0;
  const esUltima = pagina >= totalPaginas - 1;

  return (
    <nav
      aria-label={etiqueta}
      className="flex shrink-0 items-center justify-between gap-2 pt-1"
    >
      <button
        aria-label="Página anterior"
        className="boton-alumno inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border-2 border-alumno-borde-campo bg-alumno-superficie px-3 text-base font-bold text-alumno-texto transition hover:border-alumno-primario focus:outline-none focus:ring-4 focus:ring-alumno-primario/20 disabled:cursor-not-allowed disabled:opacity-40 sm:min-h-14 sm:px-5 sm:text-lg"
        disabled={esPrimera}
        onClick={() => onCambiar(pagina - 1)}
        type="button"
      >
        <IconoAccion nombre="volver" />
        <span className="hidden sm:inline">Anterior</span>
      </button>

      <p
        aria-atomic="true"
        aria-live="polite"
        className="text-center text-base font-bold tabular-nums text-alumno-texto sm:text-lg"
      >
        Página {pagina + 1} de {totalPaginas}
      </p>

      <button
        aria-label="Página siguiente"
        className="boton-alumno inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border-2 border-alumno-borde-campo bg-alumno-superficie px-3 text-base font-bold text-alumno-texto transition hover:border-alumno-primario focus:outline-none focus:ring-4 focus:ring-alumno-primario/20 disabled:cursor-not-allowed disabled:opacity-40 sm:min-h-14 sm:px-5 sm:text-lg"
        disabled={esUltima}
        onClick={() => onCambiar(pagina + 1)}
        type="button"
      >
        <span className="hidden sm:inline">Siguiente</span>
        <IconoAccion nombre="continuar" />
      </button>
    </nav>
  );
}
