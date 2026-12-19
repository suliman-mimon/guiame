import { ConvexError, v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import { action, internalMutation, internalQuery, query } from "./_generated/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { internal } from "./_generated/api";
import type { Doc } from "./_generated/dataModel";
import { estudianteConPermisoCrearTareas, getCurrentUser, requireTutorOrAdmin } from "./lib/auth";
import { ARASAAC_DE_PLACEHOLDER, CATALOGO_ARASAAC, urlArasaac } from "./lib/arasaac";

// Catálogo de pictogramas del sistema (RF2.4, RI2.4) para el asistente
// «Nueva actividad» del panel (W4).

export const imagenValidator = v.object({
  _id: v.id("imagenes"),
  textoAlternativo: v.string(),
  ubicacionArchivo: v.string(),
  arasaacId: v.optional(v.string()),
});

// Pictogramas de ARASAAC que hay en `imagenes`, uno por pictograma y en orden
// alfabético. El tutor elige de aquí el pictograma principal y el de cada paso.
export const catalogo = query({
  args: {},
  returns: v.array(imagenValidator),
  handler: async (ctx) => {
    await requireTutorOrAdmin(ctx);
    // La tabla es pequeña (el catálogo y las imágenes del seed).
    const imagenes = await ctx.db.query("imagenes").take(2000);
    const vistos = new Set<string>();
    const resultado = [];
    for (const imagen of imagenes) {
      if (imagen.arasaacId === undefined || vistos.has(imagen.arasaacId)) continue;
      vistos.add(imagen.arasaacId);
      resultado.push({
        _id: imagen._id,
        textoAlternativo: imagen.textoAlternativo,
        ubicacionArchivo: imagen.ubicacionArchivo,
        arasaacId: imagen.arasaacId,
      });
    }
    return resultado.sort((a, b) => a.textoAlternativo.localeCompare(b.textoAlternativo, "es"));
  },
});

// Las imágenes que pide una pantalla (pictogramas de actividades y pasos), para
// cualquiera con sesión: el alumno las necesita en «Hoy» y en el paso a paso.
export const porIds = query({
  args: { ids: v.array(v.id("imagenes")) },
  returns: v.array(imagenValidator),
  handler: async (ctx, { ids }) => {
    if ((await getAuthUserId(ctx)) === null) {
      throw new Error("No autorizado: inicia sesión");
    }
    if (ids.length > 200) throw new Error("Demasiadas imágenes en una sola consulta");
    const resultado = [];
    for (const id of new Set(ids)) {
      const imagen = await ctx.db.get("imagenes", id);
      if (imagen === null) continue;
      resultado.push({
        _id: imagen._id,
        textoAlternativo: imagen.textoAlternativo,
        ubicacionArchivo: imagen.ubicacionArchivo,
        arasaacId: imagen.arasaacId,
      });
    }
    return resultado;
  },
});

// Añade los pictogramas del catálogo que falten y arregla las imágenes
// provisionales del seed (/placeholder/...), que no existen, apuntándolas a su
// pictograma de ARASAAC. Se puede repetir sin duplicar nada.
export async function asegurarCatalogo(ctx: MutationCtx): Promise<void> {
  const imagenes = await ctx.db.query("imagenes").take(2000);
  const conArasaac = new Set(
    imagenes.flatMap((i) => (i.arasaacId === undefined ? [] : [i.arasaacId])),
  );

  const textoDelCatalogo = new Map(CATALOGO_ARASAAC.map(([texto, id]) => [id, texto]));

  for (const imagen of imagenes) {
    if (!imagen.ubicacionArchivo.startsWith("/placeholder/")) continue;
    const arasaacId = ARASAAC_DE_PLACEHOLDER[imagen.textoAlternativo];
    if (arasaacId === undefined) continue;
    await ctx.db.patch("imagenes", imagen._id, {
      arasaacId,
      ubicacionArchivo: urlArasaac(arasaacId),
      textoAlternativo:
        textoDelCatalogo.get(arasaacId) ?? imagen.textoAlternativo.split("_").join(" "),
    });
    conArasaac.add(arasaacId);
  }

  for (const [texto, arasaacId] of CATALOGO_ARASAAC) {
    if (conArasaac.has(arasaacId)) continue;
    await ctx.db.insert("imagenes", {
      textoAlternativo: texto,
      ubicacionArchivo: urlArasaac(arasaacId),
      arasaacId,
    });
    conArasaac.add(arasaacId);
  }
}

// `npx convex run imagenes:sembrarCatalogo`
export const sembrarCatalogo = internalMutation({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    await asegurarCatalogo(ctx);
    return null;
  },
});

const resultadoArasaac = v.object({ arasaacId: v.string(), nombre: v.string() });
type ResultadoArasaac = { arasaacId: string; nombre: string };
type ImagenArasaac = Pick<Doc<"imagenes">, "_id" | "arasaacId" | "textoAlternativo" | "ubicacionArchivo">;

async function comprobarPermisoPictogramas(ctx: QueryCtx | MutationCtx) {
  const usuario = await getCurrentUser(ctx);
  if (
    !usuario ||
    (usuario.kind === "estudiante" && !(await estudianteConPermisoCrearTareas(ctx))) ||
    (usuario.kind === "tutor" && (await ctx.db.get("users", usuario.userId))?.estadoCuenta === "inactivo")
  ) {
    throw new ConvexError("Tu cuenta no tiene permiso para buscar pictogramas.");
  }
}

function porArasaacId(ctx: QueryCtx | MutationCtx, arasaacId: string) {
  // El esquema actual no tiene índice por arasaacId. Buscar antes de insertar evita duplicados.
  return ctx.db.query("imagenes")
    // eslint-disable-next-line @convex-dev/no-filter-in-query
    .filter((q) => q.eq(q.field("arasaacId"), arasaacId))
    .first();
}

function datosImagen({ _id, arasaacId, textoAlternativo, ubicacionArchivo }: Doc<"imagenes">): ImagenArasaac {
  return { _id, arasaacId, textoAlternativo, ubicacionArchivo };
}

export const consultarPictogramaGuardado = internalQuery({
  args: { arasaacId: v.optional(v.string()) },
  returns: v.union(v.null(), imagenValidator),
  handler: async (ctx, { arasaacId }) => {
    await comprobarPermisoPictogramas(ctx);
    const imagen = arasaacId ? await porArasaacId(ctx, arasaacId) : null;
    return imagen ? datosImagen(imagen) : null;
  },
});

export const registrarPictogramaArasaac = internalMutation({
  args: { pictograma: resultadoArasaac },
  returns: imagenValidator,
  handler: async (ctx, { pictograma }) => {
    await comprobarPermisoPictogramas(ctx);
    const { arasaacId, nombre } = pictograma;
    const existente = await porArasaacId(ctx, arasaacId);
    if (existente) return datosImagen(existente);

    const imagen = { arasaacId, textoAlternativo: nombre, ubicacionArchivo: urlArasaac(arasaacId) };
    const _id = await ctx.db.insert("imagenes", imagen);
    return { _id, ...imagen };
  },
});

function leerPictograma(valor: unknown): ResultadoArasaac | null {
  if (!valor || typeof valor !== "object" || !("_id" in valor) ||
      typeof valor._id !== "number" || !Number.isSafeInteger(valor._id) || valor._id < 1 ||
      !("keywords" in valor) || !Array.isArray(valor.keywords)) return null;

  for (const keyword of valor.keywords as unknown[]) {
    if (!keyword || typeof keyword !== "object" || !("keyword" in keyword) ||
        typeof keyword.keyword !== "string") continue;
    const nombre = keyword.keyword.trim().slice(0, 100);
    if (nombre) return { arasaacId: String(valor._id), nombre };
  }
  return null;
}

async function consultarArasaac(ruta: string): Promise<unknown> {
  try {
    const respuesta = await fetch(`https://api.arasaac.org/v1/pictograms/es/${ruta}`, {
      signal: AbortSignal.timeout(6000),
    });
    if (respuesta.status === 404) return null;
    if (respuesta.ok) return await respuesta.json();
  } catch {
    // Conservamos el catálogo local si falla la API externa.
  }
  throw new ConvexError("ARASAAC no está disponible. Puedes usar los pictogramas guardados.");
}

export const buscarEnArasaac = action({
  args: { texto: v.string() },
  returns: v.array(resultadoArasaac),
  handler: async (ctx, { texto }): Promise<ResultadoArasaac[]> => {
    const termino = texto.trim().replace(/\bgym\b/gi, "gimnasio");
    if (termino.length < 2 || termino.length > 100 || !/[\p{L}\p{N}]/u.test(termino)) {
      throw new ConvexError("Escribe entre 2 y 100 caracteres para buscar.");
    }
    await ctx.runQuery(internal.imagenes.consultarPictogramaGuardado, {});
    const datos = await consultarArasaac(`search/${encodeURIComponent(termino)}`);
    if (datos === null) return [];
    if (!Array.isArray(datos)) throw new ConvexError("ARASAAC devolvió una respuesta inesperada.");

    const resultados = new Map<string, ResultadoArasaac>();
    for (const item of datos) {
      const pictograma = leerPictograma(item);
      if (pictograma && !resultados.has(pictograma.arasaacId)) {
        resultados.set(pictograma.arasaacId, pictograma);
      }
      if (resultados.size === 24) break;
    }
    return [...resultados.values()];
  },
});

export const importarPictograma = action({
  args: { arasaacId: v.string() },
  returns: imagenValidator,
  handler: async (ctx, { arasaacId }): Promise<ImagenArasaac> => {
    if (!/^[1-9]\d{0,14}$/.test(arasaacId)) throw new ConvexError("Pictograma no válido.");
    const existente = await ctx.runQuery(internal.imagenes.consultarPictogramaGuardado, { arasaacId });
    if (existente) return existente;

    const pictograma = leerPictograma(await consultarArasaac(arasaacId));
    if (pictograma?.arasaacId !== arasaacId) {
      throw new ConvexError("No se encontró el pictograma elegido.");
    }
    return await ctx.runMutation(internal.imagenes.registrarPictogramaArasaac, { pictograma });
  },
});
