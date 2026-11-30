import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireSelfEstudiante } from "./lib/auth";

const emocionValidator = v.object({
  _id: v.id("catalogoEmociones"),
  nombre: v.string(),
  orden: v.number(),
});

const estadoGuardadoValidator = v.union(
  v.null(),
  v.object({
    emocionId: v.id("catalogoEmociones"),
    nombre: v.string(),
  }),
);

function validarFecha(fecha: string): void {
  const parsed = new Date(`${fecha}T00:00:00.000Z`);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(fecha) ||
    Number.isNaN(parsed.getTime()) ||
    parsed.toISOString().slice(0, 10) !== fecha
  ) {
    throw new Error("La fecha debe tener el formato YYYY-MM-DD");
  }
}

function fechaEnMadrid(timestamp: number): string {
  const partes = new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: "Europe/Madrid",
  }).formatToParts(new Date(timestamp));
  const parte = (tipo: Intl.DateTimeFormatPartTypes) => {
    const valor = partes.find((item) => item.type === tipo)?.value;
    if (valor === undefined) {
      throw new Error(`No se pudo calcular la fecha local (${tipo})`);
    }
    return valor;
  };

  return `${parte("year")}-${parte("month")}-${parte("day")}`;
}

export const miEstado = query({
  args: { fechaRegistro: v.string() },
  returns: v.object({
    emociones: v.array(emocionValidator),
    guardada: estadoGuardadoValidator,
  }),
  handler: async (ctx, args) => {
    validarFecha(args.fechaRegistro);
    const estudiante = await requireSelfEstudiante(ctx);
    const configuracion = await ctx.db
      .query("configuracionesVisuales")
      .withIndex("by_estudiante", (q) =>
        q.eq("estudianteId", estudiante._id),
      )
      .unique();
    const limite =
      configuracion?.rangoEmociones === "ampliado" ? 6 : 3;
    const catalogo = await ctx.db
      .query("catalogoEmociones")
      .withIndex("by_orden")
      .order("asc")
      .take(6);
    const emociones = catalogo.slice(0, limite).map(({ _id, nombre, orden }) => ({
      _id,
      nombre,
      orden,
    }));

    const registro = await ctx.db
      .query("estadosEmocionales")
      .withIndex("by_estudiante_and_fecha", (q) =>
        q
          .eq("estudianteId", estudiante._id)
          .eq("fechaRegistro", args.fechaRegistro),
      )
      .unique();
    const emocionGuardada =
      registro === null
        ? null
        : await ctx.db.get("catalogoEmociones", registro.emocionId);

    return {
      emociones,
      guardada:
        registro === null || emocionGuardada === null
          ? null
          : {
              emocionId: registro.emocionId,
              nombre: emocionGuardada.nombre,
            },
    };
  },
});

export const registrar = mutation({
  args: {
    fechaRegistro: v.string(),
    emocionId: v.id("catalogoEmociones"),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    validarFecha(args.fechaRegistro);
    if (args.fechaRegistro !== fechaEnMadrid(Date.now())) {
      throw new Error("Solo puedes registrar tu estado de ánimo de hoy");
    }

    const estudiante = await requireSelfEstudiante(ctx);
    const configuracion = await ctx.db
      .query("configuracionesVisuales")
      .withIndex("by_estudiante", (q) =>
        q.eq("estudianteId", estudiante._id),
      )
      .unique();
    if (configuracion?.permiteDecirComoSeSiente === false) {
      throw new Error("Esta pantalla no está activada en tu configuración");
    }

    const registroExistente = await ctx.db
      .query("estadosEmocionales")
      .withIndex("by_estudiante_and_fecha", (q) =>
        q
          .eq("estudianteId", estudiante._id)
          .eq("fechaRegistro", args.fechaRegistro),
      )
      .unique();

    const limite =
      configuracion?.rangoEmociones === "ampliado" ? 6 : 3;
    const emocionesPermitidas = await ctx.db
      .query("catalogoEmociones")
      .withIndex("by_orden")
      .order("asc")
      .take(limite);
    if (!emocionesPermitidas.some((emocion) => emocion._id === args.emocionId)) {
      throw new Error("La emoción no está disponible en tu configuración");
    }

    if (registroExistente === null) {
      await ctx.db.insert("estadosEmocionales", {
        estudianteId: estudiante._id,
        fechaRegistro: args.fechaRegistro,
        emocionId: args.emocionId,
      });
    } else {
      await ctx.db.patch("estadosEmocionales", registroExistente._id, {
        emocionId: args.emocionId,
      });
    }
    return null;
  },
});
