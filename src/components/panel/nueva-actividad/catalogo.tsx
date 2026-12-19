"use client";

import { createContext, useContext, useState } from "react";
import type { Imagen } from "../pictogramasDePrueba";

// Catálogo de pictogramas del sistema (RF2.4). Lo carga una vez el asistente
// desde Convex (imagenes:catalogo) y lo comparten sus pasos y el selector.

const CatalogoContext = createContext<{ catalogo: Imagen[]; recordar: (imagen: Imagen) => void }>({
  catalogo: [],
  recordar: () => undefined,
});

export function CatalogoProvider({
  catalogo,
  children,
}: {
  catalogo: Imagen[];
  children: React.ReactNode;
}) {
  const [importadas, setImportadas] = useState<Imagen[]>([]);
  const disponibles = [...catalogo, ...importadas.filter((p) => !catalogo.some(({ _id }) => _id === p._id))];
  function recordar(imagen: Imagen) {
    setImportadas((previas) => [...previas.filter(({ _id }) => _id !== imagen._id), imagen]);
  }
  return <CatalogoContext.Provider value={{ catalogo: disponibles, recordar }}>{children}</CatalogoContext.Provider>;
}

export function useCatalogo() {
  const { catalogo, recordar } = useContext(CatalogoContext);
  return {
    catalogo,
    recordar,
    buscarImagen: (imagenId: string) => catalogo.find((p) => p._id === imagenId),
  };
}
