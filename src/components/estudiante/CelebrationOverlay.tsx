"use client";

import Link from "next/link";
import { useConvexAuth, useQuery } from "convex/react";
import { useEffect, useRef } from "react";
import { api } from "convex/_generated/api";

type CelebrationOverlayProps = {
  completionText: string;
  next: {
    id: string;
    title: string;
    startTime: string;
  } | null;
  /** Pictograma de la siguiente actividad (si ya ha llegado). */
  pictogramaSiguiente?: { url: string; alt: string } | undefined;
  onDismiss: () => void;
  onStartNext: () => void;
};

export default function CelebrationOverlay({
  completionText,
  next,
  pictogramaSiguiente,
  onDismiss,
  onStartNext,
}: CelebrationOverlayProps) {
  const { isAuthenticated } = useConvexAuth();
  const config = useQuery(
    api.configuracionesVisuales.miConfiguracion,
    isAuthenticated ? {} : "skip",
  );
  const permiteAnimo = config?.permiteDecirComoSeSiente ?? false;

  const startNextButtonRef = useRef<HTMLButtonElement>(null);
  const returnButtonRef = useRef<HTMLButtonElement>(null);
  const animoLinkRef = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    returnButtonRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onDismiss();
      } else if (event.key === "Tab") {
        const focusableElements = [
          returnButtonRef.current,
          startNextButtonRef.current,
          animoLinkRef.current,
        ].filter(
          (element): element is HTMLButtonElement | HTMLAnchorElement =>
            element !== null,
        );
        const currentIndex = focusableElements.findIndex(
          (element) => element === document.activeElement,
        );
        const direction = event.shiftKey ? -1 : 1;
        const nextIndex =
          currentIndex === -1
            ? direction === 1
              ? 0
              : focusableElements.length - 1
            : (currentIndex + direction + focusableElements.length) %
              focusableElements.length;

        event.preventDefault();
        focusableElements[nextIndex]?.focus();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onDismiss]);

  return (
    <div className="absolute inset-0 z-30 flex flex-col overflow-hidden bg-alumno-fondo px-3 py-3 sm:px-8 sm:py-5">
      <section
        aria-describedby="celebration-description"
        aria-labelledby="celebration-title"
        aria-modal="true"
        className="flex h-full min-h-0 w-full flex-col justify-between text-center"
        role="dialog"
      >
        <div className="flex shrink-0 justify-start">
          <button
            className="boton-alumno inline-flex min-h-12 items-center gap-3 rounded-2xl bg-alumno-primario px-4 text-base font-bold text-alumno-sobre-primario transition hover:bg-alumno-primario-hover focus:outline-none focus:ring-4 focus:ring-alumno-primario/20"
            onClick={onDismiss}
            ref={returnButtonRef}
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
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" />
            </svg>
            Volver a hoy
          </button>
        </div>

        <div className="mx-auto flex min-h-0 w-full max-w-[600px] flex-1 flex-col items-center justify-center gap-3 overflow-hidden py-2">
          <div
            aria-hidden="true"
            className="mx-auto flex h-24 w-24 shrink-0 items-center justify-center rounded-full bg-alumno-acento/20 sm:h-32 sm:w-32"
          >
            <svg
              className="h-16 w-16 motion-safe:animate-[celebrar-alumno_650ms_ease-out_both] motion-reduce:hidden sm:h-20 sm:w-20"
              viewBox="0 0 96 96"
              fill="none"
              strokeLinecap="round"
              strokeWidth="4"
            >
              <path
                d="M37 18v12m0 14v12M18 37h12m14 0h12M24 24l8 8m10 10 8 8m0-26-8 8M32 42l-8 8"
                stroke="var(--alumno-primario)"
              />
              <path
                d="M67 45v10m0 13v10M50 62h11m12 0h11m-30-13 8 8m10 10 8 8m0-26-8 8m-10 10-8 8"
                stroke="var(--alumno-primario)"
              />
              <circle cx="37" cy="37" r="3" fill="var(--alumno-primario)" />
              <circle cx="67" cy="62" r="3" fill="var(--alumno-primario)" />
            </svg>
            <svg
              className="hidden h-14 w-14 motion-reduce:block sm:h-16 sm:w-16"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="m12 2.5 2.85 5.78 6.38.93-4.62 4.5 1.09 6.36L12 17.06l-5.7 3 1.09-6.35-4.62-4.5 6.38-.93L12 2.5Z"
                fill="var(--alumno-acento)"
                stroke="var(--alumno-acento)"
                strokeLinejoin="round"
                strokeWidth="1.7"
              />
            </svg>
          </div>

          <div>
            <h2
              className="text-3xl font-bold tracking-tight text-alumno-texto sm:text-4xl"
              id="celebration-title"
            >
              ¡Muy bien!
            </h2>
            <p
              className="mt-1.5 text-lg leading-snug text-alumno-texto-secundario sm:text-xl"
              id="celebration-description"
            >
              Has terminado {completionText}.
            </p>
          </div>

          {next ? (
            <div className="w-full text-left">
              <p className="mb-1.5 text-base font-bold text-alumno-texto-suave">
                Lo siguiente
              </p>
              <div className="flex flex-wrap items-center gap-3 rounded-2xl border-2 border-alumno-primario bg-alumno-superficie p-2.5 sm:p-3">
                {pictogramaSiguiente ? (
                  <img
                    alt=""
                    className="h-12 w-12 shrink-0 rounded-xl bg-white object-contain p-1 sm:h-14 sm:w-14"
                    height={56}
                    src={pictogramaSiguiente.url}
                    width={56}
                  />
                ) : (
                  <span
                    aria-hidden="true"
                    className="h-12 w-12 shrink-0 rounded-xl bg-alumno-superficie-hecha sm:h-14 sm:w-14"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-base font-bold text-alumno-texto sm:text-lg">
                      {next.title}
                    </p>
                    <span className="shrink-0 rounded-full bg-alumno-acento px-2.5 py-0.5 text-xs font-bold text-alumno-sobre-acento sm:text-sm">
                      Siguiente
                    </span>
                  </div>
                  <p className="mt-0.5 text-sm text-alumno-texto-suave sm:text-base">
                    {next.startTime}
                  </p>
                </div>
                <button
                  className="boton-alumno flex min-h-12 shrink-0 items-center gap-2 rounded-xl bg-alumno-primario px-4 text-base font-bold text-alumno-sobre-primario transition hover:bg-alumno-primario-hover focus:outline-none focus:ring-4 focus:ring-alumno-primario/20 sm:min-h-14 sm:px-5 sm:text-lg"
                  onClick={onStartNext}
                  ref={startNextButtonRef}
                  type="button"
                >
                  <svg
                    aria-hidden="true"
                    className="h-4 w-4 fill-current"
                    viewBox="0 0 16 16"
                  >
                    <path d="M4 2.5a.75.75 0 0 1 1.14-.64l8 5a.75.75 0 0 1 0 1.28l-8 5A.75.75 0 0 1 4 12.5z" />
                  </svg>
                  Empiezo
                </button>
              </div>
            </div>
          ) : (
            <p className="text-lg font-semibold text-alumno-primario sm:text-xl">
              ¡Has completado todas tus actividades de hoy!
            </p>
          )}
        </div>

        <div className="flex shrink-0 flex-wrap items-center justify-center gap-3 pb-1">
          {permiteAnimo && (
            <Link
              className="boton-alumno inline-flex min-h-12 items-center gap-3 rounded-2xl border-2 border-alumno-primario bg-alumno-superficie px-6 text-lg font-bold text-alumno-primario transition hover:bg-alumno-superficie-hecha focus:outline-none focus:ring-4 focus:ring-alumno-primario/20 sm:min-h-14 sm:text-xl"
              href="/hoy/animo"
              ref={animoLinkRef}
            >
              <svg
                aria-hidden="true"
                className="h-6 w-6 shrink-0"
                fill="none"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                viewBox="0 0 24 24"
              >
                <circle cx="12" cy="12" r="9" />
                <path d="M8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01" />
              </svg>
              ¿Cómo me siento?
            </Link>
          )}
        </div>
      </section>
    </div>
  );
}
