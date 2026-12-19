"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { ConvexError } from "convex/values";
import { useAction } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { api } from "convex/_generated/api";
import { urlPictograma } from "@/components/estudiante/horario";
import PaginacionAlumno from "@/components/estudiante/PaginacionAlumno";
import { useGridPageSize } from "@/components/estudiante/useGridPageSize";
import IconoAccion from "./IconoAccion";

export type PictogramaArasaac = FunctionReturnType<typeof api.imagenes.buscarEnArasaac>[number];

export default function ResultadosArasaac({
  texto,
  alumno = false,
  seleccionado,
  onElegir,
}: {
  texto: string;
  alumno?: boolean;
  seleccionado?: string;
  onElegir: (pictograma: PictogramaArasaac) => void | Promise<void>;
}) {
  const buscar = useAction(api.imagenes.buscarEnArasaac);
  const [consulta, setConsulta] = useState<{ texto: string; resultados: PictogramaArasaac[]; error?: string }>();
  const [ocupado, setOcupado] = useState(false);
  const [pagina, setPagina] = useState(0);
  const gridContainerRef = useRef<HTMLDivElement>(null);
  const { cols, rows, pageSize } = useGridPageSize(gridContainerRef, {
    minCellWidthRem: 8,
    minCellHeightRem: 6,
    gapPx: 8,
    minCols: 2,
    maxCols: 4,
    minRows: 1,
    maxRows: 3,
    defaultCols: 2,
    defaultRows: 2,
  });

  const termino = texto.trim();
  const actual = consulta?.texto === termino ? consulta : undefined;
  const boton = alumno
    ? "boton-alumno border-alumno-borde-campo text-alumno-texto hover:bg-alumno-superficie-hecha"
    : "border-panel-borde text-panel-primario hover:bg-panel-primario-suave";

  async function consultar() {
    setOcupado(true);
    setConsulta(undefined);
    setPagina(0);
    try {
      const resultados = await buscar({ texto: termino });
      setConsulta({ texto: termino, resultados });
    } catch (error) {
      setConsulta({ texto: termino, resultados: [], error: error instanceof ConvexError
        ? String(error.data) : "No se pudo consultar ARASAAC. Puedes elegir un pictograma guardado." });
    } finally {
      setOcupado(false);
    }
  }

  if (alumno) {
    const resultados = actual?.resultados ?? [];
    const totalPaginas = Math.max(1, Math.ceil(resultados.length / pageSize));
    const paginaActual = Math.min(pagina, totalPaginas - 1);
    const visibles = resultados.slice(
      paginaActual * pageSize,
      (paginaActual + 1) * pageSize,
    );

    return (
      <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-hidden">
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={ocupado || termino.length < 2}
            className={`inline-flex min-h-12 w-fit items-center gap-2 rounded-xl border-2 px-4 text-sm font-bold disabled:opacity-50 sm:text-base ${boton}`}
            onClick={() => void consultar()}
          >
            <IconoAccion nombre="buscar" /> Buscar en ARASAAC
          </button>
          <p role="status" className="text-sm font-semibold text-alumno-texto-suave">
            {ocupado
              ? "Buscando en ARASAAC…"
              : actual?.error ??
                (actual
                  ? actual.resultados.length
                    ? `${actual.resultados.length} pictogramas de ARASAAC`
                    : "No hay resultados en ARASAAC para esta búsqueda."
                  : "Escribe una palabra y pulsa Buscar.")}
          </p>
        </div>

        {visibles.length > 0 && (
          <>
            <div
              ref={gridContainerRef}
              className="min-h-0 flex-1 overflow-hidden p-0.5"
            >
              <ul
                className="grid h-full gap-2"
                style={{
                  gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
                  gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`,
                }}
              >
                {visibles.map((pictograma) => {
                  const activo = seleccionado === pictograma.arasaacId;
                  return (
                    <li key={pictograma.arasaacId} className="min-h-0">
                      <button
                        type="button"
                        aria-pressed={activo}
                        className={`relative flex h-full min-h-0 w-full flex-col items-center justify-center gap-1 rounded-xl p-2 text-center transition ${
                          activo
                            ? "border-4 border-alumno-primario bg-alumno-primario text-alumno-sobre-primario"
                            : "border-2 border-alumno-borde-campo bg-alumno-fondo text-alumno-texto hover:border-alumno-primario"
                        }`}
                        onClick={() => void onElegir(pictograma)}
                      >
                        {activo && (
                          <span
                            aria-hidden="true"
                            className="absolute right-1.5 top-1 text-sm font-extrabold"
                          >
                            ✓
                          </span>
                        )}
                        <Image
                          src={urlPictograma(pictograma.arasaacId)}
                          width={56}
                          height={56}
                          alt=""
                          className="size-11 shrink-0 rounded-lg bg-white object-contain p-0.5 sm:size-14"
                          unoptimized
                        />
                        <span className="line-clamp-2 w-full break-words text-xs font-bold leading-tight sm:text-sm">
                          {pictograma.nombre}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
            <PaginacionAlumno
              pagina={paginaActual}
              totalPaginas={totalPaginas}
              onCambiar={setPagina}
              etiqueta="Páginas de resultados de ARASAAC"
            />
          </>
        )}
      </div>
    );
  }

  return (
    <div className="grid min-h-0 gap-2">
      <button type="button" disabled={ocupado || termino.length < 2}
        className={`inline-flex min-h-16 w-fit items-center gap-2 rounded-xl border-2 px-4 font-bold disabled:opacity-50 ${boton}`}
        onClick={() => void consultar()}>
        <IconoAccion nombre="buscar" /> Buscar en ARASAAC
      </button>
      <p role="status">
        {ocupado ? "Buscando en ARASAAC…" : actual?.error ??
          (actual ? actual.resultados.length ? `${actual.resultados.length} pictogramas de ARASAAC`
            : "No hay resultados en ARASAAC para esta búsqueda." : "")}
      </p>
      {!!actual?.resultados.length && (
        <ul className="grid max-h-52 grid-cols-2 gap-2 overflow-y-auto p-1 sm:grid-cols-3">
          {actual.resultados.map((pictograma) => (
            <li key={pictograma.arasaacId}>
              <button type="button" aria-pressed={seleccionado === pictograma.arasaacId}
                className={`flex min-h-20 w-full flex-col items-center gap-1 rounded-xl border-2 p-2 text-center ${boton} aria-pressed:border-current`}
                onClick={() => void onElegir(pictograma)}>
                <Image src={urlPictograma(pictograma.arasaacId)} width={64} height={64}
                  alt="" className="rounded bg-white object-contain" unoptimized />
                {pictograma.nombre}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
