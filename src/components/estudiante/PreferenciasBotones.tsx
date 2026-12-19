"use client";

import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "convex/_generated/api";
import IconoAccion from "@/components/IconoAccion";
import { useTema, type Tema } from "@/components/TemaProvider";
import { FORMAS_BOTONES, TAMANOS_BOTONES } from "@/lib/aspectoBotones";

const opcion =
  "flex min-h-16 min-w-0 items-center justify-center gap-2 rounded-xl border-2 px-3 py-2 text-lg font-bold aria-pressed:border-alumno-primario aria-pressed:bg-alumno-primario aria-pressed:text-alumno-sobre-primario border-alumno-borde-campo bg-alumno-superficie text-alumno-texto";

const alturaMuestra = { pequeno: "h-14", normal: "h-16", grande: "h-20" };

export default function PreferenciasBotones() {
  const { aspectoBotones } = useTema();
  const guardar = useMutation(api.configuracionesVisuales.actualizarMisBotones);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const tamano = TAMANOS_BOTONES.find(({ valor }) => valor === aspectoBotones.tamano);
  const forma = FORMAS_BOTONES.find(({ valor }) => valor === aspectoBotones.forma);

  async function cambiar(cambio: Partial<Tema["aspectoBotones"]>) {
    setGuardando(true);
    setMensaje("");
    try {
      await guardar({ aspectoBotones: { ...aspectoBotones, ...cambio } });
      setMensaje("Botones guardados.");
    } catch {
      setMensaje("No se pudieron guardar los botones. Inténtalo otra vez.");
    } finally {
      setGuardando(false);
    }
  }

  return (
    <section aria-labelledby="preferencias-botones"
      className="grid gap-3 rounded-2xl border-2 border-alumno-borde-campo bg-alumno-superficie p-4">
      <span
        aria-hidden="true"
        className={`w-24 bg-alumno-primario ${alturaMuestra[aspectoBotones.tamano]} ${aspectoBotones.forma === "redondeada" ? "rounded-full" : "rounded-xl"}`}
      />
      <h2 id="preferencias-botones" className="text-2xl font-bold text-alumno-texto">
        Botones (tamaño y forma)
      </h2>
      <p className="text-lg font-bold text-alumno-texto">
        <span aria-hidden="true">✓ </span>{tamano?.etiqueta} · {forma?.etiqueta}
      </p>
      <fieldset disabled={guardando}>
        <legend className="mb-2 font-bold text-alumno-texto">Tamaño</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {TAMANOS_BOTONES.map(({ valor, etiqueta }) => {
            const elegido = valor === aspectoBotones.tamano;
            return (
              <button key={valor} type="button" className={opcion} aria-pressed={elegido}
                onClick={() => { if (!elegido) void cambiar({ tamano: valor }); }}>
                {elegido && <IconoAccion nombre="guardar" />}{etiqueta}
              </button>
            );
          })}
        </div>
      </fieldset>
      <fieldset disabled={guardando}>
        <legend className="mb-2 font-bold text-alumno-texto">Forma</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {FORMAS_BOTONES.map(({ valor, etiqueta }) => {
            const elegida = valor === aspectoBotones.forma;
            return (
              <button key={valor} type="button" className={opcion} aria-pressed={elegida}
                onClick={() => { if (!elegida) void cambiar({ forma: valor }); }}>
                {elegida && <IconoAccion nombre="guardar" />}{etiqueta}
              </button>
            );
          })}
        </div>
      </fieldset>
      <p role="status" className="text-alumno-texto">{mensaje}</p>
    </section>
  );
}
