"use client";

import { useState } from "react";
import Image from "next/image";
import { ConvexError } from "convex/values";
import { useAction } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { api } from "convex/_generated/api";
import { urlPictograma } from "@/components/estudiante/horario";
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
  const termino = texto.trim();
  const actual = consulta?.texto === termino ? consulta : undefined;
  const boton = alumno
    ? "boton-alumno border-alumno-borde-campo text-alumno-texto hover:bg-alumno-superficie-hecha"
    : "border-panel-borde text-panel-primario hover:bg-panel-primario-suave";

  async function consultar() {
    setOcupado(true);
    setConsulta(undefined);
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
