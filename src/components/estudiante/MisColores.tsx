"use client";

import IconoAccion from "@/components/IconoAccion";
import PreferenciasBotones from "./PreferenciasBotones";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useMutation } from "convex/react";
import { api } from "convex/_generated/api";
import TemaProvider, {
  useTema,
  type ConfiguracionVisual,
} from "@/components/TemaProvider";

// GM-37 · «Preferencias» (HU-07): paleta, tamaño de letra (con permiso del
// tutor), tamaño y forma de botones (#41/#42) y cuenta atrás (GM-91).
// Organizado en pestañas para evitar scroll en cualquier dispositivo.

type Paleta = ConfiguracionVisual["paletaColor"];
type Letra = ConfiguracionVisual["escalaLetra"];
type Pestana = "colores" | "letra" | "botones" | "reloj";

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
  { id: "pequena", nombre: "Pequeño", porcentaje: "87,5 %", muestra: "text-xl" },
  { id: "normal", nombre: "Normal", porcentaje: "100 %", muestra: "text-2xl" },
  { id: "grande", nombre: "Grande", porcentaje: "125 %", muestra: "text-3xl" },
];

const TODAS_LAS_PESTANAS: {
  id: Pestana;
  nombre: string;
  icono: "imagen" | "texto" | "tarea" | "reloj";
  requiereColores?: boolean;
}[] = [
  { id: "colores", nombre: "Colores", icono: "imagen", requiereColores: true },
  { id: "letra", nombre: "Letra", icono: "texto", requiereColores: true },
  { id: "botones", nombre: "Botones", icono: "tarea" },
  { id: "reloj", nombre: "Cuenta atrás", icono: "reloj" },
];

export default function MisColores() {
  const tema = useTema();
  const guardarEnServidor = useMutation(
    api.configuracionesVisuales.actualizarMisColores,
  );
  const actualizarCuenta = useMutation(
    api.configuracionesVisuales.actualizarMiCuentaAtras,
  );

  const [pestana, setPestana] = useState<Pestana>("colores");
  const [relojPendiente, setRelojPendiente] = useState(false);
  const [mensajeReloj, setMensajeReloj] = useState("");
  const [paleta, setPaleta] = useState<Paleta>(tema.paletaColor);
  const [letra, setLetra] = useState<Letra>(tema.escalaLetra);
  const [estado, setEstado] = useState<"" | "guardando" | "guardado" | "error">(
    "",
  );

  useEffect(() => {
    setPaleta(tema.paletaColor);
    setLetra(tema.escalaLetra);
  }, [tema.paletaColor, tema.escalaLetra]);

  async function cambiarReloj(activado: boolean) {
    setRelojPendiente(true);
    setMensajeReloj("");
    try {
      await actualizarCuenta({ mostrarCuentaAtras: activado });
      setMensajeReloj("Cuenta atrás guardada.");
    } catch {
      setMensajeReloj("No se pudo guardar la cuenta atrás.");
    } finally {
      setRelojPendiente(false);
    }
  }

  if (tema.cargando) {
    return (
      <p
        className="flex flex-1 items-center justify-center text-xl text-alumno-texto-suave"
        role="status"
      >
        Cargando…
      </p>
    );
  }

  const pestanasDisponibles = TODAS_LAS_PESTANAS.filter(
    (p) => !p.requiereColores || tema.permiteCambiarColores,
  );
  const pestanaActiva: Pestana = pestanasDisponibles.some((p) => p.id === pestana)
    ? pestana
    : (pestanasDisponibles[0]?.id ?? "botones");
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
    <div className="mx-auto flex h-full min-h-0 w-full max-w-3xl flex-1 flex-col gap-2.5 overflow-hidden sm:gap-3">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold text-alumno-texto sm:text-4xl">
          Preferencias
        </h1>
        <Link
          href="/hoy"
          className="boton-alumno inline-flex min-h-11 items-center gap-2 rounded-xl border-2 border-alumno-primario bg-alumno-superficie px-3 text-base font-bold text-alumno-primario transition hover:bg-alumno-superficie-hecha"
        >
          <IconoAccion nombre="volver" /> Volver a hoy
        </Link>
      </header>

      <div
        aria-label="Secciones de preferencias"
        className={`grid shrink-0 gap-1.5 rounded-2xl bg-alumno-lateral p-1.5 ${
          pestanasDisponibles.length === 4 ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-2"
        }`}
        role="tablist"
      >
        {pestanasDisponibles.map((item) => {
          const activa = pestanaActiva === item.id;
          return (
            <button
              key={item.id}
              aria-controls={`panel-${item.id}`}
              aria-selected={activa}
              className={`flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-bold transition focus:outline-none focus:ring-4 focus:ring-alumno-primario/20 sm:min-h-12 sm:text-base ${
                activa
                  ? "bg-alumno-primario text-alumno-sobre-primario"
                  : "text-alumno-texto-secundario hover:bg-alumno-superficie-hecha"
              }`}
              id={`tab-${item.id}`}
              onClick={() => setPestana(item.id)}
              role="tab"
              type="button"
            >
              <IconoAccion nombre={item.icono} />
              <span className="truncate">{item.nombre}</span>
            </button>
          );
        })}
      </div>

      <div className="min-h-0 flex-1 overflow-hidden">
        {pestanaActiva === "colores" && tema.permiteCambiarColores && (
          <section
            aria-labelledby="tab-colores"
            className="grid h-full min-h-0 grid-cols-1 grid-rows-4 gap-2 sm:grid-cols-2 sm:grid-rows-2 sm:gap-3"
            id="panel-colores"
            role="tabpanel"
          >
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
                  className={`flex h-full min-h-0 min-w-0 flex-col justify-center gap-1 rounded-2xl border-4 p-2.5 text-left transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-alumno-primario sm:gap-2 sm:p-4 ${
                    elegida
                      ? "border-alumno-primario bg-alumno-primario text-alumno-sobre-primario"
                      : "border-alumno-borde-campo bg-alumno-superficie text-alumno-texto hover:bg-alumno-superficie-hecha"
                  }`}
                >
                  <TemaProvider
                    configuracion={{ paletaColor: p.id }}
                    soloVistaPrevia
                  >
                    <span className="hidden items-center gap-2 rounded-xl bg-alumno-fondo p-2 sm:flex">
                      <span className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border-2 border-alumno-primario bg-alumno-superficie px-2 py-1.5">
                        <span
                          aria-hidden="true"
                          className="h-4 w-4 shrink-0 rounded bg-alumno-lateral"
                        />
                        <span className="min-w-0 flex-1 truncate text-sm font-bold text-alumno-texto">
                          Agenda
                        </span>
                        <span className="rounded bg-alumno-primario px-1.5 text-xs text-alumno-sobre-primario">
                          ▶
                        </span>
                      </span>
                    </span>
                  </TemaProvider>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-base font-bold sm:text-xl">
                      {p.nombre}
                    </span>
                    {elegida && (
                      <span className="text-xs font-bold sm:text-base">
                        ✓ Elegido
                      </span>
                    )}
                  </div>
                  <span
                    className={`text-xs sm:text-base ${
                      elegida ? "" : "text-alumno-texto-suave"
                    }`}
                  >
                    {p.detalle}
                  </span>
                </button>
              );
            })}
          </section>
        )}

        {pestanaActiva === "letra" && tema.permiteCambiarColores && (
          <section
            aria-labelledby="tab-letra"
            className="grid h-full min-h-0 grid-cols-1 grid-rows-3 gap-2 sm:grid-cols-3 sm:grid-rows-1 sm:gap-3"
            id="panel-letra"
            role="tabpanel"
          >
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
                  className={`flex h-full min-h-0 min-w-0 flex-col items-center justify-center gap-1 rounded-2xl border-4 p-3 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-alumno-primario sm:gap-2 sm:p-4 ${
                    elegida
                      ? "border-alumno-primario bg-alumno-primario text-alumno-sobre-primario"
                      : "border-alumno-borde-campo bg-alumno-superficie text-alumno-texto hover:bg-alumno-superficie-hecha"
                  }`}
                >
                  <span className={`${l.muestra} font-bold`}>Aa</span>
                  <span className="text-lg font-bold">{l.nombre}</span>
                  <span
                    className={`text-sm sm:text-base ${
                      elegida ? "" : "text-alumno-texto-suave"
                    }`}
                  >
                    {l.porcentaje}
                  </span>
                  {elegida && (
                    <span className="text-sm font-bold">✓ Seleccionado</span>
                  )}
                </button>
              );
            })}
          </section>
        )}

        {pestanaActiva === "botones" && (
          <div
            aria-labelledby="tab-botones"
            className="flex h-full min-h-0 flex-col justify-center overflow-hidden"
            id="panel-botones"
            role="tabpanel"
          >
            <PreferenciasBotones />
          </div>
        )}

        {pestanaActiva === "reloj" && (
          <section
            aria-labelledby="tab-reloj"
            className="flex h-full min-h-0 flex-col justify-center gap-3 overflow-hidden"
            id="panel-reloj"
            role="tabpanel"
          >
            <p className="text-center text-base text-alumno-texto-suave sm:text-lg">
              ¿Quieres ver cuánto tiempo te queda en cada actividad?
            </p>
            <div className="grid min-h-0 flex-1 max-h-64 grid-cols-1 grid-rows-2 gap-2.5 sm:grid-cols-2 sm:grid-rows-1 sm:gap-3">
              {(
                [
                  { valor: true, nombre: "Sí, quiero verla" },
                  { valor: false, nombre: "No, sin cuenta atrás" },
                ] as const
              ).map((opcion) => {
                const elegida = tema.mostrarCuentaAtras === opcion.valor;
                return (
                  <button
                    key={String(opcion.valor)}
                    type="button"
                    aria-pressed={elegida}
                    disabled={relojPendiente}
                    onClick={() => {
                      if (!elegida) void cambiarReloj(opcion.valor);
                    }}
                    className={`flex h-full min-h-0 min-w-0 flex-col items-center justify-center gap-1.5 rounded-2xl border-4 p-3 text-lg font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-alumno-primario disabled:cursor-wait sm:gap-2 sm:p-4 sm:text-xl ${
                      elegida
                        ? "border-alumno-primario bg-alumno-primario text-alumno-sobre-primario"
                        : "border-alumno-borde-campo bg-alumno-superficie text-alumno-texto hover:bg-alumno-superficie-hecha"
                    }`}
                  >
                    <IconoAccion nombre={opcion.valor ? "reloj" : "cerrar"} />
                    <span>{opcion.nombre}</span>
                    {elegida && <span className="text-sm sm:text-base">✓ Seleccionado</span>}
                  </button>
                );
              })}
            </div>
            <p
              role="status"
              aria-live="polite"
              className="min-h-6 text-center text-base font-bold text-alumno-texto sm:text-lg"
            >
              {mensajeReloj}
            </p>
          </section>
        )}
      </div>

      {tema.permiteCambiarColores && (pestanaActiva === "colores" || pestanaActiva === "letra") && (
        <footer className="flex shrink-0 flex-wrap items-center justify-end gap-3 pt-1">
          <p role="status" aria-live="polite" className="text-base font-bold sm:text-lg">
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
            className="boton-alumno flex min-h-12 items-center gap-2 rounded-2xl bg-alumno-primario px-6 text-lg font-bold text-alumno-sobre-primario hover:bg-alumno-primario-hover disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-14 sm:px-8 sm:text-xl"
          >
            <IconoAccion nombre="guardar" />
            {estado === "guardando" ? "Guardando…" : "Guardar"}
          </button>
        </footer>
      )}
    </div>
  );
}
