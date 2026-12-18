"use client";

import IconoAccion from "@/components/IconoAccion";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useMutation } from "convex/react";
import { api } from "convex/_generated/api";
import TemaProvider, {
  useTema,
  type ConfiguracionVisual,
} from "@/components/TemaProvider";

// GM-37 · «Mis colores» / «Preferencias» (HU-07): el alumno elige su paleta,
// su tamaño de letra (si el tutor le da permiso) y si quiere ver la cuenta
// atrás. Organizado en pestañas para evitar scroll en cualquier pantalla.

type Paleta = ConfiguracionVisual["paletaColor"];
type Letra = ConfiguracionVisual["escalaLetra"];
type Pestana = "colores" | "letra" | "reloj";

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

const PESTANAS: {
  id: Pestana;
  nombre: string;
  icono: "imagen" | "texto" | "reloj";
}[] = [
  { id: "colores", nombre: "Colores", icono: "imagen" },
  { id: "letra", nombre: "Letra", icono: "texto" },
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

  const hayCambios = paleta !== tema.paletaColor || letra !== tema.escalaLetra;
  const pestanaActiva: Pestana = tema.permiteCambiarColores ? pestana : "reloj";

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
    <div className="mx-auto flex h-full min-h-0 w-full max-w-3xl flex-1 flex-col gap-3 overflow-hidden">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold text-alumno-texto sm:text-4xl">
          Preferencias
        </h1>
        <Link
          href="/hoy"
          className="inline-flex min-h-11 items-center gap-2 rounded-xl border-2 border-alumno-borde-campo bg-alumno-superficie px-3 text-base font-bold text-alumno-primario transition hover:border-alumno-primario"
        >
          <IconoAccion nombre="volver" /> Volver a hoy
        </Link>
      </header>

      {tema.permiteCambiarColores && (
        <div
          aria-label="Secciones de preferencias"
          className="grid shrink-0 grid-cols-3 gap-2 rounded-2xl bg-alumno-lateral p-1.5"
          role="tablist"
        >
          {PESTANAS.map((item) => {
            const activa = pestanaActiva === item.id;
            return (
              <button
                key={item.id}
                aria-controls={`panel-${item.id}`}
                aria-selected={activa}
                className={`flex min-h-12 items-center justify-center gap-2 rounded-xl px-2 text-sm font-bold transition focus:outline-none focus:ring-4 focus:ring-alumno-primario/20 sm:text-base ${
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
      )}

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
                  className={`flex h-full min-h-0 min-w-0 flex-col justify-center gap-1.5 rounded-2xl border-4 p-3 text-left transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-alumno-primario sm:gap-2 sm:p-4 ${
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
                    <span className="text-lg font-bold sm:text-xl">
                      {p.nombre}
                    </span>
                    {elegida && (
                      <span className="text-sm font-bold sm:text-base">
                        ✓ Elegido
                      </span>
                    )}
                  </div>
                  <span
                    className={`text-sm sm:text-base ${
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

        {pestanaActiva === "reloj" && (
          <section
            aria-labelledby={tema.permiteCambiarColores ? "tab-reloj" : undefined}
            className="flex h-full min-h-0 flex-col items-center justify-center"
            id="panel-reloj"
            role={tema.permiteCambiarColores ? "tabpanel" : undefined}
          >
            <div className="w-full max-w-xl rounded-2xl border-2 border-alumno-borde-campo bg-alumno-superficie p-5">
              <label className="flex min-h-14 cursor-pointer flex-wrap items-center gap-3 text-lg font-bold text-alumno-texto sm:text-xl">
                <IconoAccion nombre="reloj" />
                Mostrar cuenta atrás
                <input
                  type="checkbox"
                  className="ms-auto size-7 accent-alumno-primario"
                  checked={tema.mostrarCuentaAtras}
                  disabled={relojPendiente}
                  onChange={(event) => void cambiarReloj(event.target.checked)}
                />
              </label>
              <p role="status" className="mt-2 min-h-6 text-sm text-alumno-texto-suave sm:text-base">
                {mensajeReloj}
              </p>
            </div>
          </section>
        )}
      </div>

      {tema.permiteCambiarColores && (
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
            className="flex min-h-12 items-center gap-2 rounded-2xl bg-alumno-primario px-6 text-lg font-bold text-alumno-sobre-primario hover:bg-alumno-primario-hover disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-14 sm:px-8 sm:text-xl"
          >
            <IconoAccion nombre="guardar" />
            {estado === "guardando" ? "Guardando…" : "Guardar"}
          </button>
        </footer>
      )}
    </div>
  );
}
