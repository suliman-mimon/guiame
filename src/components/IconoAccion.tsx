const trazos = {
  volver: "M19 12H5m7-7-7 7 7 7",
  continuar: "M5 12h14m-7-7 7 7-7 7",
  guardar: "M5 12l4 4L19 6",
  crear: "M12 5v14M5 12h14",
  cerrar: "m6 6 12 12M18 6 6 18",
  reloj: "M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z",
  imagen: "M3 4h18v16H3zM3 16l5-5 5 5 3-3 5 5M15 8h.01",
  texto: "M4 6h16M12 6v14M8 20h8",
  audio: "M3 9h4l5-4v14l-5-4H3zM16 9a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12",
  video: "M5 4l15 8-15 8z",
  tarea: "M8 6V3h8v3m2 0h3v15H3V6h15zm-10 7 3 3 5-6",
  buscar: "M14 14l6 6M16 10a6 6 0 1 1-12 0 6 6 0 0 1 12 0Z",
};

export default function IconoAccion({ nombre }: { nombre: keyof typeof trazos }) {
  return (
    <svg aria-hidden="true" focusable="false" className="size-6 shrink-0" fill="none"
      viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round">
      <path d={trazos[nombre]} />
    </svg>
  );
}
