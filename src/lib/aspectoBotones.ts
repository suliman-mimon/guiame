export const ASPECTO_BOTONES_PREDETERMINADO = {
  tamano: "normal",
  forma: "actual",
} as const;

export const TAMANOS_BOTONES = [
  { valor: "pequeno", etiqueta: "Pequeño" },
  { valor: "normal", etiqueta: "Normal" },
  { valor: "grande", etiqueta: "Grande" },
] as const;

export const FORMAS_BOTONES = [
  { valor: "actual", etiqueta: "Habitual" },
  { valor: "redondeada", etiqueta: "Redondeados" },
] as const;
