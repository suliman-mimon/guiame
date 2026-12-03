// Identidades ficticias. Para el alumnado solo se conoce la inicial del boceto.
export const estudiantesDemo = [
  { usuario: "lucia", nombre: "Lucía", apellidos: "M" },
  { usuario: "daniel", nombre: "Daniel", apellidos: "R" },
  { usuario: "aitana", nombre: "Aitana", apellidos: "G" },
  { usuario: "hugo", nombre: "Hugo", apellidos: "P" },
  { usuario: "sara", nombre: "Sara", apellidos: "L" },
  { usuario: "mateo", nombre: "Mateo", apellidos: "C" },
] as const;

export const pictogramas = {
  leer: ["7141", "Leer"],
  matematicas: ["32554", "Matemáticas"],
  musica: ["24791", "Música"],
  cocinar: ["2342", "Cocinar"],
  plastica: ["7794", "Plástica"],
  recreo: ["33064", "Recreo"],
  manos: ["8977", "Lavarse las manos"],
  deporte: ["31945", "Educación física"],
  comunicacion: ["9870", "Comunicación"],
  fisioterapia: ["5998", "Fisioterapia"],
} as const;

type Pictograma = keyof typeof pictogramas;
type Actividad = {
  titulo: string;
  tipo: "academica" | "profesional" | "familiar";
  minutos: number;
  imagen: Pictograma;
  pasos: Array<[texto: string, imagen: Pictograma]>;
};

export const actividadesDemo = {
  lectura: { titulo: "Lectura acompañada", tipo: "academica", minutos: 30, imagen: "leer",
    pasos: [["Elige un cuento", "leer"], ["Lee la primera página con tu tutora", "leer"]] },
  mates: { titulo: "Matemáticas con fichas", tipo: "academica", minutos: 35, imagen: "matematicas",
    pasos: [["Cuenta las fichas", "matematicas"], ["Forma grupos de cinco", "matematicas"]] },
  musica: { titulo: "Clase de música", tipo: "academica", minutos: 30, imagen: "musica",
    pasos: [["Escucha el ritmo", "musica"], ["Repite el ritmo con las palmas", "musica"]] },
  cocina: { titulo: "Preparar una merienda", tipo: "familiar", minutos: 35, imagen: "cocinar",
    pasos: [["Lávate las manos", "manos"], ["Prepara los ingredientes", "cocinar"],
      ["Prepara la merienda con ayuda", "cocinar"], ["Recoge los materiales", "cocinar"]] },
  plastica: { titulo: "Taller de plástica", tipo: "academica", minutos: 40, imagen: "plastica",
    pasos: [["Elige los colores", "plastica"], ["Pinta tu dibujo", "plastica"]] },
  recreo: { titulo: "Recreo", tipo: "academica", minutos: 20, imagen: "recreo",
    pasos: [["Sal al patio con tu clase", "recreo"]] },
  higiene: { titulo: "Higiene personal", tipo: "familiar", minutos: 15, imagen: "manos",
    pasos: [["Enjabónate las manos", "manos"], ["Aclara y seca las manos", "manos"]] },
  deporte: { titulo: "Educación física", tipo: "academica", minutos: 40, imagen: "deporte",
    pasos: [["Calienta con tu clase", "deporte"], ["Haz el circuito", "deporte"]] },
  comunicacion: { titulo: "Taller de comunicación", tipo: "profesional", minutos: 25, imagen: "comunicacion",
    pasos: [["Elige un pictograma para saludar", "comunicacion"], ["Espera tu turno y saluda", "comunicacion"]] },
  fisio: { titulo: "Fisioterapia", tipo: "profesional", minutos: 30, imagen: "fisioterapia",
    pasos: [["Prepara la colchoneta", "fisioterapia"], ["Haz los ejercicios con el profesional", "fisioterapia"]] },
} satisfies Record<string, Actividad>;

type Sesion = [
  dia: number, hora: string, estudiante: number, actividad: keyof typeof actividadesDemo,
  estado?: "hecha" | "en_curso",
];

// 11:30–12:30 del viernes queda libre para crear y asignar el taller en directo.
// El jueves sirve para ensayar el mismo hueco. Hugo tiene una sesión sin inicio.
export const sesionesDemo: Sesion[] = [
  [30, "09:00", 0, "lectura", "hecha"], [30, "09:30", 1, "mates", "hecha"],
  [30, "10:00", 2, "musica", "hecha"], [30, "11:00", 3, "recreo", "hecha"],
  [30, "14:00", 4, "higiene", "hecha"],
  [1, "09:00", 5, "comunicacion", "hecha"], [1, "09:45", 0, "mates", "hecha"],
  [1, "11:00", 1, "recreo", "hecha"], [1, "12:00", 2, "plastica", "hecha"],
  [1, "14:00", 3, "deporte", "hecha"],
  [2, "09:00", 4, "lectura", "hecha"], [2, "10:00", 5, "musica", "hecha"],
  [2, "11:00", 0, "recreo", "hecha"], [2, "12:30", 1, "cocina", "hecha"],
  [2, "14:00", 2, "comunicacion", "hecha"],
  [3, "09:00", 0, "lectura", "hecha"], [3, "09:45", 1, "mates", "hecha"],
  [3, "10:30", 3, "fisio"], [3, "11:15", 2, "musica", "en_curso"],
  [3, "14:00", 5, "deporte"],
  [4, "09:00", 0, "lectura", "hecha"], [4, "09:45", 1, "mates", "hecha"],
  [4, "10:30", 3, "fisio"], [4, "11:15", 2, "musica", "en_curso"],
  [4, "14:00", 4, "plastica"],
];

export function horarioDemo(dia: number, hora: string, minutos: number) {
  // Semana del 30 de noviembre al 4 de diciembre de 2026 (Madrid, UTC+01:00).
  const fecha = dia === 30 ? "2026-11-30" : `2026-12-${String(dia).padStart(2, "0")}`;
  const inicio = Date.parse(`${fecha}T${hora}:00+01:00`);
  return { inicio, fin: inicio + minutos * 60000 };
}
