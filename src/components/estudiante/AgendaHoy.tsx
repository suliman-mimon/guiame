"use client";

import { useRouter } from "next/navigation";
import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { useEffect, useMemo, useState } from "react";
import { api } from "convex/_generated/api";
import type { Id } from "convex/_generated/dataModel";
import IconoAccion from "@/components/IconoAccion";
import CuentaAtras from "./CuentaAtras";
import CelebrationOverlay from "@/components/estudiante/CelebrationOverlay";
import NuevaTarea from "@/components/estudiante/NuevaTarea";
import { usePictogramas } from "@/components/estudiante/pictogramas";
import { useTema } from "@/components/TemaProvider";

type Activity = {
  id: Id<"realizaciones">;
  startTime: string;
  finPrevisto: number;
  title: string;
  completionText: string;
  status: "pending" | "in_progress" | "completed";
  imagenId: Id<"imagenes">;
};

type Period = "morning" | "afternoon";

type Celebration = {
  completionText: string;
  next: Activity | null;
};

const fechaHoraMadrid = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Madrid",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

function parteNumerica(
  parts: Intl.DateTimeFormatPart[],
  type: Intl.DateTimeFormatPartTypes,
) {
  const value = parts.find((part) => part.type === type)?.value;
  if (value === undefined) {
    throw new Error(`No se pudo calcular la fecha local (${type})`);
  }
  return Number(value);
}

function inicioDiaMadrid(fecha: string) {
  const [year, month, day] = fecha.split("-").map(Number);
  if (
    year === undefined ||
    month === undefined ||
    day === undefined ||
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day)
  ) {
    throw new Error(`La fecha no es válida: ${fecha}`);
  }

  const utcMidnight = Date.UTC(year, month - 1, day);
  const parts = fechaHoraMadrid.formatToParts(new Date(utcMidnight));
  const localAsUtc = Date.UTC(
    parteNumerica(parts, "year"),
    parteNumerica(parts, "month") - 1,
    parteNumerica(parts, "day"),
    parteNumerica(parts, "hour"),
    parteNumerica(parts, "minute"),
    parteNumerica(parts, "second"),
  );
  return utcMidnight - (localAsUtc - utcMidnight);
}

function cambiarDia(fecha: string, dias: number) {
  const [year, month, day] = fecha.split("-").map(Number);
  if (year === undefined || month === undefined || day === undefined) {
    throw new Error(`La fecha no es válida: ${fecha}`);
  }
  return new Date(Date.UTC(year, month - 1, day + dias))
    .toISOString()
    .slice(0, 10);
}

function formatDate(fecha: string) {
  const [year, month, day] = fecha.split("-").map(Number);
  if (year === undefined || month === undefined || day === undefined) {
    throw new Error(`La fecha no es válida: ${fecha}`);
  }
  const formatted = new Intl.DateTimeFormat("es-ES", {
    timeZone: "Europe/Madrid",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(Date.UTC(year, month - 1, day, 12)));
  return `${formatted.charAt(0).toLocaleUpperCase("es-ES")}${formatted.slice(1)}`;
}

function formatTime(timestamp: number) {
  return new Intl.DateTimeFormat("es-ES", {
    timeZone: "Europe/Madrid",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(timestamp));
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "No se pudo guardar el cambio.";
}

export default function AgendaHoy({
  fechaInicial,
  completedId,
}: {
  fechaInicial: string;
  completedId: string | null;
}) {
  const router = useRouter();
  const { isAuthenticated, isLoading: isAuthLoading } = useConvexAuth();
  const [fecha, setFecha] = useState(fechaInicial);
  const { inicio, fin } = useMemo(() => {
    const inicio = inicioDiaMadrid(fecha);
    const fechaSiguiente = cambiarDia(fecha, 1);
    return { inicio, fin: inicioDiaMadrid(fechaSiguiente) };
  }, [fecha]);
  const agenda = useQuery(
    api.realizaciones.miAgenda,
    isAuthenticated ? { inicio, fin } : "skip",
  );
  const configuracion = useQuery(
    api.configuracionesVisuales.miConfiguracion,
    isAuthenticated ? {} : "skip",
  );
  const [mostrarNuevaTarea, setMostrarNuevaTarea] = useState(false);
  const startMutation = useMutation(api.realizaciones.empezar);
  const [period, setPeriod] = useState<Period>(() =>
    formatTime(Date.now()) >= "14:00" ? "afternoon" : "morning",
  );
  const tema = useTema();
  const [celebration, setCelebration] = useState<Celebration | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const serverActivities = useMemo<Activity[]>(
    () =>
      (agenda ?? []).map((activity) => ({
        id: activity.realizacionId,
        startTime: formatTime(activity.fInicioProgramada),
        finPrevisto: activity.fFinProgramada,
        title: activity.titulo,
        completionText: `la actividad «${activity.titulo}»`,
        imagenId: activity.imagenId,
        status:
          activity.hFinReal !== undefined
            ? "completed"
            : activity.hInicioReal !== undefined
              ? "in_progress"
              : "pending",
      })),
    [agenda],
  );
  const activities = serverActivities;
  const orderedActivities = useMemo(
    () => [...activities].sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [activities],
  );
  const visibleActivities = orderedActivities.filter((activity) =>
    period === "morning"
      ? activity.startTime < "14:00"
      : activity.startTime >= "14:00",
  );
  const pictogramas = usePictogramas(orderedActivities.map((a) => a.imagenId));
  const mainActivity =
    visibleActivities.find((activity) => activity.status === "in_progress") ??
    visibleActivities.find((activity) => activity.status === "pending");
  const followingActivity = mainActivity
    ? visibleActivities
        .slice(visibleActivities.indexOf(mainActivity) + 1)
        .find((activity) => activity.status === "pending")
    : undefined;
  const mainPictogram = mainActivity
    ? pictogramas.get(mainActivity.imagenId)
    : undefined;
  const followingPictogram = followingActivity
    ? pictogramas.get(followingActivity.imagenId)
    : undefined;

  useEffect(() => {
    if (
      completedId === null ||
      isAuthLoading ||
      agenda === undefined
    ) {
      return;
    }

    const completedActivity = activities.find(
      (activity) => activity.id === completedId,
    );
    if (completedActivity?.status !== "completed") return;

    const completedIndex = orderedActivities.findIndex(
      (activity) => activity.id === completedActivity.id,
    );
    const nextActivity =
      orderedActivities
        .slice(completedIndex + 1)
        .find((activity) => activity.status === "pending") ?? null;

    setCelebration({
      completionText: completedActivity.completionText,
      next: nextActivity,
    });
    router.replace("/hoy");
  }, [
    activities,
    agenda,
    completedId,
    isAuthLoading,
    orderedActivities,
    router,
  ]);

  async function startActivity(id: Id<"realizaciones">) {
    const currentActivity = activities.find(
      (activity) => activity.status === "in_progress",
    );
    const nextActivity = orderedActivities.find(
      (activity) => activity.status === "pending",
    );

    if (currentActivity || nextActivity?.id !== id) {
      return;
    }

    const activity = orderedActivities.find((item) => item.id === id);
    if (activity === undefined) return;

    setPendingId(id);
    setActionError(null);
    try {
      await startMutation({ realizacionId: id });
      router.push(`/hoy/actividad/${id}/paso/1`);
    } catch (error) {
      setActionError(getErrorMessage(error));
    } finally {
      setPendingId(null);
    }
  }

  if (
    isAuthLoading ||
    (isAuthenticated && agenda === undefined)
  ) {
    return (
      <p className="flex-1 py-6 text-center text-lg text-alumno-texto-suave" role="status">
        Cargando las actividades…
      </p>
    );
  }

  if (!isAuthenticated) {
    return (
      <p className="flex-1 py-6 text-center text-lg text-alumno-texto-suave" role="alert">
        Inicia sesión con una cuenta de estudiante para ver tus actividades.
      </p>
    );
  }

  if (configuracion?.permiteCrearTareas && mostrarNuevaTarea) {
    return (
      <div className="min-h-0 flex-1 overflow-hidden p-0.5">
        <NuevaTarea
          fechaInicial={fecha}
          onCancelar={() => setMostrarNuevaTarea(false)}
          onCreada={(dia, hora) => {
            setFecha(dia);
            setPeriod(hora < "14:00" ? "morning" : "afternoon");
            setMostrarNuevaTarea(false);
          }}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto flex min-h-0 w-full max-w-4xl flex-1 flex-col">
      {configuracion?.permiteCrearTareas && (
        <button
          className="boton-alumno mb-2 flex min-h-12 shrink-0 items-center gap-2 self-end rounded-xl border-2 border-alumno-borde-campo bg-alumno-superficie px-4 font-bold text-alumno-texto transition hover:border-alumno-primario focus:outline-none focus:ring-4 focus:ring-alumno-primario/20"
          onClick={() => setMostrarNuevaTarea(true)}
          type="button"
        >
          <IconoAccion nombre="crear" /> Añadir tarea
        </button>
      )}
      <div className="mb-2 flex shrink-0 items-center justify-between gap-3">
        <button
          aria-label="Ver el día anterior"
          className="boton-alumno flex h-12 w-12 items-center justify-center rounded-xl border-2 border-alumno-borde bg-alumno-superficie text-alumno-primario transition hover:border-alumno-primario focus:outline-none focus:ring-4 focus:ring-alumno-primario/20"
          onClick={() => setFecha((current) => cambiarDia(current, -1))}
          type="button"
        >
          <svg
            aria-hidden="true"
            className="h-6 w-6"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            viewBox="0 0 24 24"
          >
            <path d="m15 18-6-6 6-6" />
          </svg>
        </button>
        <p aria-live="polite" className="text-center text-lg font-bold text-alumno-texto">
          {formatDate(fecha)}
        </p>
        <button
          aria-label="Ver el día siguiente"
          className="boton-alumno flex h-12 w-12 items-center justify-center rounded-xl border-2 border-alumno-borde bg-alumno-superficie text-alumno-primario transition hover:border-alumno-primario focus:outline-none focus:ring-4 focus:ring-alumno-primario/20"
          onClick={() => setFecha((current) => cambiarDia(current, 1))}
          type="button"
        >
          <svg
            aria-hidden="true"
            className="h-6 w-6"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            viewBox="0 0 24 24"
          >
            <path d="m9 18 6-6-6-6" />
          </svg>
        </button>
      </div>
      {actionError && (
        <p
          className="mb-2 shrink-0 rounded-xl bg-alerta-suave px-4 py-2 text-center font-semibold text-alerta"
          role="alert"
        >
          {actionError}
        </p>
      )}
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-2 overflow-hidden py-1 sm:gap-3">
        {mainActivity ? (
          <>
            <section
              aria-labelledby="actividad-principal"
              className="w-full max-w-3xl shrink rounded-3xl border-2 border-alumno-primario bg-alumno-superficie p-3 text-center shadow-sm sm:p-5"
            >
              <p className="inline-flex rounded-full bg-alumno-acento px-4 py-0.5 text-sm font-bold text-alumno-sobre-acento sm:py-1 sm:text-base">
                {mainActivity.status === "in_progress"
                  ? "Ahora"
                  : "Tu próxima actividad"}
              </p>
              <div className="mt-2 flex flex-col items-center gap-2 sm:mt-3 sm:flex-row sm:justify-center sm:gap-6">
                {tema.mostrarPictograma && (
                  mainPictogram ? (
                    <img
                      alt=""
                      className="size-24 max-h-[22dvh] shrink-0 rounded-2xl bg-white object-contain p-1.5 sm:size-36 lg:size-44"
                      height={176}
                      src={mainPictogram.url}
                      width={176}
                    />
                  ) : (
                    <span
                      aria-hidden="true"
                      className="flex size-24 max-h-[22dvh] shrink-0 items-center justify-center rounded-2xl bg-alumno-superficie-hecha sm:size-36 lg:size-44"
                    >
                      <IconoAccion nombre="tarea" />
                    </span>
                  )
                )}
                <div className="min-w-0">
                  <h2
                    id="actividad-principal"
                    className={`line-clamp-2 break-words text-2xl font-bold text-alumno-texto sm:text-3xl lg:text-4xl ${
                      tema.mostrarTexto || !mainPictogram ? "" : "sr-only"
                    }`}
                  >
                    {mainActivity.title}
                  </h2>
                  <time
                    className="mt-1 block text-lg font-bold tabular-nums text-alumno-texto-suave sm:mt-2 sm:text-2xl"
                    dateTime={mainActivity.startTime}
                  >
                    <span className="sr-only">Hora prevista: </span>
                    {mainActivity.startTime}
                  </time>
                  {mainActivity.status === "in_progress" &&
                    tema.mostrarCuentaAtras && (
                      <div className="mt-2 text-base sm:text-lg">
                        <CuentaAtras fin={mainActivity.finPrevisto} />
                      </div>
                    )}
                </div>
              </div>
              {mainActivity.status === "in_progress" ? (
                <button
                  aria-label={`Continuar ${mainActivity.title}, paso 1`}
                  className="boton-alumno mx-auto mt-3 flex min-h-12 w-full max-w-md items-center justify-center gap-3 rounded-2xl bg-alumno-primario px-5 text-lg font-bold text-alumno-sobre-primario transition hover:bg-alumno-primario-hover focus:outline-none focus:ring-4 focus:ring-alumno-primario/20 sm:mt-4 sm:min-h-14 sm:text-xl"
                  onClick={() =>
                    router.push(
                      `/hoy/actividad/${mainActivity.id}/paso/1`,
                    )
                  }
                  type="button"
                >
                  <IconoAccion nombre="continuar" /> Continuar
                </button>
              ) : (
                <button
                  aria-label={`Empezar ${mainActivity.title}`}
                  className="boton-alumno mx-auto mt-3 flex min-h-12 w-full max-w-md items-center justify-center gap-3 rounded-2xl bg-alumno-primario px-5 text-lg font-bold text-alumno-sobre-primario transition hover:bg-alumno-primario-hover focus:outline-none focus:ring-4 focus:ring-alumno-primario/20 disabled:cursor-not-allowed disabled:opacity-50 sm:mt-4 sm:min-h-14 sm:text-xl"
                  disabled={pendingId === mainActivity.id}
                  onClick={() => startActivity(mainActivity.id)}
                  type="button"
                >
                  {pendingId === mainActivity.id ? "Guardando…" : "Empiezo"}
                  <IconoAccion nombre="video" />
                </button>
              )}
            </section>
            {followingActivity && (
              <section
                aria-label="Siguiente actividad"
                className="flex w-full max-w-3xl shrink-0 items-center gap-3 rounded-2xl border-2 border-alumno-borde bg-alumno-superficie px-3 py-2 sm:gap-4 sm:px-5 sm:py-3"
              >
                {tema.mostrarPictograma && (
                  followingPictogram ? (
                    <img
                      alt=""
                      className="size-12 shrink-0 rounded-xl bg-white object-contain p-1 sm:size-16"
                      height={64}
                      src={followingPictogram.url}
                      width={64}
                    />
                  ) : (
                    <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-alumno-superficie-hecha sm:size-16">
                      <IconoAccion nombre="tarea" />
                    </span>
                  )
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold uppercase tracking-wide text-alumno-texto-suave sm:text-sm">
                    Lo siguiente
                  </p>
                  <p
                    className={`truncate text-base font-bold text-alumno-texto sm:text-xl ${
                      tema.mostrarTexto || !followingPictogram ? "" : "sr-only"
                    }`}
                  >
                    {followingActivity.title}
                  </p>
                </div>
                <time
                  className="shrink-0 text-base font-bold tabular-nums text-alumno-texto sm:text-xl"
                  dateTime={followingActivity.startTime}
                >
                  <span className="sr-only">Hora prevista: </span>
                  {followingActivity.startTime}
                </time>
              </section>
            )}
          </>
        ) : (
          <p className="w-full rounded-2xl border-2 border-alumno-borde bg-alumno-superficie px-5 py-8 text-center text-lg text-alumno-texto-suave">
            {activities.length === 0
              ? "No tienes actividades asignadas para este día."
              : "¡Has terminado tus actividades por hoy!"}
          </p>
        )}
      </div>
      <footer className="flex shrink-0 flex-col gap-3 pt-2 sm:flex-row sm:items-end sm:justify-end">
        <div
          aria-label="Cambiar entre mañana y tarde"
          className="flex flex-wrap gap-1 rounded-2xl bg-alumno-lateral p-1.5"
          role="group"
        >
          <button
            aria-pressed={period === "morning"}
            className={`boton-alumno flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl px-2 text-sm font-bold transition focus:outline-none focus:ring-4 focus:ring-alumno-primario/20 sm:min-h-14 sm:min-w-40 sm:px-5 sm:text-lg ${
              period === "morning"
                ? "bg-alumno-primario text-alumno-sobre-primario"
                : "text-alumno-texto-secundario hover:bg-alumno-lateral"
            }`}
            onClick={() => setPeriod("morning")}
            type="button"
          >
            <span aria-hidden="true" className="text-2xl">
              ☀
            </span>
            Ver la mañana
          </button>
          <button
            aria-pressed={period === "afternoon"}
            className={`boton-alumno flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl px-2 text-sm font-bold transition focus:outline-none focus:ring-4 focus:ring-alumno-primario/20 sm:min-h-14 sm:min-w-40 sm:px-5 sm:text-lg ${
              period === "afternoon"
                ? "bg-alumno-primario text-alumno-sobre-primario"
                : "text-alumno-texto-secundario hover:bg-alumno-lateral"
            }`}
            onClick={() => setPeriod("afternoon")}
            type="button"
          >
            <span aria-hidden="true" className="text-2xl">
              ☾
            </span>
            Ver la tarde
          </button>
        </div>
      </footer>
      {celebration && (
        <CelebrationOverlay
          completionText={celebration.completionText}
          next={celebration.next}
          pictogramaSiguiente={
            celebration.next ? pictogramas.get(celebration.next.imagenId) : undefined
          }
          onStartNext={() => {
            if (!celebration.next) return;
            setPeriod(
              celebration.next.startTime < "14:00" ? "morning" : "afternoon",
            );
            startActivity(celebration.next.id);
            setCelebration(null);
          }}
          onDismiss={() => {
            setCelebration(null);
            router.replace("/hoy");
          }}
        />
      )}
    </div>
  );
}
