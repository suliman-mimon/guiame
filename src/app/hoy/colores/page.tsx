import MisColores from "@/components/estudiante/MisColores";

// GM-37 · Mis colores (/hoy/colores). El layout de /hoy ya envuelve la página
// en el TemaProvider, así que MisColores lee la configuración con useTema().

export default function MisColoresPage() {
  return (
    <main className="h-full min-h-0 overflow-y-auto bg-alumno-fondo px-6 py-6 sm:px-8">
      <MisColores />
    </main>
  );
}
