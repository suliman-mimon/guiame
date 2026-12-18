import MisColores from "@/components/estudiante/MisColores";

// GM-37 · Mis colores (/hoy/colores). El layout de /hoy ya envuelve la página
// en el TemaProvider, así que MisColores lee la configuración con useTema().

export default function MisColoresPage() {
  return (
    <main className="flex h-full min-h-0 flex-col overflow-hidden bg-alumno-fondo px-3 py-3 sm:px-8 sm:py-5">
      <MisColores />
    </main>
  );
}
