"use client";

import { useRef, useState, type FormEvent } from "react";
import { ConvexError } from "convex/values";
import { useAction, useMutation, useQuery } from "convex/react";
import Image from "next/image";
import { api } from "convex/_generated/api";
import type { Id } from "convex/_generated/dataModel";
import ResultadosArasaac, { type PictogramaArasaac } from "@/components/ResultadosArasaac";
import IconoAccion from "@/components/IconoAccion";
import { hoyEnMadrid } from "@/components/panel/fechas";
import { DURACION_TAREA_PROPIA, MAX_TITULO_TAREA } from "@/lib/tareaPropia";
import { fechaHoraTareaEnMadrid, urlPictograma } from "./horario";
import { sugerirPictogramas } from "./sugerirPictogramas";
import PaginacionAlumno from "./PaginacionAlumno";
import { useGridPageSize } from "./useGridPageSize";

type Paso = "datos" | "pictograma";
type Fuente = "catalogo" | "arasaac";

export default function NuevaTarea({
  fechaInicial,
  onCreada,
  onCancelar,
}: {
  fechaInicial: string;
  onCreada: (fecha: string, hora: string) => void;
  onCancelar: () => void;
}) {
  const pictogramas = useQuery(api.tareasAlumno.catalogo, {});
  const importar = useAction(api.imagenes.importarPictograma);
  const crear = useMutation(api.tareasAlumno.crear);
  const hoy = hoyEnMadrid();
  const [paso, setPaso] = useState<Paso>("datos");
  const [fuente, setFuente] = useState<Fuente>("catalogo");
  const [titulo, setTitulo] = useState("");
  const [fecha, setFecha] = useState(fechaInicial < hoy ? hoy : fechaInicial);
  const [hora, setHora] = useState("");
  const [imagenId, setImagenId] = useState<Id<"imagenes">>();
  const [externo, setExterno] = useState<PictogramaArasaac>();
  const [busqueda, setBusqueda] = useState<string>();
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const [verCatalogo, setVerCatalogo] = useState(false);
  const [pagina, setPagina] = useState(0);

  const gridContainerRef = useRef<HTMLDivElement>(null);
  const { cols, rows, pageSize } = useGridPageSize(gridContainerRef, {
    minCellWidthRem: 8.5,
    minCellHeightRem: 6,
    gapPx: 8,
    minCols: 2,
    maxCols: 4,
    minRows: 1,
    maxRows: 3,
    defaultCols: 2,
    defaultRows: 2,
  });

  const elegidoLocal = pictogramas?.find((pictograma) => pictograma.id === imagenId);
  const elegidoResumen = externo
    ? { nombre: externo.nombre, arasaacId: externo.arasaacId }
    : elegidoLocal
      ? { nombre: elegidoLocal.nombre, arasaacId: elegidoLocal.arasaacId }
      : null;

  const sugerencias = sugerirPictogramas(pictogramas ?? [], titulo);
  const mostrandoCatalogo =
    verCatalogo || (pictogramas !== undefined && sugerencias.length === 0);
  const resultados = mostrandoCatalogo ? (pictogramas ?? []) : sugerencias;
  const totalPaginas = Math.max(1, Math.ceil(resultados.length / pageSize));
  const paginaActual = Math.min(pagina, totalPaginas - 1);
  const opcionesPagina = resultados.slice(
    paginaActual * pageSize,
    (paginaActual + 1) * pageSize,
  );

  function irAPictograma() {
    setError("");
    if (!titulo.trim()) {
      setError("Escribe el título de la tarea.");
      return;
    }
    const fInicioProgramada = fechaHoraTareaEnMadrid(fecha, hora);
    if (fInicioProgramada === null || fInicioProgramada <= Date.now()) {
      setError(
        "Elige una fecha y una hora futuras. Si coincide con un cambio de hora, elige otra hora.",
      );
      return;
    }
    setPagina(0);
    setPaso("pictograma");
  }

  async function guardar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (guardando) return;
    if (paso === "datos") {
      irAPictograma();
      return;
    }

    setError("");
    const fInicioProgramada = fechaHoraTareaEnMadrid(fecha, hora);
    if (fInicioProgramada === null || fInicioProgramada <= Date.now()) {
      setError(
        "Elige una fecha y una hora futuras. Si coincide con un cambio de hora, elige otra hora.",
      );
      setPaso("datos");
      return;
    }
    if ((!imagenId && !externo) || !titulo.trim()) {
      setError("Escribe el título y elige un pictograma.");
      return;
    }

    setGuardando(true);
    try {
      const imagenElegida = externo
        ? (await importar({ arasaacId: externo.arasaacId }))._id
        : imagenId!;
      await crear({ titulo, imagenId: imagenElegida, fInicioProgramada });
      onCreada(fecha, hora);
    } catch (fallo) {
      setError(
        fallo instanceof ConvexError && typeof fallo.data === "string"
          ? fallo.data
          : "No se pudo guardar la tarea. Inténtalo de nuevo.",
      );
      setGuardando(false);
    }
  }

  return (
    <form
      onSubmit={guardar}
      aria-label="Nueva tarea"
      className="mx-auto flex h-full min-h-0 w-full max-w-3xl flex-col gap-2.5 overflow-hidden rounded-2xl border-2 border-alumno-borde-campo bg-alumno-superficie p-3 text-alumno-texto sm:gap-3 sm:p-5"
    >
      <header className="flex shrink-0 items-center justify-between gap-3">
        <h2 className="text-xl font-bold sm:text-2xl">Nueva tarea</h2>
        <span className="rounded-xl bg-alumno-acento/20 px-3 py-1 text-sm font-bold text-alumno-texto sm:text-base">
          {paso === "datos" ? "Paso 1 de 2" : "Paso 2 de 2"}
        </span>
      </header>

      {paso === "datos" ? (
        <fieldset
          disabled={guardando}
          className="flex min-h-0 flex-1 flex-col justify-center gap-3 sm:gap-4"
        >
          <label className="grid gap-1.5 text-base font-bold sm:text-xl">
            Título
            <input
              required
              maxLength={MAX_TITULO_TAREA}
              placeholder="Por ejemplo: Leer un cuento"
              value={titulo}
              onChange={(event) => {
                setTitulo(event.target.value);
                setVerCatalogo(false);
                setPagina(0);
              }}
              className="min-h-12 rounded-xl border-2 border-alumno-borde-campo bg-alumno-fondo px-3 text-base font-normal sm:min-h-14 sm:text-xl"
            />
          </label>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="grid gap-1.5 text-base font-bold sm:text-xl">
              Fecha
              <input
                type="date"
                required
                min={hoy}
                value={fecha}
                onChange={(event) => setFecha(event.target.value)}
                className="min-h-12 rounded-xl border-2 border-alumno-borde-campo bg-alumno-fondo px-3 text-base font-normal sm:min-h-14 sm:text-xl"
              />
            </label>
            <label className="grid gap-1.5 text-base font-bold sm:text-xl">
              Hora
              <input
                type="time"
                required
                value={hora}
                aria-describedby="duracion-tarea"
                onChange={(event) => setHora(event.target.value)}
                className="min-h-12 rounded-xl border-2 border-alumno-borde-campo bg-alumno-fondo px-3 text-base font-normal sm:min-h-14 sm:text-xl"
              />
            </label>
          </div>

          <p id="duracion-tarea" className="text-sm text-alumno-texto-suave sm:text-base">
            La tarea dura {DURACION_TAREA_PROPIA} minutos. Hora de Madrid.
          </p>
        </fieldset>
      ) : (
        <fieldset
          disabled={guardando}
          className="flex min-h-0 flex-1 flex-col gap-2 overflow-hidden"
        >
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
            <legend className="text-base font-bold sm:text-lg">
              Elige un pictograma
            </legend>
            <div className="flex gap-1.5 rounded-xl bg-alumno-lateral p-1" role="group" aria-label="Origen del pictograma">
              <button
                type="button"
                aria-pressed={fuente === "catalogo"}
                onClick={() => setFuente("catalogo")}
                className={`min-h-10 rounded-lg px-3 text-xs font-bold sm:text-sm ${
                  fuente === "catalogo"
                    ? "bg-alumno-primario text-alumno-sobre-primario"
                    : "text-alumno-texto-secundario"
                }`}
              >
                Guardados
              </button>
              <button
                type="button"
                aria-pressed={fuente === "arasaac"}
                onClick={() => setFuente("arasaac")}
                className={`min-h-10 rounded-lg px-3 text-xs font-bold sm:text-sm ${
                  fuente === "arasaac"
                    ? "bg-alumno-primario text-alumno-sobre-primario"
                    : "text-alumno-texto-secundario"
                }`}
              >
                Buscar ARASAAC
              </button>
            </div>
          </div>

          {elegidoResumen && (
            <div
              role="status"
              className="flex shrink-0 items-center gap-2 rounded-xl border-2 border-alumno-primario bg-alumno-fondo px-3 py-1"
            >
              <Image
                src={urlPictograma(elegidoResumen.arasaacId)}
                alt=""
                width={32}
                height={32}
                className="size-8 shrink-0 rounded bg-white object-contain p-0.5"
                unoptimized
              />
              <p className="min-w-0 flex-1 truncate text-sm font-bold text-alumno-texto sm:text-base">
                Pictograma elegido: {elegidoResumen.nombre}
              </p>
              <span aria-hidden="true" className="font-bold text-alumno-primario">
                ✓
              </span>
            </div>
          )}

          {fuente === "arasaac" ? (
            <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-hidden">
              <label className="grid shrink-0 gap-1 text-sm font-bold sm:text-base">
                Palabra para buscar
                <input
                  type="search"
                  maxLength={100}
                  value={busqueda ?? titulo}
                  onChange={(event) => setBusqueda(event.target.value)}
                  className="min-h-11 rounded-xl border-2 border-alumno-borde-campo bg-alumno-fondo px-3 text-base font-normal"
                />
              </label>
              <ResultadosArasaac
                texto={busqueda ?? titulo}
                alumno
                seleccionado={externo?.arasaacId}
                onElegir={(pictograma) => {
                  setExterno(pictograma);
                  setImagenId(undefined);
                }}
              />
            </div>
          ) : (
            <>
              {!!pictogramas?.length && sugerencias.length > 0 && (
                <button
                  type="button"
                  aria-expanded={mostrandoCatalogo}
                  className="inline-flex min-h-10 w-fit shrink-0 items-center gap-2 rounded-xl border-2 border-alumno-primario px-3 text-sm font-bold text-alumno-primario"
                  onClick={() => {
                    setVerCatalogo((v) => !v);
                    setPagina(0);
                  }}
                >
                  <IconoAccion nombre="buscar" />
                  {mostrandoCatalogo ? "Ver sugerencias" : "Ver todos los pictogramas"}
                </button>
              )}

              {pictogramas === undefined ? (
                <p
                  role="status"
                  className="flex min-h-0 flex-1 items-center justify-center text-lg text-alumno-texto-suave"
                >
                  Cargando pictogramas…
                </p>
              ) : pictogramas.length === 0 ? (
                <p className="flex min-h-0 flex-1 items-center justify-center text-lg text-alumno-texto-suave">
                  No hay pictogramas guardados.
                </p>
              ) : (
                <>
                  <div
                    ref={gridContainerRef}
                    className="min-h-0 flex-1 overflow-hidden p-0.5"
                  >
                    <div
                      className="grid h-full gap-2"
                      style={{
                        gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
                        gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`,
                      }}
                    >
                      {opcionesPagina.map((pictograma) => {
                        const seleccionado = imagenId === pictograma.id;
                        return (
                          <label
                            key={pictograma.id}
                            className={`relative flex min-h-0 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl p-2 text-center transition focus-within:ring-4 focus-within:ring-alumno-primario/30 ${
                              seleccionado
                                ? "border-4 border-alumno-primario bg-alumno-primario text-alumno-sobre-primario"
                                : "border-2 border-alumno-borde-campo bg-alumno-fondo text-alumno-texto hover:border-alumno-primario"
                            }`}
                          >
                            <input
                              type="radio"
                              name="pictograma"
                              checked={seleccionado}
                              onChange={() => {
                                setImagenId(pictograma.id);
                                setExterno(undefined);
                              }}
                              className="sr-only"
                            />
                            {seleccionado && (
                              <span
                                aria-hidden="true"
                                className="absolute right-1.5 top-1 text-sm font-extrabold"
                              >
                                ✓
                              </span>
                            )}
                            <Image
                              src={urlPictograma(pictograma.arasaacId)}
                              alt=""
                              width={56}
                              height={56}
                              className="size-11 shrink-0 rounded-lg bg-white object-contain p-0.5 sm:size-14"
                              unoptimized
                            />
                            <span className="line-clamp-2 w-full break-words text-xs font-bold leading-tight sm:text-sm">
                              {pictograma.nombre}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  <PaginacionAlumno
                    pagina={paginaActual}
                    totalPaginas={totalPaginas}
                    onCambiar={setPagina}
                    etiqueta="Páginas de pictogramas"
                  />
                </>
              )}
            </>
          )}
        </fieldset>
      )}

      {error && (
        <p
          role="alert"
          className="shrink-0 rounded-xl bg-alerta-suave px-3 py-2 text-sm font-bold text-alerta sm:text-base"
        >
          {error}
        </p>
      )}

      <footer className="flex shrink-0 flex-wrap items-center justify-between gap-2 pt-1">
        {paso === "datos" ? (
          <>
            <button
              type="button"
              disabled={guardando}
              onClick={onCancelar}
              className="boton-alumno inline-flex min-h-12 items-center gap-2 rounded-xl border-2 border-alumno-borde-campo px-4 text-base font-bold text-alumno-texto hover:border-alumno-primario sm:min-h-14"
            >
              <IconoAccion nombre="cerrar" /> Cancelar
            </button>
            <button
              type="submit"
              disabled={guardando}
              className="boton-alumno inline-flex min-h-12 items-center gap-2 rounded-xl bg-alumno-primario px-5 text-base font-bold text-alumno-sobre-primario hover:bg-alumno-primario-hover disabled:opacity-50 sm:min-h-14 sm:text-lg"
            >
              Siguiente <IconoAccion nombre="continuar" />
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              disabled={guardando}
              onClick={() => {
                setError("");
                setPaso("datos");
              }}
              className="boton-alumno inline-flex min-h-12 items-center gap-2 rounded-xl border-2 border-alumno-borde-campo px-4 text-base font-bold text-alumno-texto hover:border-alumno-primario sm:min-h-14"
            >
              <IconoAccion nombre="volver" /> Atrás
            </button>
            <button
              type="submit"
              disabled={guardando || (!imagenId && !externo)}
              className="boton-alumno inline-flex min-h-12 items-center gap-2 rounded-xl bg-alumno-primario px-5 text-base font-bold text-alumno-sobre-primario hover:bg-alumno-primario-hover disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-14 sm:text-lg"
            >
              <IconoAccion nombre="guardar" />
              {guardando ? "Guardando…" : "Guardar tarea"}
            </button>
          </>
        )}
      </footer>
    </form>
  );
}
