import IconoAccion from "@/components/IconoAccion";
import Link from "next/link";

export default function StepNotFound() {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 px-6 text-center">
      <p className="text-xl font-semibold text-alumno-texto" role="alert">
        No se encontró este paso.
      </p>
      <Link
        className="inline-flex items-center gap-2 rounded-xl bg-alumno-primario px-5 py-3 font-bold text-alumno-sobre-primario"
        href="/hoy"
      >
        <IconoAccion nombre="volver" /> Volver a hoy
      </Link>
    </div>
  );
}
