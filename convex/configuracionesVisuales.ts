import { aspectoBotonesValidator } from "./lib/aspectoBotones";
import { ASPECTO_BOTONES_PREDETERMINADO } from "../src/lib/aspectoBotones";
import { v } from "convex/values";
import { query, mutation, type QueryCtx, type MutationCtx } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import {
  getCurrentUser,
  requireSelfEstudiante,
  requireVeAlEstudianteOrAdmin,
} from "./lib/auth";

// RI3.1. Configuración visual y permisos del alumno (GM-10).
//
// RF4.1 (cambiar colores), RF4.2 (tamaño de letra) y RF4.3 (apoyo visual:
// pictograma/texto/vídeo/audio, cada uno activable por separado, con la
// regla de que siempre debe quedar visible el texto o los pictogramas).
// Los 4 "permite*" y rangoEmociones son los permisos del alumno y el rango
// de emociones añadidos tras la Propuesta (ver comentario de la tabla en
// schema.ts); esta ficha solo los guarda y los expone, sin aplicarlos
// todavía en las pantallas que algún día los consultarán
// (realizaciones.listarAgenda para permiteVerSemana, actividades.crear
// para permiteCrearTareas) — eso queda, a propósito, para quien construya
// esas pantallas.

const paletaColorValidator = v.union(
  v.literal("crema"),
  v.literal("alto_contraste"),
  v.literal("azul_calma"),
  v.literal("noche"),
);

const escalaLetraValidator = v.union(
  v.literal("pequena"),
  v.literal("normal"),
  v.literal("grande"),
);

const rangoEmocionesValidator = v.union(
  v.literal("basico"),
  v.literal("ampliado"),
);

// Campos de la tabla sin los campos de sistema (_id, _creationTime).
const configuracionVisualFields = {
  estudianteId: v.id("estudiantes"),
  paletaColor: paletaColorValidator,
  escalaLetra: escalaLetraValidator,
  aspectoBotones: aspectoBotonesValidator,
  mostrarCuentaAtras: v.boolean(),
  mostrarPictograma: v.boolean(),
  mostrarTexto: v.boolean(),
  mostrarVideo: v.boolean(),
  mostrarAudio: v.boolean(),
  rangoEmociones: rangoEmocionesValidator,
  permiteVerSemana: v.boolean(),
  permiteCambiarColores: v.boolean(),
  permiteDecirComoSeSiente: v.boolean(),
  permiteCrearTareas: v.boolean(),
};

const configuracionVisualValidator = v.object(configuracionVisualFields);

function aCampos(doc: Doc<"configuracionesVisuales">) {
  const aspecto = doc.aspectoBotones ?? ASPECTO_BOTONES_PREDETERMINADO;
  const tamano = aspecto.tamano === "gigante" ? "grande" : aspecto.tamano;

  return {
    estudianteId: doc.estudianteId,
    paletaColor: doc.paletaColor,
    escalaLetra: doc.escalaLetra === "muy_grande" ? "grande" as const : doc.escalaLetra,
    aspectoBotones: { tamano, forma: aspecto.forma },
    mostrarCuentaAtras: doc.mostrarCuentaAtras ?? false,
    mostrarPictograma: doc.mostrarPictograma,
    mostrarTexto: doc.mostrarTexto,
    mostrarVideo: doc.mostrarVideo,
    mostrarAudio: doc.mostrarAudio,
    rangoEmociones: doc.rangoEmociones,
    permiteVerSemana: doc.permiteVerSemana,
    permiteCambiarColores: doc.permiteCambiarColores,
    permiteDecirComoSeSiente: doc.permiteDecirComoSeSiente,
    permiteCrearTareas: doc.permiteCrearTareas,
  };
}

// Ver la configuración de un alumno la puede pedir el propio alumno o un
// tutor/administrador autorizado a verlo (mismo criterio que
// requireVeAlEstudianteOrAdmin). No se duplica como helper exportado en
// lib/auth.ts porque, de momento, solo lo necesita esta ficha.
async function requireVerConfiguracion(
  ctx: QueryCtx | MutationCtx,
  estudianteId: Id<"estudiantes">,
): Promise<void> {
  const current = await getCurrentUser(ctx);
  if (current !== null && current.kind === "estudiante") {
    if (current.estudiante._id !== estudianteId) {
      throw new Error(
        "No autorizado: solo puedes ver tu propia configuración",
      );
    }
    return;
  }

  await requireVeAlEstudianteOrAdmin(ctx, estudianteId);
}

export function cargarConfiguracion(
  ctx: QueryCtx | MutationCtx,
  estudianteId: Id<"estudiantes">,
) {
  return ctx.db.query("configuracionesVisuales")
    .withIndex("by_estudiante", q => q.eq("estudianteId", estudianteId))
    .unique();
}

export const obtener = query({
  args: { estudianteId: v.id("estudiantes") },
  returns: v.union(v.null(), configuracionVisualValidator),
  handler: async (ctx, args) => {
    await requireVerConfiguracion(ctx, args.estudianteId);

    const doc = await cargarConfiguracion(ctx, args.estudianteId);

    if (doc === null) return null;
    return aCampos(doc);
  },
});

// Igual que obtener, pero para que el propio estudiante consulte su
// configuración sin tener que conocer (ni poder falsear) su estudianteId:
// se deriva de la sesión con requireSelfEstudiante. Pedida por Pablo en el
// #13: sin esto, el lado del alumno no tiene cómo pedir su configuración.
export const miConfiguracion = query({
  args: {},
  returns: v.union(v.null(), configuracionVisualValidator),
  handler: async (ctx) => {
    const estudiante = await requireSelfEstudiante(ctx);

    const doc = await cargarConfiguracion(ctx, estudiante._id);

    if (doc === null) return null;
    return aCampos(doc);
  },
});

export const actualizar = mutation({
  args: {
    estudianteId: v.id("estudiantes"),
    paletaColor: v.optional(paletaColorValidator),
    escalaLetra: v.optional(escalaLetraValidator),
    mostrarCuentaAtras: v.optional(v.boolean()),
    mostrarPictograma: v.optional(v.boolean()),
    mostrarTexto: v.optional(v.boolean()),
    mostrarVideo: v.optional(v.boolean()),
    mostrarAudio: v.optional(v.boolean()),
    rangoEmociones: v.optional(rangoEmocionesValidator),
    permiteVerSemana: v.optional(v.boolean()),
    permiteCambiarColores: v.optional(v.boolean()),
    permiteDecirComoSeSiente: v.optional(v.boolean()),
    permiteCrearTareas: v.optional(v.boolean()),
  },
  returns: configuracionVisualValidator,
  handler: async (ctx, args) => {
    // Solo tutor/administrador autorizado a ver a este alumno puede
    // cambiar su configuración visual y sus permisos.
    await requireVeAlEstudianteOrAdmin(ctx, args.estudianteId);

    const { estudianteId, ...cambios } = args;

    const existente = await cargarConfiguracion(ctx, estudianteId);

    if (existente === null) {
      // No hay fila todavía para este alumno: se crea, pero exigiendo el
      // objeto completo. No inventamos valores por defecto para campos de
      // negocio (p.ej. paletaColor) porque esa es una decisión de
      // producto, no nuestra. En la práctica, convex/seed.ts ya crea esta
      // fila completa para cada alumno de ejemplo al darlo de alta, así
      // que este camino solo se ejerce si algún día se crea un alumno
      // real sin pasar por el seed.
      const camposFaltantes = (
        [
          ["paletaColor", cambios.paletaColor],
          ["escalaLetra", cambios.escalaLetra],
          ["mostrarPictograma", cambios.mostrarPictograma],
          ["mostrarTexto", cambios.mostrarTexto],
          ["mostrarVideo", cambios.mostrarVideo],
          ["mostrarAudio", cambios.mostrarAudio],
          ["rangoEmociones", cambios.rangoEmociones],
          ["permiteVerSemana", cambios.permiteVerSemana],
          ["permiteCambiarColores", cambios.permiteCambiarColores],
          ["permiteDecirComoSeSiente", cambios.permiteDecirComoSeSiente],
          ["permiteCrearTareas", cambios.permiteCrearTareas],
        ] as const
      )
        .filter(([, valor]) => valor === undefined)
        .map(([nombre]) => nombre);

      if (camposFaltantes.length > 0) {
        throw new Error(
          `Este alumno todavía no tiene configuración visual: para crearla hay que enviar todos los campos. Faltan: ${camposFaltantes.join(", ")}`,
        );
      }

      const mostrarTexto = cambios.mostrarTexto!;
      const mostrarPictograma = cambios.mostrarPictograma!;
      if (!mostrarTexto && !mostrarPictograma) {
        throw new Error(
          "No se puede guardar: siempre debe quedar visible el texto o los pictogramas (RF4.3)",
        );
      }

      const id = await ctx.db.insert("configuracionesVisuales", {
        estudianteId,
        paletaColor: cambios.paletaColor!,
        escalaLetra: cambios.escalaLetra!,
        mostrarCuentaAtras: cambios.mostrarCuentaAtras ?? false,
        mostrarPictograma,
        mostrarTexto,
        mostrarVideo: cambios.mostrarVideo!,
        mostrarAudio: cambios.mostrarAudio!,
        rangoEmociones: cambios.rangoEmociones!,
        permiteVerSemana: cambios.permiteVerSemana!,
        permiteCambiarColores: cambios.permiteCambiarColores!,
        permiteDecirComoSeSiente: cambios.permiteDecirComoSeSiente!,
        permiteCrearTareas: cambios.permiteCrearTareas!,
      });
      const creado = await ctx.db.get("configuracionesVisuales", id);
      return aCampos(creado!);
    }

    // Actualización parcial sobre una fila ya existente: solo se tocan
    // los campos enviados.
    const mostrarTextoResultante = cambios.mostrarTexto ?? existente.mostrarTexto;
    const mostrarPictogramaResultante =
      cambios.mostrarPictograma ?? existente.mostrarPictograma;
    if (!mostrarTextoResultante && !mostrarPictogramaResultante) {
      throw new Error(
        "No se puede guardar: siempre debe quedar visible el texto o los pictogramas (RF4.3)",
      );
    }

    await ctx.db.patch("configuracionesVisuales", existente._id, cambios);
    const actualizado = await ctx.db.get("configuracionesVisuales", existente._id);
    return aCampos(actualizado!);
  },
});

// GM-37 · «Mis colores»: el propio alumno cambia su paleta y su tamaño de
// letra (HU-07), pero solo si el tutor le ha dado el permiso
// permiteCambiarColores (HU-08, GM-48). El estudianteId sale de la sesión,
// así que nadie puede cambiar la configuración de otro alumno, y solo se
// pueden tocar estos dos campos: formatos y permisos siguen siendo del tutor.
export const actualizarMisColores = mutation({
  args: {
    paletaColor: v.optional(paletaColorValidator),
    escalaLetra: v.optional(escalaLetraValidator),
  },
  returns: configuracionVisualValidator,
  handler: async (ctx, args) => {
    const estudiante = await requireSelfEstudiante(ctx);

    const existente = await ctx.db
      .query("configuracionesVisuales")
      .withIndex("by_estudiante", (q) => q.eq("estudianteId", estudiante._id))
      .unique();

    if (existente === null) {
      throw new Error(
        "Todavía no tienes configuración: pídele a tu tutor o tutora que la cree",
      );
    }
    if (!existente.permiteCambiarColores) {
      throw new Error(
        "No autorizado: tu tutor o tutora no te ha dado permiso para cambiar los colores",
      );
    }

    const cambios: Partial<Pick<Doc<"configuracionesVisuales">, "paletaColor" | "escalaLetra">> = {};
    if (args.paletaColor !== undefined) cambios.paletaColor = args.paletaColor;
    if (args.escalaLetra !== undefined) cambios.escalaLetra = args.escalaLetra;

    await ctx.db.patch("configuracionesVisuales", existente._id, cambios);
    const actualizado = await ctx.db.get("configuracionesVisuales", existente._id);
    return aCampos(actualizado!);
  },
});

async function guardarPreferenciaAlumno(
  ctx: MutationCtx,
  cambios: Partial<Pick<Doc<"configuracionesVisuales">, "mostrarCuentaAtras" | "aspectoBotones">>,
) {
  const estudiante = await requireSelfEstudiante(ctx);
  const existente = await cargarConfiguracion(ctx, estudiante._id);
  if (existente) {
    await ctx.db.patch("configuracionesVisuales", existente._id, cambios);
    return;
  }
  await ctx.db.insert("configuracionesVisuales", {
    estudianteId: estudiante._id,
    paletaColor: "crema",
    escalaLetra: "normal",
    mostrarPictograma: true,
    mostrarTexto: true,
    mostrarVideo: false,
    mostrarAudio: false,
    rangoEmociones: "basico",
    // Conserva los permisos efectivos del alumno sin ficha previa.
    permiteVerSemana: true,
    permiteCambiarColores: false,
    permiteDecirComoSeSiente: true,
    permiteCrearTareas: false,
    ...cambios,
  });
}

export const actualizarMiCuentaAtras = mutation({
  args: { mostrarCuentaAtras: v.boolean() },
  returns: v.null(),
  handler: async (ctx, args) => {
    await guardarPreferenciaAlumno(ctx, args);
    return null;
  },
});

export const actualizarMisBotones = mutation({
  args: { aspectoBotones: aspectoBotonesValidator },
  returns: v.null(),
  handler: async (ctx, args) => {
    await guardarPreferenciaAlumno(ctx, args);
    return null;
  },
});
