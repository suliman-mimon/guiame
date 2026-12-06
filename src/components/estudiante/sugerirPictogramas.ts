function normalizar(texto: string) {
  return texto.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

const grupos = [
  ["gym", "gimnasio", "deporte", "educacion fisica", "ejercicio", "entrenar", "bailar"],
  ["comedor", "comida", "comer", "almuerzo", "cocinar", "desayuno"],
  ["lectura", "leer", "cuento", "libro"],
];

export function sugerirPictogramas<T extends { nombre: string }>(
  catalogo: readonly T[], titulo: string,
): T[] {
  const frase = normalizar(titulo.trim());
  if (!frase) return [];
  const palabras = frase.split(/[^a-z0-9]+/).filter((palabra) => palabra.length >= 3);
  const coincide = (termino: string) =>
    ` ${palabras.join(" ")} `.includes(` ${termino} `);
  const relacionados = grupos.filter((grupo) => grupo.some(coincide)).flat();

  return catalogo
    .map((imagen) => {
      const nombre = normalizar(imagen.nombre).replace(/[^a-z0-9]+/g, " ");
      const incluye = (termino: string) => ` ${nombre} `.includes(` ${termino} `);
      const relevancia = nombre === frase ? 3 : palabras.some(incluye) ? 2 : relacionados.some(incluye) ? 1 : 0;
      return { imagen, relevancia };
    })
    .filter(({ relevancia }) => relevancia > 0)
    .sort((a, b) => b.relevancia - a.relevancia)
    .slice(0, 6)
    .map(({ imagen }) => imagen);
}
