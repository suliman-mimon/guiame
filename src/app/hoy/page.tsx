import AgendaHoy from "@/components/estudiante/AgendaHoy";

type HoyPageProps = {
  searchParams: Promise<{
    completed?: string | string[];
    fecha?: string | string[];
  }>;
};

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

export default async function HoyPage({ searchParams }: HoyPageProps) {
  const { completed, fecha } = await searchParams;
  const fechaParam =
    typeof fecha === "string" && /^\d{4}-\d{2}-\d{2}$/.test(fecha)
      ? fecha
      : null;

  let fechaInicial = fechaParam;
  if (fechaInicial === null) {
    const dateParts = new Intl.DateTimeFormat("en-US", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      timeZone: "Europe/Madrid",
    }).formatToParts(new Date());
    const year = parteNumerica(dateParts, "year");
    const month = parteNumerica(dateParts, "month");
    const day = parteNumerica(dateParts, "day");
    fechaInicial = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  }

  return (
    <main className="relative flex h-full min-h-0 flex-col overflow-hidden bg-alumno-fondo px-3 py-3 sm:px-8 sm:py-5">
      <header className="mb-2 flex shrink-0 items-center justify-between gap-4 sm:mb-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-alumno-texto sm:text-4xl">
            Hoy
          </h1>
        </div>
      </header>

      <AgendaHoy
        fechaInicial={fechaInicial}
        completedId={typeof completed === "string" ? completed : null}
      />
    </main>
  );
}