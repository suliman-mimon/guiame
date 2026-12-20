"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { useTema } from "@/components/TemaProvider";

type GridPageSizeOptions = {
  /** Ancho mínimo de cada celda en rem. */
  minCellWidthRem: number;
  /** Alto mínimo de cada celda en rem. */
  minCellHeightRem: number;
  /** Separación entre celdas en px (gap). */
  gapPx?: number;
  minCols?: number;
  maxCols?: number;
  minRows?: number;
  maxRows?: number;
  defaultCols?: number;
  defaultRows?: number;
};

/**
 * Calcula dinámicamente cuántas columnas y filas caben dentro de un contenedor
 * sin provocar scroll, reaccionando al tamaño de pantalla y a la escala de
 * letra (`data-letra`).
 */
export function useGridPageSize(
  ref: RefObject<HTMLElement | null>,
  options: GridPageSizeOptions,
) {
  const { escalaLetra } = useTema();
  const {
    minCellWidthRem,
    minCellHeightRem,
    gapPx = 8,
    minCols = 2,
    maxCols = 5,
    minRows = 1,
    maxRows = 4,
    defaultCols = 2,
    defaultRows = 2,
  } = options;

  const [size, setSize] = useState({
    cols: defaultCols,
    rows: defaultRows,
    width: 0,
    height: 0,
  });

  // El contenedor medido suele montarse tarde (tras «Cargando…» o al abrir un
  // paso), así que no basta con medir en el primer efecto: se vigila qué
  // elemento hay en `ref.current` tras cada render y se mide en cuanto aparece.
  const observado = useRef<HTMLElement | null>(null);
  const observador = useRef<ResizeObserver | null>(null);
  const recalcularRef = useRef<() => void>(() => {});

  recalcularRef.current = () => {
    const el = ref.current;
    if (!el) return;
    const width = el.clientWidth;
    const height = el.clientHeight;
    if (width <= 0 || height <= 0) return;

    const rootFontSize =
      parseFloat(window.getComputedStyle(document.documentElement).fontSize) || 16;
    const minW = minCellWidthRem * rootFontSize;
    const minH = minCellHeightRem * rootFontSize;

    const cols = Math.min(
      maxCols,
      Math.max(minCols, Math.floor((width + gapPx) / (minW + gapPx))),
    );
    const rows = Math.min(
      maxRows,
      Math.max(minRows, Math.floor((height + gapPx) / (minH + gapPx))),
    );

    setSize((prev) =>
      prev.cols === cols &&
      prev.rows === rows &&
      prev.width === width &&
      prev.height === height
        ? prev
        : { cols, rows, width, height },
    );
  };

  // Sin lista de dependencias a propósito: se ejecuta tras cada render y solo
  // hace trabajo cuando el elemento medido ha cambiado.
  useEffect(() => {
    const element = ref.current;
    if (element === observado.current) return;
    observador.current?.disconnect();
    observador.current = null;
    observado.current = element;
    if (!element) return;
    recalcularRef.current();
    const observer = new ResizeObserver(() => recalcularRef.current());
    observer.observe(element);
    observador.current = observer;
  });

  useEffect(() => () => observador.current?.disconnect(), []);

  // La escala de letra cambia el valor de 1 rem: hay que volver a medir.
  useEffect(() => {
    recalcularRef.current();
  }, [
    escalaLetra,
    minCellWidthRem,
    minCellHeightRem,
    gapPx,
    minCols,
    maxCols,
    minRows,
    maxRows,
  ]);

  return {
    cols: size.cols,
    rows: size.rows,
    pageSize: size.cols * size.rows,
    width: size.width,
    height: size.height,
  };
}
