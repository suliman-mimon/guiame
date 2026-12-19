"use client";

import { useEffect, useState, type RefObject } from "react";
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
  });

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    function recalcular() {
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
        prev.cols === cols && prev.rows === rows ? prev : { cols, rows },
      );
    }

    recalcular();
    const observer = new ResizeObserver(recalcular);
    observer.observe(element);
    return () => observer.disconnect();
  }, [
    ref,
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
  };
}
