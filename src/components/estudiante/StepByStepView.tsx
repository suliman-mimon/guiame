"use client";

import IconoAccion from "@/components/IconoAccion";
import { useTema } from "@/components/TemaProvider";
import CuentaAtras from "./CuentaAtras";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { usePictogramas } from "@/components/estudiante/pictogramas";
import { api } from "convex/_generated/api";
import type { Id } from "convex/_generated/dataModel";

type Format = "pictograma" | "video" | "audio" | "literal";

type ActivityStep = {
  title: string;
  description: string;
  pictogram: {
    url: string;
    arasaacId: string | null;
    alt: string;
  } | null;
  initialFormat: Format;
  videoUrl: string | null;
  audioUrl: string | null;
};

const FORMATS = [
  { id: "pictograma", label: "Pictograma", icono: "imagen" },
  { id: "video", label: "Vídeo", icono: "video" },
  { id: "audio", label: "Audio", icono: "audio" },
  { id: "literal", label: "Texto", icono: "texto" },
] as const;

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

function Pictogram({
  pictogram,
}: {
  pictogram: ActivityStep["pictogram"];
}) {
  return (
    <figure className="flex h-full max-h-full min-h-0 w-full max-w-[340px] flex-col items-center justify-center gap-1.5">
      <div className="flex min-h-0 w-full flex-1 items-center justify-center overflow-hidden rounded-[24px] bg-alumno-lateral p-3 sm:p-4">
          {pictogram ? (
            <Image
              alt={pictogram.alt}
              className="h-auto max-h-full w-auto max-w-[260px] object-contain"
              height={500}
              loading="eager"
              src={pictogram.url}
              unoptimized={!pictogram.arasaacId}
              width={500}
            />
          ) : (
            <p className="py-6 text-center text-base font-semibold text-alumno-texto-suave sm:text-lg">
              No se pudo cargar el pictograma de este paso.
            </p>
          )}
      </div>
      <figcaption className="shrink-0 text-center text-xs text-alumno-texto-suave">
        Pictogramas de Sergio Palao,{" "}
        <a
          className="underline underline-offset-2"
          href="https://arasaac.org/terms-of-use"
          rel="noreferrer"
          target="_blank"
        >
          ARASAAC (Gobierno de Aragón)
        </a>
        {" · "}CC BY-NC-SA
      </figcaption>
    </figure>
  );
}

function VideoPlaceholder({ src }: { src: string | null }) {
  if (src) {
    return (
      <video
        aria-label="Vídeo con la instrucción del paso"
        className="aspect-video max-h-[34dvh] w-auto max-w-full rounded-2xl bg-black"
        controls
        src={src}
      >
        Este navegador no puede reproducir el vídeo.
      </video>
    );
  }

  return (
    <div className="flex aspect-video max-h-[34dvh] w-full max-w-[460px] flex-col items-center justify-center rounded-2xl bg-alumno-primario-hover px-5 py-3 text-center text-alumno-sobre-primario">
      <Image
        alt="Pictograma de vídeo"
        className="mb-2 h-12 w-12 rounded-full bg-alumno-superficie object-contain p-2 sm:h-14 sm:w-14"
        height={64}
        src="https://api.arasaac.org/v1/pictograms/38207?download=false"
        width={64}
      />
      <p className="text-base font-bold sm:text-lg">Vídeo no disponible</p>
      <p className="mt-1 text-xs text-alumno-sobre-primario/75 sm:text-sm">
        Aún no se ha añadido un vídeo para este paso.
      </p>
    </div>
  );
}

function AudioPlayer({ text, src }: { text: string; src: string | null }) {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);

  useEffect(
    () => () => {
      window.speechSynthesis?.cancel();
    },
    [],
  );

  function toggleSpeech() {
    if (src) return;
    if (!("speechSynthesis" in window)) {
      setAudioError("La reproducción de audio no está disponible en este navegador.");
      return;
    }

    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }

    setAudioError(null);
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "es-ES";
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => {
      setIsSpeaking(false);
      setAudioError("No se pudo reproducir el audio.");
    };
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  }

  return (
    <div className="w-full max-w-[440px]">
      {src ? (
        <audio
          aria-label="Audio con la instrucción del paso"
          className="w-full"
          controls
          src={src}
        >
          Este navegador no puede reproducir el audio.
        </audio>
      ) : (
        <div className="flex items-center gap-4 rounded-2xl border-2 border-alumno-borde bg-alumno-superficie p-4">
        <button
          aria-label={isSpeaking ? "Detener audio" : "Escuchar instrucción"}
          className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-alumno-primario px-2 text-center text-sm font-bold text-alumno-sobre-primario transition hover:bg-alumno-primario-hover focus:outline-none focus:ring-4 focus:ring-alumno-primario/20"
          onClick={toggleSpeech}
          type="button"
        >
          <IconoAccion nombre={isSpeaking ? "cerrar" : "audio"} />
        </button>
        <div aria-hidden="true" className="flex h-12 min-w-0 flex-1 items-center gap-1 overflow-hidden">
          {[18, 30, 40, 24, 35, 44, 26, 36, 20, 32, 16, 25].map(
            (height, index) => (
              <span
                className={`w-1.5 rounded-full ${
                  isSpeaking && index < 6
                    ? "bg-alumno-primario"
                    : "bg-alumno-borde"
                }`}
                key={`${height}-${index}`}
                style={{ height }}
              />
            ),
          )}
        </div>
        <span className="shrink-0 text-sm font-bold text-alumno-texto-secundario">
          {isSpeaking ? "Reproduciendo" : "Audio"}
        </span>
        </div>
      )}
      <p className="mt-3 text-center text-sm text-alumno-texto-suave">
        {src
          ? "Escucha el audio de este paso."
          : isSpeaking
            ? "Escucha la instrucción."
            : "Pulsa el altavoz para escuchar."}
      </p>
      {!src && audioError && (
        <p className="mt-2 text-center text-sm font-semibold text-alerta" role="alert">
          {audioError}
        </p>
      )}
    </div>
  );
}

export default function StepByStepView({
  stepNumber,
  realizationId,
}: {
  stepNumber: number;
  realizationId: Id<"realizaciones">;
}) {
  const router = useRouter();
  const { isAuthenticated, isLoading: isAuthLoading } = useConvexAuth();
  const detail = useQuery(
    api.realizaciones.obtenerDetalle,
    isAuthenticated ? { realizacionId: realizationId } : "skip",
  );
  const orderedSteps = useMemo(
    () => [...(detail?.pasos ?? [])].sort((a, b) => a.orden - b.orden),
    [detail?.pasos],
  );
  const selectedStep = orderedSteps[stepNumber - 1];
  const mediaFileId =
    selectedStep?.tipoMedio === "video" || selectedStep?.tipoMedio === "audio"
      ? selectedStep.archivoId
      : undefined;
  const mediaUrl = useQuery(
    api.actividades.obtenerUrlArchivo,
    isAuthenticated && mediaFileId !== undefined
      ? { archivoId: mediaFileId }
      : "skip",
  );
  const pictogramas = usePictogramas([selectedStep?.imagenId, detail?.imagenId]);
  const finishMutation = useMutation(api.realizaciones.terminar);
  const {
    mostrarCuentaAtras,
    mostrarPictograma,
    mostrarTexto,
    mostrarVideo,
    mostrarAudio,
  } = useTema();
  const availableFormats = useMemo(
    () =>
      FORMATS.filter((item) => {
        if (item.id === "pictograma") return mostrarPictograma;
        if (item.id === "video") return mostrarVideo;
        if (item.id === "audio") return mostrarAudio;
        return mostrarTexto;
      }),
    [mostrarPictograma, mostrarVideo, mostrarAudio, mostrarTexto],
  );
  const [format, setFormat] = useState<Format>("pictograma");
  const [isSaving, setIsSaving] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const step: ActivityStep | null = detail && selectedStep
    ? {
        title: selectedStep.texto,
        description: detail.descripcion ?? "",
        // El pictograma del paso; si no tiene, el de la actividad.
        pictogram:
          pictogramas.get(selectedStep.imagenId ?? "") ??
          pictogramas.get(detail.imagenId) ??
          null,
        initialFormat: selectedStep.tipoMedio,
        videoUrl:
          selectedStep.tipoMedio === "video" ? (mediaUrl ?? null) : null,
        audioUrl:
          selectedStep.tipoMedio === "audio" ? (mediaUrl ?? null) : null,
      }
    : null;
  const totalSteps = orderedSteps.length;
  const activityTitle = detail?.titulo ?? "";
  const schedule = detail
    ? `De ${formatTime(detail.fInicioProgramada)} a ${formatTime(detail.fFinProgramada)}`
    : "";
  const activityHref = realizationId;
  const stepHref = (number: number) =>
    `/hoy/actividad/${activityHref}/paso/${number}`;
  const previousStepHref = stepHref(stepNumber - 1);
  const nextStepHref = stepHref(stepNumber + 1);
  const isLoading =
    isAuthLoading ||
    (isAuthenticated && detail === undefined) ||
    (isAuthenticated && mediaFileId !== undefined && mediaUrl === undefined);

  useEffect(() => {
    if (!step) return;
    const preferred = availableFormats.some((item) => item.id === step.initialFormat)
      ? step.initialFormat
      : (availableFormats[0]?.id ?? "literal");
    setFormat(preferred);
  }, [stepNumber, step?.initialFormat, availableFormats]);

  const activeFormat: Format = availableFormats.some((item) => item.id === format)
    ? format
    : (availableFormats[0]?.id ?? "literal");

  async function finishActivity() {
    if (stepNumber !== totalSteps) {
      setActionError("Completa todos los pasos antes de terminar.");
      return;
    }

    setIsSaving(true);
    setActionError(null);
    try {
      await finishMutation({ realizacionId: realizationId });
      router.push(`/hoy?completed=${realizationId}`);
    } catch (error) {
      setActionError(getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  }

  async function continueActivity() {
    if (stepNumber === totalSteps) {
      await finishActivity();
      return;
    }
    router.push(nextStepHref);
  }

  if (isLoading) {
    return (
      <p className="flex h-full items-center justify-center text-xl text-alumno-texto-suave" role="status">
        Cargando el paso…
      </p>
    );
  }

  if (!isAuthenticated) {
    return (
      <p className="flex h-full items-center justify-center text-xl text-alumno-texto-suave" role="alert">
        Inicia sesión con una cuenta de estudiante para ver este paso.
      </p>
    );
  }

  if (!step || detail === null) {
    const unavailableMessage =
      detail === null
        ? "Esta actividad no está disponible."
        : totalSteps === 0
          ? "Esta actividad todavía no tiene pasos disponibles."
          : "Este paso no existe o no está disponible.";
    return (
      <div className="flex h-full flex-col items-center justify-center gap-5 bg-alumno-fondo px-6 text-center">
        <p className="text-xl font-semibold text-alumno-texto" role="alert">
          {unavailableMessage}
        </p>
        <Link
          className="rounded-xl bg-alumno-primario px-6 py-3 font-bold text-alumno-sobre-primario"
          href="/hoy"
        >
          <IconoAccion nombre="volver" /> Volver a hoy
        </Link>
      </div>
    );
  }

  return (
      <main className="flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-alumno-fondo px-4 py-4 sm:px-6 sm:py-5 lg:px-8">
        <header className="grid shrink-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-2 sm:grid-cols-[1fr_minmax(0,2fr)_1fr]">
          <Link
            className="boton-alumno col-start-1 row-start-1 inline-flex min-h-12 w-fit items-center gap-2 rounded-xl border-2 border-alumno-borde bg-alumno-superficie px-3 text-sm font-bold text-alumno-texto hover:border-alumno-primario focus:outline-none focus:ring-4 focus:ring-alumno-primario/20 sm:px-5 sm:text-base"
            href="/hoy"
          >
            <span aria-hidden="true" className="text-2xl leading-none">
              ‹
            </span>
            Volver a hoy
          </Link>

          <div className="col-span-2 row-start-2 text-center sm:col-span-1 sm:col-start-2 sm:row-start-1">
            <h1 className="text-lg font-extrabold leading-tight text-alumno-texto sm:text-2xl">
              {activityTitle}
            </h1>
            <p className="text-sm text-alumno-texto-suave sm:text-base">
              {schedule}
            </p>
            {mostrarCuentaAtras && detail?.hInicioReal !== undefined && detail.hFinReal === undefined && (
              <CuentaAtras fin={detail.fFinProgramada} />
            )}
          </div>

          <span className="col-start-2 row-start-1 justify-self-end whitespace-nowrap rounded-xl bg-alumno-acento/20 px-3 py-2.5 text-sm font-extrabold text-alumno-texto sm:col-start-3 sm:px-5 sm:text-base">
            Paso {stepNumber} de {totalSteps}
          </span>
        </header>

        <div
          aria-label={`Progreso: paso ${stepNumber} de ${totalSteps}`}
          className="mt-4 grid shrink-0 gap-2"
          style={{ gridTemplateColumns: `repeat(${totalSteps}, minmax(0, 1fr))` }}
          role="progressbar"
          aria-valuemin={1}
          aria-valuemax={totalSteps}
          aria-valuenow={stepNumber}
          aria-valuetext={`Paso ${stepNumber} de ${totalSteps}`}
        >
          {Array.from({ length: totalSteps }, (_, index) => (
            <span
              aria-hidden="true"
              className={`h-4 rounded-full border sm:h-5 ${
                index < stepNumber ? "border-alumno-primario bg-alumno-primario" : "border-alumno-borde-campo bg-alumno-superficie"
              }`}
              key={index}
            />
          ))}
        </div>

        <section
          aria-label={`Paso ${stepNumber}: ${step.title}`}
          className="mx-auto flex min-h-0 w-full max-w-3xl flex-1 flex-col items-center justify-center gap-2 overflow-hidden py-2 text-center sm:gap-3"
        >
          {activeFormat !== "literal" && <div className="flex min-h-0 w-full flex-1 items-center justify-center">
            {activeFormat === "pictograma" && (
              <Pictogram pictogram={step.pictogram} />
            )}
            {activeFormat === "video" && <VideoPlaceholder src={step.videoUrl} />}
            {activeFormat === "audio" && (
              <AudioPlayer
                src={step.audioUrl}
                text={`${step.title}. ${step.description}`}
              />
            )}
          </div>}

          <div className="flex shrink-0 flex-col items-center">
            <h2
              className={`line-clamp-3 text-2xl font-extrabold leading-tight tracking-tight text-alumno-texto sm:text-3xl lg:text-4xl ${
                mostrarTexto ||
                activeFormat === "literal" ||
                (activeFormat === "pictograma" && !step.pictogram)
                  ? ""
                  : "sr-only"
              }`}
            >
              {step.title}
            </h2>
            {activeFormat === "literal" && step.description && (
              <p className="mt-2 line-clamp-4 max-w-xl text-base leading-relaxed text-alumno-texto-suave sm:text-lg">
                {step.description}
              </p>
            )}
          </div>
        </section>

        <footer className="flex shrink-0 flex-col gap-2 border-t border-alumno-borde pt-2 sm:gap-3 sm:pt-3 lg:flex-row lg:items-center lg:justify-between">
          {availableFormats.length > 1 ? (
            <div
              aria-label="Formato de la tarea"
              className="flex flex-wrap gap-1.5 sm:gap-2"
              role="group"
            >
              {availableFormats.map((item) => {
                const isSelected = activeFormat === item.id;
                return (
                  <button
                    aria-pressed={isSelected}
                    className={`boton-alumno flex min-h-11 items-center justify-center gap-1.5 rounded-xl border-2 px-2.5 text-xs font-bold transition focus:outline-none focus:ring-4 focus:ring-alumno-primario/20 sm:min-h-12 sm:px-3.5 sm:text-sm ${
                      isSelected
                        ? "border-alumno-acento bg-alumno-acento text-alumno-sobre-acento"
                        : "border-alumno-primario bg-alumno-superficie text-alumno-primario hover:bg-alumno-superficie-hecha"
                    }`}
                    key={item.id}
                    onClick={() => setFormat(item.id)}
                    type="button"
                  >
                    <IconoAccion nombre={item.icono} />
                    <span>{item.label}</span>
                    {isSelected && <span aria-hidden="true">✓</span>}
                  </button>
                );
              })}
            </div>
          ) : (
            <div />
          )}

          <div className="flex shrink-0 flex-wrap justify-end gap-2 sm:gap-3">
            {stepNumber > 1 && (
              <Link
                className="boton-alumno inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border-2 border-alumno-primario bg-alumno-superficie px-4 text-sm font-bold text-alumno-primario hover:bg-alumno-superficie-hecha focus:outline-none focus:ring-4 focus:ring-alumno-primario/20 sm:min-h-14 sm:px-6 sm:text-base"
                href={previousStepHref}
              >
                <IconoAccion nombre="volver" />
                Anterior
              </Link>
            )}
            <button
              className={`boton-alumno inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold transition focus:outline-none focus:ring-4 focus:ring-alumno-primario/20 sm:min-h-14 sm:px-8 sm:text-base ${
                stepNumber === totalSteps
                  ? "bg-alumno-acento text-alumno-sobre-acento hover:bg-alumno-acento/90"
                  : "bg-alumno-primario text-alumno-sobre-primario hover:bg-alumno-primario-hover"
              }`}
              disabled={isSaving}
              onClick={continueActivity}
              type="button"
            >
              {isSaving
                ? "Guardando…"
                : stepNumber === totalSteps
                  ? "Termino"
                  : "Siguiente"}
              <IconoAccion nombre={stepNumber === totalSteps ? "guardar" : "continuar"} />
            </button>
          </div>
          {actionError && (
            <p className="text-sm font-semibold text-alerta" role="alert">
              {actionError}
            </p>
          )}
        </footer>
      </main>
  );
}
