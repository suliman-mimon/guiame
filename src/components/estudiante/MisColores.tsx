"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useMutation } from "convex/react";
import { api } from "convex/_generated/api";
import TemaProvider, { useTema, type ConfiguracionVisual } from "@/components/TemaProvider";

// GM-37 · «Mis colores» (HU-07): el alumno elige su paleta y su tamaño de letra,
// como en Figma. Solo si el tutor le ha dado el permiso «Cambiar sus colores»
// (GM-48); si no, se le explica que se lo pida. Al pulsar Guardar se llama a
// configuracionesVisuales.actualizarMisColores y el TemaProvider (GM-35) aplica
// el cambio a toda su app sin recargar.

type Paleta = ConfiguracionVisual["paletaColor"];
type Letra = ConfiguracionVisual["escalaLetra"];

const PALETAS: { id: Paleta; nombre: string; detalle: string }[] = [
  { id: "crema", nombre: "Crema", detalle: "La de siempre" },
  { id: "alto_contraste", nombre: "Alto contraste", detalle: "Negro y amarillo" },
  { id: "azul_calma", nombre: "Azul calma", detalle: "Azules suaves" },
  { id: "noche", nombre: "Noche", detalle: "Fondo oscuro, menos brillo" },
];

const LETRAS: { id: Letra; nombre: string; porcentaje: string; muestra: string }[] = [
  { id: "normal", nombre: "Normal", porcentaje: "100 %", muestra: "text-3xl" },
  { id: "grande", nombre: "Grande", porcentaje: "125 %", muestra: "text-4xl" },
  { id: "muy_grande", nombre: "Muy grande", porcentaje: "150 %", muestra: "text-5xl" },
];

export default function MisColores() {
  const tema = useTema();
  const guardarEnServidor = useMutation(api.configuracionesVisuales.actualizarMisColores);

  const [paleta, setPaleta] = useState<Paleta>(tema.paletaColor);
  const [letra, setLetra] = useState<Letra>(tema.escalaLetra);
  const [estado, setEstado] = useState<"" | "guardando" | "guardado" | "error">("");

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
        <h1 className="text-4xl font-bold text-alumno-texto">Mis colores</h1>
        <p className="text-xl text-alumno-texto-secundario">
          Para cambiar tus colores, pídeselo a tu tutor o tutora.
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
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-2">
        <h1 className="text-4xl font-bold text-alumno-texto">Mis colores</h1>
        <p className="text-xl text-alumno-texto-suave">
          Elige cómo quieres ver tu agenda. Tu tutor o tutora también puede cambiarlo.
        </p>
      </header>

      <section aria-labelledby="t-colores" className="flex flex-col gap-4">
        <h2 id="t-colores" className="text-2xl font-bold text-alumno-texto">Colores</h2>
        <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
          {PALETAS.map((p) => {
            const elegida = paleta === p.id;
            return (
              <button
                key={p.id}
                type="button"
                aria-pressed={elegida}
                onClick={() => {
                  setPaleta(p.id);
                  setEstado("");
                }}
                className={`flex flex-col gap-3 rounded-2xl border-4 p-4 text-left transition ${
                  elegida
                    ? "border-alumno-primario bg-alumno-superficie-hecha"
                    : "border-alumno-borde-campo bg-alumno-superficie hover:bg-alumno-superficie-hecha"
                }`}
              >
                {/* Muestra de la paleta con sus propios colores */}
                <TemaProvider configuracion={{ paletaColor: p.id }} soloVistaPrevia>
                  <span className="flex items-center gap-3 rounded-xl bg-alumno-fondo p-3">
                    <span className="flex flex-1 items-center gap-2 rounded-lg border-2 border-alumno-primario bg-alumno-superficie px-2 py-2">
                      <span className="h-7 w-7 rounded-md bg-alumno-lateral" />
                      <span className="flex-1 font-bold text-alumno-texto">Comedor</span>
                      <span className="rounded-md bg-alumno-primario px-2 text-alumno-sobre-primario">▶</span>
                    </span>
                  </span>
                </TemaProvider>
                <span className="text-xl font-bold text-alumno-texto">{p.nombre}</span>
                <span className="text-alumno-texto-suave">{p.detalle}</span>
              </button>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="t-letra" className="flex flex-col gap-4">
        <h2 id="t-letra" className="text-2xl font-bold text-alumno-texto">Tamaño de letra</h2>
        <div className="grid grid-cols-3 gap-4">
          {LETRAS.map((l) => {
            const elegida = letra === l.id;
            return (
              <button
                key={l.id}
                type="button"
                aria-pressed={elegida}
                onClick={() => {
                  setLetra(l.id);
                  setEstado("");
                }}
                className={`flex flex-col items-center gap-1 rounded-2xl border-4 p-5 transition ${
                  elegida
                    ? "border-alumno-primario bg-alumno-superficie-hecha"
                    : "border-alumno-borde-campo bg-alumno-superficie hover:bg-alumno-superficie-hecha"
                }`}
              >
                <span className={`${l.muestra} font-bold text-alumno-texto`}>Aa</span>
                <span className="text-xl font-bold text-alumno-texto">{l.nombre}</span>
                <span className="text-alumno-texto-suave">{l.porcentaje}</span>
              </button>
            );
          })}
        </div>
      </section>

      <div className="flex items-center justify-end gap-4">
        <p role="status" aria-live="polite" className="text-lg font-bold">
          {estado === "guardado" && <span className="text-alumno-primario">✓ Guardado</span>}
          {estado === "error" && (
            <span className="text-alumno-texto">No se ha podido guardar. Inténtalo otra vez.</span>
          )}
        </p>
        <button
          type="button"
          onClick={guardar}
          disabled={!hayCambios || estado === "guardando"}
          className="flex min-h-16 items-center gap-3 rounded-2xl bg-alumno-primario px-8 text-2xl font-bold text-alumno-sobre-primario hover:bg-alumno-primario-hover disabled:cursor-not-allowed disabled:opacity-50"
        >
          <span aria-hidden>✓</span>
          {estado === "guardando" ? "Guardando…" : "Guardar"}
        </button>
      </div>
    </div>
  );
}
