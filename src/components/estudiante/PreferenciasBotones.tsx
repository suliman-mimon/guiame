"use client";

import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "convex/_generated/api";
import IconoAccion from "@/components/IconoAccion";
import { useTema, type Tema } from "@/components/TemaProvider";
import { FORMAS_BOTONES, TAMANOS_BOTONES } from "@/lib/aspectoBotones";

const opcion =
  "flex min-h-12 min-w-0 items-center justify-center gap-2 rounded-xl border-2 px-1.5 py-1.5 text-base font-bold sm:px-3 aria-pressed:border-alumno-primario aria-pressed:bg-alumno-primario aria-pressed:text-alumno-sobre-primario border-alumno-borde-campo bg-alumno-superficie text-alumno-texto sm:min-h-14 sm:text-lg";

const alturaMuestra = { pequeno: "h-10 sm:h-12", normal: "h-12 sm:h-14", grande: "h-14 sm:h-16" };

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
      className="grid gap-2.5 rounded-2xl border-2 border-alumno-borde-campo bg-alumno-superficie p-3 sm:gap-3 sm:p-4">
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className={`w-20 shrink-0 bg-alumno-primario sm:w-24 ${alturaMuestra[aspectoBotones.tamano]} ${aspectoBotones.forma === "redondeada" ? "rounded-full" : "rounded-xl"}`}
        />
        <div className="min-w-0">
          <h2 id="preferencias-botones" className="text-lg font-bold text-alumno-texto sm:text-2xl">
            Botones (tamaño y forma)
          </h2>
          <p className="text-sm font-bold text-alumno-texto sm:text-lg">
            <span aria-hidden="true">✓ </span>{tamano?.etiqueta} · {forma?.etiqueta}
          </p>
        </div>
      </div>
      <fieldset disabled={guardando}>
        <legend className="mb-1.5 text-sm font-bold text-alumno-texto sm:text-base">Tamaño</legend>
        <div className="grid grid-cols-3 gap-2">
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
        <legend className="mb-1.5 text-sm font-bold text-alumno-texto sm:text-base">Forma</legend>
        <div className="grid grid-cols-2 gap-2">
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
      <p role="status" className="min-h-5 text-sm text-alumno-texto sm:text-base">{mensaje}</p>
    </section>
  );
}
