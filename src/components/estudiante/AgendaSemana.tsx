"use client";

import IconoAccion from "@/components/IconoAccion";
import { useTema } from "@/components/TemaProvider";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useConvexAuth, useQuery } from "convex/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "convex/_generated/api";
import type { Id } from "convex/_generated/dataModel";
import { usePictogramas } from "@/components/estudiante/pictogramas";
import PaginacionAlumno from "./PaginacionAlumno";
import { useGridPageSize } from "./useGridPageSize";

type WeekActivity = {
  id: Id<"realizaciones">;
  dayKey: string;
  startTimeSort: string;
  startTimeLabel: string;
  title: string;
  status: "pending" | "in_progress" | "completed";
  imagenId: Id<"imagenes">;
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

const DIAS_CORTOS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"] as const;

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

function obtenerLunesSemana(fecha: string) {
  const [year, month, day] = fecha.split("-").map(Number);
  if (year === undefined || month === undefined || day === undefined) {
    throw new Error(`La fecha no es válida: ${fecha}`);
  }
  const dayOfWeek = new Date(Date.UTC(year, month - 1, day, 12)).getUTCDay();
  const offsetToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  return cambiarDia(fecha, offsetToMonday);
}

function fechaClaveMadrid(timestamp: number) {
  const parts = fechaHoraMadrid.formatToParts(new Date(timestamp));
  const year = parteNumerica(parts, "year");
  const month = parteNumerica(parts, "month");
  const day = parteNumerica(parts, "day");
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function formatTime(timestamp: number) {
  const formatted = new Intl.DateTimeFormat("es-ES", {
    timeZone: "Europe/Madrid",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(timestamp));
  return {
    sort: formatted,
    label: formatted.startsWith("0") ? formatted.slice(1) : formatted,
  };
}

function getDayMeta(fecha: string) {
  const [year, month, day] = fecha.split("-").map(Number);
  if (year === undefined || month === undefined || day === undefined) {
    throw new Error(`La fecha no es válida: ${fecha}`);
  }
  const date = new Date(Date.UTC(year, month - 1, day, 12));
  const shortWeekday = DIAS_CORTOS[date.getUTCDay()] ?? "";
  const fullLabel = new Intl.DateTimeFormat("es-ES", {
    timeZone: "Europe/Madrid",
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(date);

  return {
    shortWeekday,
    dayNumber: day,
    fullLabel,
  };
}

function formatWeekRange(lunes: string, domingo: string) {
  const [y1, m1, d1] = lunes.split("-").map(Number);
  const [y2, m2, d2] = domingo.split("-").map(Number);
  if (
    y1 === undefined ||
    m1 === undefined ||
    d1 === undefined ||
    y2 === undefined ||
    m2 === undefined ||
    d2 === undefined
  ) {
    return `${lunes} – ${domingo}`;
  }

  const monthFmt = new Intl.DateTimeFormat("es-ES", {
    timeZone: "Europe/Madrid",
    month: "long",
  });
  const monthStart = monthFmt.format(new Date(Date.UTC(y1, m1 - 1, d1, 12)));
  const monthEnd = monthFmt.format(new Date(Date.UTC(y2, m2 - 1, d2, 12)));

  if (m1 === m2 && y1 === y2) {
    return `Del ${d1} al ${d2} de ${monthEnd}`;
  }
  return `Del ${d1} de ${monthStart} al ${d2} de ${monthEnd}`;
}

function ActivityIcon({ completed }: { completed: boolean }) {
  return (
    <svg
      aria-hidden="true"
      className="h-4 w-4 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      {completed ? (
        <path d="M20 6 9 17l-5-5" />
      ) : (
        <>
          <rect height="14" rx="2" width="16" x="4" y="5" />
          <path d="M8 10h8M8 14h5" />
        </>
      )}
    </svg>
  );
}

/** Alto mínimo (rem) de cada fila de día en la vista móvil. */
const ALTO_FILA_REM = 5.5;

export default function AgendaSemana({
  fechaInicial,
}: {
  fechaInicial: string;
}) {
  const router = useRouter();
  const { isAuthenticated, isLoading: isAuthLoading } = useConvexAuth();
  
  const [lunes, setLunes] = useState(() => obtenerLunesSemana(fechaInicial));
  const [paginaDias, setPaginaDias] = useState(0);
  const semanaContainerRef = useRef<HTMLDivElement>(null);
  const {
    cols: columnasPosibles,
    rows: filasActividades,
    width: anchoSemana,
    height: altoSemana,
  } = useGridPageSize(
    semanaContainerRef,
    {
      minCellWidthRem: 8,
      minCellHeightRem: 4.5,
      gapPx: 10,
      minCols: 1,
      maxCols: 7,
      minRows: 3,
      maxRows: 10,
      defaultCols: 7,
      defaultRows: 5,
    },
  );
  const maxActividadesVisibles = Math.max(2, filasActividades - 2);

  const config = useQuery(
    api.configuracionesVisuales.miConfiguracion,
    isAuthenticated ? {} : "skip",
  );
  const vistaHabilitada = config?.permiteVerSemana ?? true;

  const { inicio, fin, diasSemana } = useMemo(() => {
    const dias = Array.from({ length: 7 }, (_, index) =>
      cambiarDia(lunes, index),
    );
    return {
      inicio: inicioDiaMadrid(lunes),
      fin: inicioDiaMadrid(cambiarDia(lunes, 7)),
      diasSemana: dias,
    };
  }, [lunes]);

  const agenda = useQuery(
    api.realizaciones.miAgenda,
    isAuthenticated && config !== undefined && vistaHabilitada
      ? { inicio, fin }
      : "skip",
  );
  const { mostrarPictograma, mostrarTexto } = useTema();
  const pictogramas = usePictogramas((agenda ?? []).map((a) => a.imagenId));

  useEffect(() => {
    if (config !== undefined && config !== null && !config.permiteVerSemana) {
      router.replace("/hoy");
    }
  }, [config, router]);

  const activitiesByDay = useMemo(() => {
    const map = new Map<string, WeekActivity[]>();
    for (const day of diasSemana) {
      map.set(day, []);
    }
    for (const item of agenda ?? []) {
      const dayKey = fechaClaveMadrid(item.fInicioProgramada);
      const list = map.get(dayKey);
      if (!list) continue;
      const time = formatTime(item.fInicioProgramada);
      list.push({
        id: item.realizacionId,
        dayKey,
        startTimeSort: time.sort,
        startTimeLabel: time.label,
        title: item.titulo,
        imagenId: item.imagenId,
        status:
          item.hFinReal !== undefined
            ? "completed"
            : item.hInicioReal !== undefined
              ? "in_progress"
              : "pending",
      });
    }
    for (const list of map.values()) {
      list.sort((a, b) => a.startTimeSort.localeCompare(b.startTimeSort));
    }
    return map;
  }, [agenda, diasSemana]);

  if (
    isAuthLoading ||
    (isAuthenticated && config === undefined) ||
    (isAuthenticated && vistaHabilitada && agenda === undefined)
  ) {
    return (
      <p
        className="flex flex-1 items-center justify-center text-lg text-alumno-texto-suave"
        role="status"
      >
        Cargando tu semana…
      </p>
    );
  }

  if (!isAuthenticated) {
    return (
      <p
        className="flex flex-1 items-center justify-center text-lg text-alumno-texto-suave"
        role="alert"
      >
        Inicia sesión con una cuenta de estudiante para ver tu semana.
      </p>
    );
  }

  if (!vistaHabilitada) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
        <p className="text-xl font-semibold text-alumno-texto" role="status">
          La vista semanal no está activada en tu configuración.
        </p>
        <Link
          className="rounded-xl bg-alumno-primario px-6 py-3 font-bold text-alumno-sobre-primario transition hover:bg-alumno-primario-hover"
          href="/hoy"
        >
          <IconoAccion nombre="volver" /> Volver a Hoy
        </Link>
      </div>
    );
  }

  const domingo = diasSemana[6] ?? cambiarDia(lunes, 6);
  // En pantallas estrechas (móvil) siete columnas no se leen: cada día pasa a
  // ser una fila y se reparten en páginas según el alto disponible.
  const modoFilas = anchoSemana > 0 && anchoSemana < 560;
  const remPx =
    typeof window === "undefined"
      ? 16
      : parseFloat(window.getComputedStyle(document.documentElement).fontSize) || 16;
  const filasPosibles = Math.max(
    1,
    Math.floor((altoSemana + 8) / (ALTO_FILA_REM * remPx + 8)),
  );
  const maxPorPagina = Math.min(
    7,
    Math.max(1, modoFilas ? filasPosibles : columnasPosibles),
  );
  // Páginas equilibradas: 7 días con 4 por página son 4 + 3, no 4 + 3 + 0.
  const totalPaginasDias = Math.max(1, Math.ceil(diasSemana.length / maxPorPagina));
  const diasPorPagina = Math.ceil(diasSemana.length / totalPaginasDias);
  const paginaDiasActual = Math.min(paginaDias, totalPaginasDias - 1);
  const diasVisibles = diasSemana.slice(
    paginaDiasActual * diasPorPagina,
    (paginaDiasActual + 1) * diasPorPagina,
  );

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden">
      <header className="mb-2 flex shrink-0 items-center justify-between gap-3 sm:mb-3">
        <button
          aria-label="Ver la semana anterior"
          className="boton-alumno flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 border-alumno-borde bg-alumno-superficie text-alumno-texto transition hover:border-alumno-primario focus:outline-none focus:ring-4 focus:ring-alumno-primario/20"
          onClick={() => {
            setLunes((current) => cambiarDia(current, -7));
            setPaginaDias(0);
          }}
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

        <div className="min-w-0 text-center">
          <h1 className="text-2xl font-extrabold tracking-tight text-alumno-texto sm:text-4xl">
            Mi semana
          </h1>
          <p
            aria-live="polite"
            className="mt-0.5 text-sm font-medium text-alumno-texto-suave sm:text-base"
          >
            {formatWeekRange(lunes, domingo)}
          </p>
        </div>

        <button
          aria-label="Ver la semana siguiente"
          className="boton-alumno flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 border-alumno-borde bg-alumno-superficie text-alumno-texto transition hover:border-alumno-primario focus:outline-none focus:ring-4 focus:ring-alumno-primario/20"
          onClick={() => {
            setLunes((current) => cambiarDia(current, 7));
            setPaginaDias(0);
          }}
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
      </header>

      <p className="mb-2 shrink-0 text-sm font-medium text-alumno-texto-suave sm:text-base">
        Toca un día para verlo entero.
      </p>

      <div
        ref={semanaContainerRef}
        className="min-h-0 flex-1 overflow-hidden pb-1"
      >
        {modoFilas ? (
        <ul aria-label="Días de la semana" className="flex h-full flex-col gap-2">
          {diasVisibles.map((day) => {
            const { shortWeekday, dayNumber, fullLabel } = getDayMeta(day);
            const isToday = day === fechaInicial;
            const dayActivities = activitiesByDay.get(day) ?? [];
            const hayMas = dayActivities.length > 2;
            const mostradas = hayMas ? dayActivities.slice(0, 1) : dayActivities;
            const restantes = dayActivities.length - mostradas.length;
            return (
              <li className="flex min-h-0 flex-1" key={day}>
                <Link
                  aria-current={isToday ? "date" : undefined}
                  aria-label={`Ver ${isToday ? "hoy, " : ""}${fullLabel}, ${
                    dayActivities.length === 0
                      ? "sin actividades"
                      : `${dayActivities.length} ${
                          dayActivities.length === 1 ? "actividad" : "actividades"
                        }`
                  }`}
                  className={`boton-alumno flex min-h-0 w-full items-center gap-3 overflow-hidden rounded-2xl border-2 p-2 transition focus:outline-none focus:ring-4 focus:ring-alumno-primario/20 ${
                    isToday
                      ? "border-alumno-primario bg-alumno-superficie"
                      : "border-alumno-borde bg-alumno-superficie hover:border-alumno-primario/60"
                  }`}
                  href={`/hoy?fecha=${day}`}
                >
                  <div
                    className={`flex w-16 shrink-0 flex-col items-center justify-center self-stretch rounded-xl p-1 text-center ${
                      isToday
                        ? "bg-alumno-primario text-alumno-sobre-primario"
                        : "bg-alumno-fondo text-alumno-texto"
                    }`}
                  >
                    <p className="text-base font-extrabold leading-tight">
                      {isToday ? "Hoy" : shortWeekday}
                    </p>
                    <p className="text-lg font-bold leading-tight">{dayNumber}</p>
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col justify-center gap-1">
                    {dayActivities.length === 0 ? (
                      <p className="text-base font-medium text-alumno-texto-apagado">
                        Sin actividades
                      </p>
                    ) : (
                      mostradas.map((activity) => {
                        const isDone = activity.status === "completed";
                        const pictograma = pictogramas.get(activity.imagenId);
                        return (
                          <div
                            className="flex min-w-0 items-center gap-2"
                            key={activity.id}
                            title={activity.title}
                          >
                            {mostrarPictograma && (
                              <span
                                className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${
                                  isDone
                                    ? "bg-alumno-primario/15 text-alumno-primario"
                                    : "bg-alumno-superficie-hecha text-alumno-texto"
                                }`}
                              >
                                {pictograma ? (
                                  <img
                                    alt=""
                                    className="size-9 rounded-lg bg-white object-contain p-0.5"
                                    height={36}
                                    src={pictograma.url}
                                    width={36}
                                  />
                                ) : (
                                  <ActivityIcon completed={isDone} />
                                )}
                              </span>
                            )}
                            {(!mostrarPictograma || mostrarTexto) && (
                              <span className="min-w-0 flex-1 truncate text-base font-bold">
                                {activity.title}
                              </span>
                            )}
                            <span className="ms-auto shrink-0 text-base font-extrabold tabular-nums text-alumno-texto">
                              {activity.startTimeLabel}
                            </span>
                          </div>
                        );
                      })
                    )}
                    {restantes > 0 && (
                      <span className="w-fit rounded-xl bg-alumno-acento px-2 py-0.5 text-sm font-bold text-alumno-sobre-acento">
                        +{restantes} más
                      </span>
                    )}
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
        ) : (
        <ul
          aria-label="Días de la semana"
          className="grid h-full gap-2.5"
          style={{
            gridTemplateColumns: `repeat(${diasVisibles.length}, minmax(0, 1fr))`,
          }}
        >
          {diasVisibles.map((day) => {
            const { shortWeekday, dayNumber, fullLabel } = getDayMeta(day);
            const isToday = day === fechaInicial;
            const dayActivities = activitiesByDay.get(day) ?? [];
            const hayMas = dayActivities.length > maxActividadesVisibles;
            const actividadesMostradas = hayMas
              ? dayActivities.slice(0, Math.max(1, maxActividadesVisibles - 1))
              : dayActivities;
            const restantes = dayActivities.length - actividadesMostradas.length;

            return (
              <li className="flex min-h-0" key={day}>
                <Link
                  aria-current={isToday ? "date" : undefined}
                  aria-label={`Ver ${isToday ? "hoy, " : ""}${fullLabel}, ${
                    dayActivities.length === 0
                      ? "sin actividades"
                      : `${dayActivities.length} ${
                          dayActivities.length === 1
                            ? "actividad"
                            : "actividades"
                        }`
                  }`}
                  className={`flex min-h-0 w-full flex-col overflow-hidden rounded-2xl border-2 p-2 transition focus:outline-none focus:ring-4 focus:ring-alumno-primario/20 ${
                    isToday
                      ? "border-alumno-primario bg-alumno-superficie"
                      : "border-alumno-borde bg-alumno-superficie hover:border-alumno-primario/60"
                  }`}
                  href={`/hoy?fecha=${day}`}
                >
                  <div className={`mb-2 shrink-0 rounded-xl p-1.5 text-center ${isToday ? "bg-alumno-primario text-alumno-sobre-primario" : "text-alumno-texto"}`}>
                    <p
                      className="text-base font-extrabold leading-tight"
                    >
                      {isToday ? "Hoy" : shortWeekday}
                    </p>
                    <p className="mt-0.5 text-sm font-medium">
                      {isToday ? `${shortWeekday} ${dayNumber}` : dayNumber}
                    </p>
                  </div>

                  {dayActivities.length === 0 ? (
                    <p className="mt-2 px-1 text-center text-sm font-medium leading-snug text-alumno-texto-apagado">
                      Sin actividades
                    </p>
                  ) : (
                    <ul className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-hidden">
                      {actividadesMostradas.map((activity) => {
                        const isDone = activity.status === "completed";
                        return (
                          <li
                            className={`flex shrink-0 items-center gap-2 rounded-xl px-2 py-1.5 ${
                              isToday
                                ? "bg-alumno-superficie-hecha"
                                : "bg-alumno-fondo"
                            }`}
                            key={activity.id}
                            title={activity.title}
                          >
                            {mostrarPictograma && <span
                              className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${
                                isDone
                                  ? "bg-alumno-primario/15 text-alumno-primario"
                                  : "bg-alumno-superficie-hecha text-alumno-texto"
                              }`}
                            >
                              {pictogramas.get(activity.imagenId) ? (
                                <img
                                  alt=""
                                  className="size-9 rounded-lg bg-white object-contain p-0.5"
                                  height={28}
                                  src={pictogramas.get(activity.imagenId)!.url}
                                  width={28}
                                />
                              ) : (
                                <ActivityIcon completed={isDone} />
                              )}
                            </span>}
                            {!mostrarPictograma && (
                              <span className="min-w-0 flex-1 truncate text-sm">
                                {activity.title}
                              </span>
                            )}
                            <span className="text-sm font-extrabold tabular-nums text-alumno-texto sm:text-base">
                              {activity.startTimeLabel}
                            </span>
                          </li>
                        );
                      })}
                      {restantes > 0 && (
                        <li className="mt-auto shrink-0 rounded-xl bg-alumno-acento px-2 py-1 text-center text-xs font-bold text-alumno-sobre-acento sm:text-sm">
                          +{restantes} más
                        </li>
                      )}
                    </ul>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
        )}
      </div>

      <PaginacionAlumno
        pagina={paginaDiasActual}
        totalPaginas={totalPaginasDias}
        onCambiar={setPaginaDias}
        etiqueta="Páginas de días de la semana"
      />
    </div>
  );
}