"use client";

import { useState, type FormEvent } from "react";
import { ConvexError } from "convex/values";
import { useAction, useMutation, useQuery } from "convex/react";
import ResultadosArasaac, { type PictogramaArasaac } from "@/components/ResultadosArasaac";
import IconoAccion from "@/components/IconoAccion";
import { sugerirPictogramas } from "./sugerirPictogramas";
import Image from "next/image";
import { api } from "convex/_generated/api";
import type { Id } from "convex/_generated/dataModel";
import { hoyEnMadrid } from "@/components/panel/fechas";
import { DURACION_TAREA_PROPIA, MAX_TITULO_TAREA } from "@/lib/tareaPropia";
import { fechaHoraTareaEnMadrid, urlPictograma } from "./horario";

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
  const [titulo, setTitulo] = useState("");
  const [fecha, setFecha] = useState(fechaInicial < hoy ? hoy : fechaInicial);
  const [hora, setHora] = useState("");
  const [imagenId, setImagenId] = useState<Id<"imagenes">>();
  const [externo, setExterno] = useState<PictogramaArasaac>();
  const [busqueda, setBusqueda] = useState<string>();
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const [verCatalogo, setVerCatalogo] = useState(false);
  const elegido = pictogramas?.find((pictograma) => pictograma.id === imagenId);
  const sugerencias = sugerirPictogramas(pictogramas ?? [], titulo);
  const resultados = verCatalogo ? pictogramas ?? [] : sugerencias;
  const opciones = elegido && !resultados.includes(elegido) ? [elegido, ...resultados] : resultados;

  async function guardar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (guardando) return;
    setError("");
    const fInicioProgramada = fechaHoraTareaEnMadrid(fecha, hora);
    if (fInicioProgramada === null || fInicioProgramada <= Date.now()) {
      setError(
        "Elige una fecha y una hora futuras. Si coincide con un cambio de hora, elige otra hora.",
      );
      return;
    }
    if ((!imagenId && !externo) || !titulo.trim()) {
      setError("Escribe el título y elige un pictograma.");
      return;
    }

    setGuardando(true);
    try {
      const imagenElegida = externo ? (await importar({ arasaacId: externo.arasaacId }))._id : imagenId!;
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
      className="mx-auto grid max-w-2xl gap-4 rounded-2xl border-2 border-alumno-borde-campo bg-alumno-superficie p-4 text-alumno-texto"
    >
      <h2 className="text-2xl font-bold">Nueva tarea</h2>
      <fieldset disabled={guardando} className="grid gap-4">
        <label className="grid gap-1 text-xl font-bold">
          Título
          <input
            required
            maxLength={MAX_TITULO_TAREA}
            value={titulo}
            onChange={(event) => { setTitulo(event.target.value); setVerCatalogo(false); }}
            className="min-h-16 rounded-lg border-2 border-alumno-borde-campo bg-alumno-fondo px-4 text-xl font-normal"
          />
        </label>
        <div className="flex flex-wrap gap-4">
          <label className="grid gap-1 text-xl font-bold">
            Fecha
            <input
              type="date"
              required
              min={hoy}
              value={fecha}
              onChange={(event) => setFecha(event.target.value)}
              className="min-h-16 rounded-lg border-2 border-alumno-borde-campo bg-alumno-fondo px-4 text-xl font-normal"
            />
          </label>
          <label className="grid gap-1 text-xl font-bold">
            Hora
            <input
              type="time"
              required
              value={hora}
              aria-describedby="duracion-tarea"
              onChange={(event) => setHora(event.target.value)}
              className="min-h-16 rounded-lg border-2 border-alumno-borde-campo bg-alumno-fondo px-4 text-xl font-normal"
            />
          </label>
        </div>
        <p id="duracion-tarea">
          La tarea dura {DURACION_TAREA_PROPIA} minutos. Hora de Madrid.
        </p>
        <fieldset className="grid gap-2">
          <legend className="mb-2 text-xl font-bold">Elige un pictograma</legend>
          {pictogramas === undefined && (
            <p role="status">Cargando pictogramas…</p>
          )}
          <label className="grid gap-1 font-bold">
            Palabra para buscar
            <input type="search" maxLength={100} value={busqueda ?? titulo}
              onChange={(event) => setBusqueda(event.target.value)}
              className="min-h-16 rounded-lg border-2 border-alumno-borde-campo bg-alumno-fondo px-4" />
          </label>
          <ResultadosArasaac texto={busqueda ?? titulo} alumno seleccionado={externo?.arasaacId}
            onElegir={(pictograma) => { setExterno(pictograma); setImagenId(undefined); }} />
          {externo && <p role="status">Pictograma elegido: {externo.nombre}</p>}
          {pictogramas?.length === 0 && <p>No hay pictogramas guardados.</p>}
          {!!pictogramas?.length && (
            <button type="button" aria-expanded={verCatalogo}
              className="boton-alumno flex min-h-16 w-fit items-center gap-2 rounded-xl border-2 border-alumno-primario px-4 text-xl font-bold text-alumno-primario"
              onClick={() => setVerCatalogo(!verCatalogo)}>
              <IconoAccion nombre="buscar" />
              {verCatalogo ? "Ver sugerencias" : "Ver todos los pictogramas"}
            </button>
          )}
          {!!pictogramas?.length && !verCatalogo && sugerencias.length === 0 && (
            <p role="status">No hay sugerencias. Puedes ver todos los pictogramas.</p>
          )}
          <div className="grid max-h-64 grid-cols-2 gap-2 overflow-y-auto p-1 sm:grid-cols-3">
            {opciones.map((pictograma) => (
              <label
                key={pictograma.id}
                className="flex min-h-20 cursor-pointer items-center gap-3 rounded-xl border-2 border-alumno-borde-campo p-2 text-lg font-bold has-[:checked]:border-alumno-primario has-[:checked]:bg-alumno-superficie-hecha"
              >
                <input
                  type="radio"
                  className="size-6 shrink-0 accent-alumno-primario"
                  name="pictograma"
                  checked={imagenId === pictograma.id}
                  onChange={() => { setImagenId(pictograma.id); setExterno(undefined); }}
                />
                <Image
                  src={urlPictograma(pictograma.arasaacId)}
                  alt=""
                  width={56}
                  height={56}
                  className="size-16 shrink-0 rounded bg-white object-contain"
                  unoptimized
                />
                {pictograma.nombre}
              </label>
            ))}
          </div>
        </fieldset>
      </fieldset>
      {error && (
        <p role="alert" className="font-bold text-alumno-texto">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        <button
          type="submit"
          disabled={guardando}
          className="boton-alumno flex min-h-16 items-center gap-2 rounded-xl bg-alumno-primario px-6 text-xl font-bold text-alumno-sobre-primario disabled:opacity-50"
        >
          <IconoAccion nombre="guardar" />
          {guardando ? "Guardando…" : "Guardar tarea"}
        </button>
        <button
          type="button"
          disabled={guardando}
          onClick={onCancelar}
          className="boton-alumno flex min-h-16 items-center gap-2 rounded-xl border-2 border-alumno-borde-campo px-6 text-xl font-bold"
        >
          <IconoAccion nombre="cerrar" /> Cancelar
        </button>
      </div>
    </form>
  );
}
