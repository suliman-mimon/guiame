"use client";

import IconoAccion from "@/components/IconoAccion";
import Link from "next/link";

export default function StepError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 px-6 text-center">
      <p className="text-xl font-semibold text-alumno-texto" role="alert">
        No se pudo cargar la actividad. Puede que ya no esté asignada o que el
        paso no esté disponible.
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <button
          className="inline-flex items-center gap-2 rounded-xl border-2 border-alumno-primario px-5 py-3 font-bold text-alumno-primario"
          onClick={reset}
          type="button"
        >
          <IconoAccion nombre="continuar" /> Reintentar
        </button>
        <Link
          className="inline-flex items-center gap-2 rounded-xl bg-alumno-primario px-5 py-3 font-bold text-alumno-sobre-primario"
          href="/hoy"
        >
          <IconoAccion nombre="volver" /> Volver a hoy
        </Link>
      </div>
    </div>
  );
}
