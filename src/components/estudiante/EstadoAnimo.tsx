"use client";

import IconoAccion from "@/components/IconoAccion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { useEffect, useState } from "react";
import { api } from "convex/_generated/api";
import type { Id } from "convex/_generated/dataModel";

const COLORES_POR_ORDEN = [
  {
    fondo: "bg-emocion-feliz",
    fondoSeleccionado: "bg-emocion-feliz-seleccionado",
    borde: "border-emocion-feliz-borde/40",
    bordeSeleccionado: "border-emocion-feliz-borde-seleccionado",
    insignia: "bg-emocion-feliz-insignia",
  },
  {
    fondo: "bg-emocion-triste",
    fondoSeleccionado: "bg-emocion-triste-seleccionado",
    borde: "border-emocion-triste-borde/40",
    bordeSeleccionado: "border-emocion-triste-borde-seleccionado",
    insignia: "bg-emocion-triste-insignia",
  },
  {
    fondo: "bg-emocion-enfadado",
    fondoSeleccionado: "bg-emocion-enfadado-seleccionado",
    borde: "border-emocion-enfadado-borde/40",
    bordeSeleccionado: "border-emocion-enfadado-borde-seleccionado",
    insignia: "bg-emocion-enfadado-insignia",
  },
  {
    fondo: "bg-emocion-sorprendido",
    fondoSeleccionado: "bg-emocion-sorprendido-seleccionado",
    borde: "border-emocion-sorprendido-borde/40",
    bordeSeleccionado: "border-emocion-sorprendido-borde-seleccionado",
    insignia: "bg-emocion-sorprendido-insignia",
  },
  {
    fondo: "bg-emocion-asustado",
    fondoSeleccionado: "bg-emocion-asustado-seleccionado",
    borde: "border-emocion-asustado-borde/40",
    bordeSeleccionado: "border-emocion-asustado-borde-seleccionado",
    insignia: "bg-emocion-asustado-insignia",
  },
  {
    fondo: "bg-emocion-tranquilo",
    fondoSeleccionado: "bg-emocion-tranquilo-seleccionado",
    borde: "border-emocion-tranquilo-borde/40",
    bordeSeleccionado: "border-emocion-tranquilo-borde-seleccionado",
    insignia: "bg-emocion-tranquilo-insignia",
  },
];

function EmocionIcon({ orden }: { orden: number }) {
  return (
    <svg
      aria-hidden="true"
      className="h-10 w-10 shrink-0 text-emocion-texto sm:h-14 sm:w-14"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      <circle cx="12" cy="12" r="9.5" />
      {orden === 0 && (
        <>
          <circle cx="9" cy="10" fill="currentColor" r="1" />
          <circle cx="15" cy="10" fill="currentColor" r="1" />
          <path d="M8.5 14.5c1 1.6 2.2 2.3 3.5 2.3s2.5-.7 3.5-2.3" />
        </>
      )}
      {orden === 1 && (
        <>
          <circle cx="9" cy="10" fill="currentColor" r="1" />
          <circle cx="15" cy="10" fill="currentColor" r="1" />
          <path d="M8.5 16.5c1-1.5 2.2-2.2 3.5-2.2s2.5.7 3.5 2.2" />
        </>
      )}
      {orden === 2 && (
        <>
          <path d="M7.5 8.5 10.5 10M16.5 8.5 13.5 10" />
          <circle cx="9" cy="11.5" fill="currentColor" r="0.9" />
          <circle cx="15" cy="11.5" fill="currentColor" r="0.9" />
          <path d="M8.5 16.5c1-1.3 2.2-1.8 3.5-1.8s2.5.5 3.5 1.8" />
        </>
      )}
      {orden === 3 && (
        <>
          <circle cx="9" cy="9.5" fill="currentColor" r="1" />
          <circle cx="15" cy="9.5" fill="currentColor" r="1" />
          <circle cx="12" cy="15.2" r="2" />
        </>
      )}
      {orden === 4 && (
        <>
          <circle cx="9" cy="9.5" fill="currentColor" r="1.1" />
          <circle cx="15" cy="9.5" fill="currentColor" r="1.1" />
          <path d="M8.5 15.8c.8-.9 1.6-.9 2.3 0 .7.9 1.7.9 2.4 0 .7-.9 1.5-.9 2.3 0" />
        </>
      )}
      {orden === 5 && (
        <>
          <path d="M7.8 10.5c.6-.8 1.8-.8 2.4 0M13.8 10.5c.6-.8 1.8-.8 2.4 0" />
          <path d="M9.5 15c.8.8 1.7 1.2 2.5 1.2s1.7-.4 2.5-1.2" />
        </>
      )}
    </svg>
  );
}

export default function EstadoAnimo({ fechaHoy }: { fechaHoy: string }) {
  const router = useRouter();
  const { isAuthenticated, isLoading: isAuthLoading } = useConvexAuth();
  const [seleccionada, setSeleccionada] =
    useState<Id<"catalogoEmociones"> | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [errorGuardado, setErrorGuardado] = useState<string | null>(null);

  const config = useQuery(
    api.configuracionesVisuales.miConfiguracion,
    isAuthenticated ? {} : "skip",
  );
  const estadoAnimo = useQuery(
    api.estadosEmocionales.miEstado,
    isAuthenticated ? { fechaRegistro: fechaHoy } : "skip",
  );
  const registrarEmocion = useMutation(api.estadosEmocionales.registrar);
  const vistaHabilitada = config?.permiteDecirComoSeSiente ?? true;

  useEffect(() => {
    if (
      config !== undefined &&
      config !== null &&
      !config.permiteDecirComoSeSiente
    ) {
      router.replace("/hoy");
    }
  }, [config, router]);

  if (
    isAuthLoading ||
    (isAuthenticated && (config === undefined || estadoAnimo === undefined))
  ) {
    return (
      <p
        className="flex flex-1 items-center justify-center text-lg text-alumno-texto-suave"
        role="status"
      >
        Cargando…
      </p>
    );
  }

  if (!isAuthenticated) {
    return (
      <p
        className="flex flex-1 items-center justify-center text-lg text-alumno-texto-suave"
        role="alert"
      >
        Inicia sesión con una cuenta de estudiante para registrar cómo te
        sientes.
      </p>
    );
  }

  if (!vistaHabilitada) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
        <p className="text-xl font-semibold text-alumno-texto" role="status">
          Esta pantalla no está activada en tu configuración.
        </p>
        <Link
          className="inline-flex items-center gap-2 rounded-xl bg-alumno-primario px-6 py-3 font-bold text-alumno-sobre-primario transition hover:bg-alumno-primario-hover"
          href="/hoy"
        >
          <IconoAccion nombre="volver" /> Volver a Hoy
        </Link>
      </div>
    );
  }

  const emocionesVisibles = estadoAnimo?.emociones ?? [];
  const guardadaHoy = estadoAnimo?.guardada ?? null;
  const emocionActiva = seleccionada ?? guardadaHoy?.emocionId;
  const puedeGuardar = seleccionada !== null && seleccionada !== guardadaHoy?.emocionId && !guardando;

  async function handleGuardar() {
    if (!puedeGuardar || seleccionada === null) return;
    setGuardando(true);
    setErrorGuardado(null);
    try {
      await registrarEmocion({
        fechaRegistro: fechaHoy,
        emocionId: seleccionada,
      });
      setSeleccionada(null);
    } catch (error) {
      setErrorGuardado(
        error instanceof Error
          ? error.message
          : "No se pudo guardar tu estado de ánimo. Inténtalo de nuevo.",
      );
    } finally {
      setGuardando(false);
    }
  }

  return (
    <div className="mx-auto flex h-full min-h-0 w-full max-w-3xl flex-1 flex-col overflow-hidden">
      <header className="mb-3 shrink-0 sm:mb-4">
        <h1 className="text-2xl font-extrabold tracking-tight text-alumno-texto sm:text-4xl">
          Mi estado de ánimo
        </h1>
        <p className="mt-1 text-sm font-medium text-alumno-texto-suave sm:text-base">
          ¿Cómo te sientes? Elige una cara. Puedes cambiarla hoy.
        </p>
      </header>

      <div
        aria-label="Opciones de estado de ánimo"
        className={`grid min-h-0 flex-1 gap-2.5 overflow-hidden sm:gap-4 ${
          emocionesVisibles.length <= 3
            ? "grid-cols-1 grid-rows-3 sm:grid-cols-3 sm:grid-rows-1"
            : "grid-cols-2 grid-rows-3 sm:grid-cols-3 sm:grid-rows-2"
        }`}
        data-fecha={fechaHoy}
        role="group"
      >
        {emocionesVisibles.length === 0 ? (
          <p
            className="col-span-full flex items-center justify-center text-center text-lg text-alumno-texto-suave"
            role="status"
          >
            No hay emociones disponibles en el catálogo.
          </p>
        ) : emocionesVisibles.map((item) => {
          const isSelected = emocionActiva === item._id;
          const colores = COLORES_POR_ORDEN[item.orden];

          return (
            <button
              aria-pressed={isSelected}
              className={`relative flex h-full min-h-0 flex-col items-center justify-center gap-1.5 rounded-2xl p-3 text-center transition focus:outline-none focus:ring-4 focus:ring-alumno-primario/30 sm:gap-3 sm:p-5 ${
                isSelected
                  ? `border-4 ${colores?.bordeSeleccionado ?? "border-alumno-primario"} ${colores?.fondoSeleccionado ?? "bg-alumno-superficie-hecha"} shadow-md`
                  : `border-2 ${colores?.borde ?? "border-alumno-borde-campo"} ${colores?.fondo ?? "bg-alumno-superficie"} hover:scale-[1.01] hover:shadow-sm`
              }`}
              disabled={guardando}
              key={item._id}
              onClick={() => setSeleccionada(item._id)}
              type="button"
            >
              {isSelected && (
                <span
                  aria-hidden="true"
                  className={`absolute right-2.5 top-2.5 flex h-7 w-7 items-center justify-center rounded-full text-sm font-extrabold text-emocion-texto-insignia sm:right-3 sm:top-3 sm:h-8 sm:w-8 sm:text-base ${colores?.insignia ?? "bg-alumno-primario"}`}
                >
                  ✓
                </span>
              )}

              <EmocionIcon orden={item.orden} />

              <span className="text-base font-extrabold capitalize text-emocion-texto sm:text-xl">
                {item.nombre}
              </span>
            </button>
          );
        })}
      </div>

      <footer className="mt-3 flex shrink-0 flex-wrap items-center justify-between gap-3 sm:mt-4">
        <div aria-live="polite" className="min-h-6">
          {guardadaHoy !== null && (
            <p className="text-base font-bold text-alumno-primario sm:text-lg" role="status">
              ✓ Hoy has registrado: {guardadaHoy.nombre.toLocaleLowerCase("es-ES")}.
            </p>
          )}
          {errorGuardado !== null && (
            <p className="text-lg font-semibold text-alumno-texto" role="alert">
              {errorGuardado}
            </p>
          )}
        </div>

        <button
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-alumno-primario px-6 py-2.5 text-base font-extrabold text-alumno-sobre-primario transition hover:bg-alumno-primario-hover focus:outline-none focus:ring-4 focus:ring-alumno-primario/25 disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-14 sm:px-8 sm:text-lg"
          disabled={!puedeGuardar}
          onClick={handleGuardar}
          type="button"
        >
          <IconoAccion nombre="guardar" />
          <span>{guardando ? "Guardando…" : "Guardar"}</span>
        </button>
      </footer>
    </div>
  );
}