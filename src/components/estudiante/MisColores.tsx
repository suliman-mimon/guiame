"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useMutation } from "convex/react";
import { api } from "convex/_generated/api";
import TemaProvider, {
  useTema,
  type ConfiguracionVisual,
} from "@/components/TemaProvider";

// GM-37 · «Mis colores» (HU-07): el alumno elige su paleta y su tamaño de letra,
// como en Figma. Solo si el tutor le ha dado el permiso «Cambiar sus colores»
// (GM-48); si no, se le explica que se lo pida. Al pulsar Guardar se llama a
// configuracionesVisuales.actualizarMisColores y el TemaProvider (GM-35) aplica
// el cambio a toda su app sin recargar.

type Paleta = ConfiguracionVisual["paletaColor"];
type Letra = ConfiguracionVisual["escalaLetra"];

const PALETAS: { id: Paleta; nombre: string; detalle: string }[] = [
  { id: "crema", nombre: "Crema", detalle: "La de siempre" },
  {
    id: "alto_contraste",
    nombre: "Alto contraste",
    detalle: "Negro y amarillo",
  },
  { id: "azul_calma", nombre: "Azul calma", detalle: "Azules suaves" },
  { id: "noche", nombre: "Noche", detalle: "Fondo oscuro, menos brillo" },
];

const LETRAS: {
  id: Letra;
  nombre: string;
  porcentaje: string;
  muestra: string;
}[] = [
  { id: "normal", nombre: "Normal", porcentaje: "100 %", muestra: "text-3xl" },
  { id: "grande", nombre: "Grande", porcentaje: "125 %", muestra: "text-4xl" },
  {
    id: "muy_grande",
    nombre: "Muy grande",
    porcentaje: "150 %",
    muestra: "text-5xl",
  },
];

const tarjeta =
  "group min-w-0 rounded-2xl border-2 border-alumno-borde-campo bg-alumno-superficie";
const selector =
  "flex min-h-14 cursor-pointer list-none flex-wrap items-center justify-between gap-2 rounded-xl p-4 font-bold text-alumno-texto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-alumno-primario";

export default function MisColores() {
  const tema = useTema();
  const guardarEnServidor = useMutation(
    api.configuracionesVisuales.actualizarMisColores,
  );

  const [paleta, setPaleta] = useState<Paleta>(tema.paletaColor);
  const [letra, setLetra] = useState<Letra>(tema.escalaLetra);
  const [estado, setEstado] = useState<"" | "guardando" | "guardado" | "error">(
    "",
  );

  // Cuando llega la configuración del servidor (o el tutor la cambia), se
  // parte de ella.
  useEffect(() => {
    setPaleta(tema.paletaColor);
    setLetra(tema.escalaLetra);
  }, [tema.paletaColor, tema.escalaLetra]);

  if (tema.cargando) {
    return <p className="text-xl text-alumno-texto-suave">Cargando…</p>;
  }

  if (!tema.permiteCambiarColores) {
    return (
      <div className="flex max-w-2xl flex-col gap-4">
        <h1 className="text-4xl font-bold text-alumno-texto">Preferencias</h1>
        <p className="text-xl text-alumno-texto-secundario">
          Tu tutor o tutora puede cambiar tus preferencias.
        </p>
        <Link
          href="/hoy"
          className="w-fit rounded-xl bg-alumno-primario px-6 py-3 text-lg font-bold text-alumno-sobre-primario hover:bg-alumno-primario-hover"
        >
          Volver a Hoy
        </Link>
      </div>
    );
  }

  const nombrePaleta = PALETAS.find((opcion) => opcion.id === paleta)?.nombre;
  const nombreLetra = LETRAS.find((opcion) => opcion.id === letra)?.nombre;
  const formatos = [
    tema.mostrarPictograma && "Pictogramas",
    tema.mostrarTexto && "Texto",
    tema.mostrarAudio && "Audio",
    tema.mostrarVideo && "Vídeo",
  ]
    .filter(Boolean)
    .join(" · ");

  const hayCambios = paleta !== tema.paletaColor || letra !== tema.escalaLetra;

  async function guardar() {
    setEstado("guardando");
    try {
      await guardarEnServidor({ paletaColor: paleta, escalaLetra: letra });
      setEstado("guardado");
    } catch {
      setEstado("error");
    }
  }

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <header className="flex flex-col gap-3">
        <Link
          href="/hoy"
          className="inline-flex min-h-11 w-fit items-center gap-2 rounded-lg px-2 font-bold text-alumno-primario underline focus-visible:outline-2 focus-visible:outline-alumno-primario"
        >
          <span aria-hidden="true">←</span> Volver a hoy
        </Link>
        <h1 className="text-4xl font-bold text-alumno-texto">Preferencias</h1>
        <p className="text-xl text-alumno-texto-suave">
          Elige los colores y el tamaño de letra de tu agenda.
        </p>
      </header>

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <details className={tarjeta}>
          <summary className={selector}>
            Colores{" "}
            <span className="text-sm font-normal text-alumno-texto-suave">
              {nombrePaleta}
            </span>
            <span aria-hidden="true" className="group-open:rotate-180">
              ⌄
            </span>
          </summary>
          <div className="grid gap-3 p-3 sm:grid-cols-2">
            {PALETAS.map((p) => {
              const elegida = paleta === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={elegida}
                  disabled={estado === "guardando"}
                  onClick={() => {
                    setPaleta(p.id);
                    setEstado("");
                  }}
                  className={`flex min-w-0 flex-col gap-3 rounded-2xl border-4 p-3 text-left transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-alumno-primario ${
                    elegida
                      ? "border-alumno-primario bg-alumno-superficie-hecha"
                      : "border-alumno-borde-campo bg-alumno-superficie hover:bg-alumno-superficie-hecha"
                  }`}
                >
                  {/* Muestra de la paleta con sus propios colores */}
                  <TemaProvider
                    configuracion={{ paletaColor: p.id }}
                    soloVistaPrevia
                  >
                    <span className="flex items-center gap-3 rounded-xl bg-alumno-fondo p-3">
                      <span className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border-2 border-alumno-primario bg-alumno-superficie px-2 py-2">
                        <span
                          aria-hidden="true"
                          className="h-5 w-5 shrink-0 rounded-md bg-alumno-lateral"
                        />
                        <span className="min-w-0 flex-1 break-words font-bold text-alumno-texto">
                          Agenda
                        </span>
                        <span className="rounded-md bg-alumno-primario px-2 text-alumno-sobre-primario">
                          ▶
                        </span>
                      </span>
                    </span>
                  </TemaProvider>
                  <span className="text-xl font-bold text-alumno-texto">
                    {p.nombre}
                  </span>
                  <span className="text-alumno-texto-suave">{p.detalle}</span>
                </button>
              );
            })}
          </div>
        </details>

        <details className={tarjeta}>
          <summary className={selector}>
            Tamaño de letra{" "}
            <span className="text-sm font-normal text-alumno-texto-suave">
              {nombreLetra}
            </span>
            <span aria-hidden="true" className="group-open:rotate-180">
              ⌄
            </span>
          </summary>
          <div className="grid gap-3 p-3 sm:grid-cols-3">
            {LETRAS.map((l) => {
              const elegida = letra === l.id;
              return (
                <button
                  key={l.id}
                  type="button"
                  aria-pressed={elegida}
                  disabled={estado === "guardando"}
                  onClick={() => {
                    setLetra(l.id);
                    setEstado("");
                  }}
                  className={`flex min-w-0 flex-col items-center gap-1 rounded-2xl border-4 p-2 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-alumno-primario ${
                    elegida
                      ? "border-alumno-primario bg-alumno-superficie-hecha"
                      : "border-alumno-borde-campo bg-alumno-superficie hover:bg-alumno-superficie-hecha"
                  }`}
                >
                  <span className={`${l.muestra} font-bold text-alumno-texto`}>
                    Aa
                  </span>
                  <span className="break-words text-base font-bold text-alumno-texto">
                    {l.nombre}
                  </span>
                  <span className="text-alumno-texto-suave">
                    {l.porcentaje}
                  </span>
                </button>
              );
            })}
          </div>
        </details>

        <section className={`${tarjeta} p-4`} aria-labelledby="pref-formatos">
          <h2 className="font-bold text-alumno-texto" id="pref-formatos">
            Contenido de las tareas
          </h2>
          <p className="mt-1 text-alumno-texto-suave">{formatos}</p>
          <p className="mt-2 text-sm text-alumno-texto-suave">
            Tu tutor o tutora configura los formatos.
          </p>
        </section>

        <section className={`${tarjeta} p-4`} aria-labelledby="pref-agenda">
          <h2 className="font-bold text-alumno-texto" id="pref-agenda">
            Vista de la agenda
          </h2>
          <p className="mt-1 text-alumno-texto-suave">
            {tema.permiteVerSemana ? "Hoy y Mi semana" : "Hoy"}
          </p>
          <p className="mt-2 text-sm text-alumno-texto-suave">
            Tu tutor o tutora configura la vista semanal.
          </p>
        </section>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-3">
        <p role="status" aria-live="polite" className="text-lg font-bold">
          {estado === "guardado" && (
            <span className="text-alumno-primario">✓ Guardado</span>
          )}
          {estado === "error" && (
            <span className="text-alumno-texto">
              No se ha podido guardar. Inténtalo otra vez.
            </span>
          )}
        </p>
        <button
          type="button"
          onClick={guardar}
          disabled={!hayCambios || estado === "guardando"}
          className="flex min-h-16 items-center gap-3 rounded-2xl bg-alumno-primario px-4 sm:px-8 text-lg font-bold text-alumno-sobre-primario hover:bg-alumno-primario-hover disabled:cursor-not-allowed disabled:opacity-50"
        >
          <span aria-hidden>✓</span>
          {estado === "guardando" ? "Guardando…" : "Guardar"}
        </button>
      </div>
    </div>
  );
}
