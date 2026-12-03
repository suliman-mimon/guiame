"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuthActions } from "@convex-dev/auth/react";
import { useConvexAuth, useQuery } from "convex/react";
import { api } from "convex/_generated/api";

const navigation = [
  { href: "/hoy", label: "Hoy", icon: "sun" },
  { href: "/hoy/semana", label: "Mi semana", icon: "calendar" },
  { href: "/hoy/animo", label: "Mi estado de ánimo", icon: "smile" },
  { href: "/hoy/colores", label: "Preferencias", icon: "palette" },
] as const;

type IconName = (typeof navigation)[number]["icon"] | "calendarCheck" | "salir";

function Icon({ name }: { name: IconName }) {
  return (
    <svg
      aria-hidden="true"
      className="h-6 w-6 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
    >
      {name === "sun" && (
        <>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" />
        </>
      )}
      {name === "calendar" && (
        <>
          <rect height="17" rx="2.5" width="18" x="3" y="5" />
          <path d="M16 3v4M8 3v4M3 10h18" />
        </>
      )}
      {name === "smile" && (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01" />
        </>
      )}
      {name === "palette" && (
        <>
          <path d="M12 3a9 9 0 1 0 0 18h1.2a2 2 0 0 0 1.4-3.4 1.8 1.8 0 0 1 1.3-3.1H18a3 3 0 0 0 3-3c0-4.7-4-8.5-9-8.5Z" />
          <path d="M7.5 11h.01M10 7.5h.01M14 7.5h.01M17 10h.01" />
        </>
      )}
      {name === "salir" && (
        <>
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
          <path d="m16 17 5-5-5-5M21 12H9" />
        </>
      )}
      {name === "calendarCheck" && (
        <>
          <rect height="17" rx="2.5" width="18" x="3" y="5" />
          <path d="M16 3v4M8 3v4M3 10h18M8 14l2.5 2.5L16 11" />
        </>
      )}
    </svg>
  );
}

export default function StudentSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { signOut } = useAuthActions();
  const { isAuthenticated } = useConvexAuth();

  async function cerrarSesion() {
    await signOut();
    router.push("/login");
  }
  const config = useQuery(
    api.configuracionesVisuales.miConfiguracion,
    isAuthenticated ? {} : "skip",
  );
  const permiteVerSemana =
    config === undefined ? false : (config?.permiteVerSemana ?? true);
  // GM-37: «Mis colores» solo aparece si el tutor lo permite (GM-48).
  const permiteCambiarColores =
    config === undefined ? false : (config?.permiteCambiarColores ?? false);

  const permiteDecirComoSeSiente =
  config === undefined ? false : (config?.permiteDecirComoSeSiente ?? true);

  return (
    <aside className="flex h-full min-h-0 w-[84px] shrink-0 flex-col overflow-y-auto bg-alumno-lateral px-1.5 py-3 sm:w-[198px] sm:px-3 sm:py-5">
      <Link
        aria-label="GuiaMe, ir a Hoy"
        className="mb-7 flex min-h-12 items-center justify-center gap-3 px-2"
        href="/hoy"
      >
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-alumno-primario text-alumno-sobre-primario">
          <Icon name="calendarCheck" />
        </span>
        <span className="hidden text-2xl font-bold tracking-tight text-alumno-primario sm:block">
          GuiaMe
        </span>
      </Link>

      <nav aria-label="Navegación del estudiante">
        <ul className="flex flex-col gap-2">
          {navigation.map((item) => {
            if (item.href === "/hoy/semana" && !permiteVerSemana) return null;
            if (item.href === "/hoy/animo" && !permiteDecirComoSeSiente) return null;
            if (item.href === "/hoy/colores" && !permiteCambiarColores) return null;

            const active =
              item.href === "/hoy"
                ? pathname === "/hoy" || pathname.startsWith("/hoy/actividad/")
                : pathname === item.href || pathname.startsWith(`${item.href}/`);

            return (
              <li key={item.href}>
                <Link
                  aria-label={item.label}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-16 flex-col items-center justify-center gap-1 rounded-2xl border-l-4 px-0.5 py-2 text-center text-xs sm:min-h-[92px] sm:gap-2 sm:px-2 sm:py-3 sm:text-base font-bold leading-tight transition-colors ${
                    active
                      ? "border-alumno-acento bg-alumno-primario text-alumno-sobre-primario"
                      : "border-transparent text-alumno-texto-secundario hover:bg-alumno-superficie-hecha"
                  }`}
                  href={item.href}
                >
                  <span className="[&>svg]:h-8 [&>svg]:w-8">
                    <Icon name={item.icon} />
                  </span>
                  <span className="hidden sm:inline">{item.label}</span>
                  <span className="sm:hidden" aria-hidden="true">
                    {item.href === "/hoy/colores" ? "Ajustes" : item.href === "/hoy/animo" ? "Ánimo" : item.href === "/hoy/semana" ? "Semana" : item.label}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="mt-auto flex flex-col gap-3">
        <p className="hidden px-2 text-center text-sm leading-snug text-alumno-texto-secundario sm:block">
          CEE Fundación Purísima Concepción
        </p>
        <button
          className="flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl border-2 border-alumno-borde-campo px-2 text-base font-bold text-alumno-texto-secundario transition-colors hover:bg-alumno-superficie-hecha focus:outline-none focus:ring-4 focus:ring-alumno-primario/20"
          onClick={cerrarSesion}
          type="button"
        >
          <Icon name="salir" />
          <span className="sr-only sm:not-sr-only">Cerrar sesión</span>
        </button>
      </div>
    </aside>
  );
}