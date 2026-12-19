import {
  buscarEnArasaac,
  consultarPictogramaGuardado,
  importarPictograma,
  registrarPictogramaArasaac,
} from "../convex/imagenes.ts";
import assert from "node:assert/strict";
import test from "node:test";
import { registrar, miEstado } from "../convex/estadosEmocionales.ts";
import { actualizarMiCuentaAtras, actualizarMisBotones, miConfiguracion } from "../convex/configuracionesVisuales.ts";
import { sugerirPictogramas } from "../src/components/estudiante/sugerirPictogramas.ts";
import { modificar } from "../convex/actividades.ts";
import { asignar, miAgenda, obtenerDetalle } from "../convex/realizaciones.ts";
import { catalogo, crear } from "../convex/tareasAlumno.ts";
import {
  fechaHoraTareaEnMadrid,
  rangoDiaMadrid,
} from "../src/components/estudiante/horario.ts";

const inicio = Date.parse("2026-11-27T08:00:00+01:00");
const minuto = 60000;
const args = {
  titulo: "  Leer un cuento  ",
  imagenId: "leer",
  fInicioProgramada: inicio,
};
const agendaDia = { inicio, fin: inicio + 120 * minuto };

function preparar(t) {
  t.mock.method(Date, "now", () => inicio - 60 * minuto);
  const datos = {
    users: [
      { _id: "alumna" },
      { _id: "otro" },
      { _id: "tutor" },
      { _id: "baja", estadoCuenta: "inactivo" },
    ],
    estudiantes: [
      { _id: "e1", userId: "alumna" },
      { _id: "e2", userId: "otro" },
      { _id: "e3", userId: "baja" },
    ],
    tutores: [{ _id: "t1", userId: "tutor" }],
    vinculosDirectos: [{ tutorId: "t1", estudianteId: "e1" }],
    configuracionesVisuales: [
      { estudianteId: "e1", permiteCrearTareas: true },
      { estudianteId: "e3", permiteCrearTareas: true },
    ],
    imagenes: [
      { _id: "leer", arasaacId: "7141", textoAlternativo: "Leer" },
      { _id: "provisional" },
    ],
    actividades: [
      {
        _id: "a-tutor",
        titulo: "Asignada",
        creadoPor: "tutor",
        imagenId: "leer",
        tipoActividad: "academica",
      },
    ],
    estadosEmocionales: [],
    catalogoEmociones: [{ _id: "feliz", nombre: "Feliz", orden: 0 }, { _id: "triste", nombre: "Triste", orden: 1 }],
    realizaciones: [],
    pasos: [],
  };
  const db = {
    get: async (tabla, id) =>
      datos[tabla].find((doc) => doc._id === id) ?? null,
    insert: async (tabla, campos) => {
      const _id = `${tabla}-${datos[tabla].length}`;
      datos[tabla].push({ _id, ...campos });
      return _id;
    },
    patch: async (tabla, id, cambios) => {
      Object.assign(datos[tabla].find((doc) => doc._id === id), cambios);
    },
    query: (tabla) => ({
      take: async (n) => datos[tabla].slice(0, n),
      filter: (predicado) => ({
        first: async () => datos[tabla].find((doc) =>
          predicado({ field: (campo) => doc[campo], eq: (a, b) => a === b })) ?? null,
      }),
      withIndex: (_indice, seleccionar) => {
        let filas = datos[tabla];
        const condiciones = {
          eq: (campo, valor) => {
            filas = filas.filter((doc) => doc[campo] === valor);
            return condiciones;
          },
          gte: (campo, valor) => {
            filas = filas.filter((doc) => doc[campo] >= valor);
            return condiciones;
          },
          lt: (campo, valor) => {
            filas = filas.filter((doc) => doc[campo] < valor);
            return condiciones;
          },
        };
        seleccionar?.(condiciones);
        return {
          order: () => ({ take: async (n) => filas.slice(0, n) }),
          unique: async () => filas[0] ?? null,
          collect: async () => filas,
        };
      },
    }),
  };
  const contexto = (usuario) => ({
    db,
    auth: {
      getUserIdentity: async () =>
        usuario ? { subject: `${usuario}|sesion` } : null,
    },
  });
  return { datos, contexto };
}

function sinEscrituras(datos) {
  assert.equal(datos.actividades.length, 1);
  assert.equal(datos.pasos.length, 0);
  assert.equal(datos.realizaciones.length, 0);
}

test("con permiso crea actividad, paso y realización propia y aparece en miAgenda", async (t) => {
  const { contexto, datos } = preparar(t);
  const ctx = contexto("alumna");
  const id = await crear._handler(ctx, args);
  const tarea = datos.realizaciones[0];
  const actividad = datos.actividades.at(-1);
  assert.equal(tarea._id, id);
  assert.equal(tarea.estudianteId, "e1");
  assert.equal(tarea.origen, "propia");
  assert.equal("asignadoPor" in tarea, false);
  assert.equal(tarea.fFinProgramada - tarea.fInicioProgramada, 30 * minuto);
  assert.equal(tarea.actividadId, actividad._id);
  assert.equal(actividad.creadoPor, "alumna");
  assert.equal(actividad.titulo, "Leer un cuento");
  assert.equal(actividad.tipoActividad, "del_estudiante");
  const [entrada] = await miAgenda._handler(ctx, agendaDia);
  assert.equal(entrada.realizacionId, id);
  assert.equal(entrada.imagenId, "leer");
  const detalle = await obtenerDetalle._handler(ctx, { realizacionId: id });
  assert.deepEqual(
    detalle.pasos.map((p) => [p.texto, p.imagenId, p.orden]),
    [["Leer un cuento", "leer", 0]],
  );
  assert.deepEqual(await miAgenda._handler(contexto("otro"), agendaDia), []);
});

test("sin sesión, rol de tutor, permiso ausente, permiso desactivado y cuenta inactiva se rechazan", async (t) => {
  const { contexto, datos } = preparar(t);
  for (const usuario of [null, "tutor", "otro", "baja"]) {
    await assert.rejects(
      crear._handler(contexto(usuario), args),
      /No autorizado|permiso/,
    );
  }
  datos.configuracionesVisuales[0].permiteCrearTareas = false;
  await assert.rejects(crear._handler(contexto("alumna"), args), /permiso/);
  assert.deepEqual(await catalogo._handler(contexto("alumna"), {}), []);
  sinEscrituras(datos);
});

test("la mutación pública no admite un destinatario y el handler deriva su identidad", async (t) => {
  const { contexto, datos } = preparar(t);
  const validator = JSON.parse(crear.exportArgs());
  assert.equal(Object.hasOwn(validator.value, "estudianteId"), false);
  await crear._handler(contexto("alumna"), { ...args, estudianteId: "e2" });
  assert.equal(datos.realizaciones[0].estudianteId, "e1");
  await assert.rejects(
    modificar._handler(contexto("otro"), {
      actividadId: datos.actividades.at(-1)._id,
    }),
    /No autorizado/,
  );
});

test("valida título, fecha y pictograma antes de insertar registros", async (t) => {
  const { contexto, datos } = preparar(t);
  const ctx = contexto("alumna");
  await assert.rejects(
    crear._handler(ctx, { ...args, titulo: "   " }),
    /título/,
  );
  await assert.rejects(
    crear._handler(ctx, { ...args, titulo: "x".repeat(121) }),
    /título/,
  );
  for (const valor of [Infinity, NaN, inicio + 1, inicio - 120 * minuto]) {
    await assert.rejects(
      crear._handler(ctx, { ...args, fInicioProgramada: valor }),
      /fecha/,
    );
  }
  for (const imagenId of ["inexistente", "provisional"]) {
    await assert.rejects(
      crear._handler(ctx, { ...args, imagenId }),
      /pictograma/,
    );
  }
  assert.deepEqual(await catalogo._handler(ctx, {}), [
    { id: "leer", nombre: "Leer", arasaacId: "7141" },
  ]);
  sinEscrituras(datos);
});

test("el horario bloquea solapamientos en ambos sentidos y conserva asignaciones profesionales", async (t) => {
  const { contexto, datos } = preparar(t);
  const ctxTutor = contexto("tutor");
  const ctxAlumno = contexto("alumna");
  const asignacion = (fInicioProgramada) => ({
    actividadId: "a-tutor",
    asignaciones: [
      {
        estudianteId: "e1",
        fInicioProgramada,
        fFinProgramada: fInicioProgramada + 30 * minuto,
      },
    ],
  });
  await asignar._handler(ctxTutor, asignacion(inicio));
  await assert.rejects(
    crear._handler(ctxAlumno, { ...args, fInicioProgramada: inicio + minuto }),
    /Ya tienes/,
  );
  assert.equal(datos.actividades.length, 1);
  assert.equal(datos.pasos.length, 0);
  await crear._handler(ctxAlumno, {
    ...args,
    fInicioProgramada: inicio + 30 * minuto,
  });
  await assert.rejects(
    asignar._handler(ctxTutor, asignacion(inicio + 45 * minuto)),
    /solapa/,
  );
  assert.equal(datos.realizaciones.length, 2);
  assert.equal(datos.realizaciones[0].asignadoPor, "t1");
  assert.deepEqual(
    (await miAgenda._handler(ctxAlumno, agendaDia)).map((a) => a.tipoActividad),
    ["academica", "del_estudiante"],
  );
});

test("las horas se interpretan en Madrid y se rechazan fechas inexistentes o ambiguas", () => {
  assert.equal(fechaHoraTareaEnMadrid("2026-11-27", "08:00"), inicio);
  assert.equal(fechaHoraTareaEnMadrid("2026-02-30", "08:00"), null);
  assert.equal(fechaHoraTareaEnMadrid("2026-03-29", "02:30"), null);
  assert.equal(fechaHoraTareaEnMadrid("2026-10-25", "02:30"), null);
  for (const [dia, horas] of [
    ["2026-03-29", 23],
    ["2026-10-25", 25],
  ]) {
    const { inicio, fin } = rangoDiaMadrid(dia);
    assert.equal(fin - inicio, horas * 60 * minuto);
  }
});

test("una sesión cancelada no ocupa el horario ni reaparece en la agenda", async (t) => {
  const { contexto, datos } = preparar(t);
  datos.realizaciones.push({
    _id: "cancelada",
    estudianteId: "e1",
    actividadId: "a-tutor",
    asignadoPor: "t1",
    fInicioProgramada: inicio,
    fFinProgramada: inicio + 30 * minuto,
    cancelada: true,
  });
  const alumno = contexto("alumna");
  const propia = await crear._handler(alumno, args);
  assert.deepEqual(
    (await miAgenda._handler(alumno, agendaDia)).map((r) => r.realizacionId),
    [propia],
  );
  assert.equal(datos.realizaciones[0].asignadoPor, "t1");
  assert.equal(datos.realizaciones[0].cancelada, true);
  datos.configuracionesVisuales[0].permiteCrearTareas = false;
  const otraHora = inicio + 60 * minuto;
  await assert.rejects(
    crear._handler(alumno, { ...args, fInicioProgramada: otraHora }),
    /permiso/,
  );
  assert.equal(datos.realizaciones.length, 2);
  assert.equal(datos.pasos.length, 1);
  assert.equal(datos.actividades.length, 2);
});

test("cambiar la emoción del mismo día actualiza el registro y respeta permisos", async (t) => {
  const { contexto, datos } = preparar(t);
  const ctx = contexto("alumna");
  const fechaRegistro = "2026-11-27";
  await registrar._handler(ctx, { fechaRegistro, emocionId: "feliz" });
  await registrar._handler(ctx, { fechaRegistro, emocionId: "triste" });
  assert.equal(datos.estadosEmocionales.length, 1);
  assert.equal((await miEstado._handler(ctx, { fechaRegistro })).guardada.nombre, "Triste");
  datos.configuracionesVisuales[0].permiteDecirComoSeSiente = false;
  await assert.rejects(registrar._handler(ctx, { fechaRegistro, emocionId: "feliz" }), /activada/);
  assert.equal(datos.estadosEmocionales[0].emocionId, "triste");
});

test("la cuenta atrás se guarda por alumno y una escala antigua conserva compatibilidad", async (t) => {
  const { contexto, datos } = preparar(t);
  datos.configuracionesVisuales[0].escalaLetra = "muy_grande";
  const ctx = contexto("alumna");
  assert.equal((await miConfiguracion._handler(ctx, {})).mostrarCuentaAtras, false);
  assert.equal((await miConfiguracion._handler(ctx, {})).escalaLetra, "grande");
  await actualizarMiCuentaAtras._handler(ctx, { mostrarCuentaAtras: true });
  assert.equal((await miConfiguracion._handler(ctx, {})).mostrarCuentaAtras, true);
  assert.equal(datos.configuracionesVisuales[1].mostrarCuentaAtras, undefined);
  await assert.rejects(actualizarMiCuentaAtras._handler(contexto("tutor"), { mostrarCuentaAtras: true }));
});

test("gym y gimnasio ofrecen pictogramas de ejercicio del catálogo", () => {
  const catalogo = [{ nombre: "Comedor" }, { nombre: "Educación física" }, { nombre: "Deporte" }];
  const opciones = [catalogo[1], catalogo[2]];
  assert.deepEqual(sugerirPictogramas(catalogo, "Ir al gym"), opciones);
  assert.deepEqual(sugerirPictogramas(catalogo, "Gimnasio"), opciones);
  assert.deepEqual(sugerirPictogramas(catalogo, "Sin coincidencias"), []);
});

test("el aspecto de los botones es individual y conserva los permisos existentes", async (t) => {
  const { contexto, datos } = preparar(t);
  const ctx = contexto("alumna");
  const aspectoBotones = { tamano: "pequeno", forma: "redondeada" };

  assert.deepEqual((await miConfiguracion._handler(ctx, {})).aspectoBotones, {
    tamano: "normal",
    forma: "actual",
  });
  datos.configuracionesVisuales[0].aspectoBotones = {
    tamano: "gigante",
    forma: "redondeada",
  };
  assert.deepEqual((await miConfiguracion._handler(ctx, {})).aspectoBotones, {
    tamano: "grande",
    forma: "redondeada",
  });
  await actualizarMisBotones._handler(ctx, { aspectoBotones });
  assert.deepEqual((await miConfiguracion._handler(ctx, {})).aspectoBotones, aspectoBotones);
  assert.equal(datos.configuracionesVisuales[0].permiteCrearTareas, true);
  assert.equal(datos.configuracionesVisuales[1].aspectoBotones, undefined);
  await assert.rejects(actualizarMisBotones._handler(contexto("tutor"), { aspectoBotones }));
});

test("busca gym en ARASAAC en español y elimina resultados duplicados", async (t) => {
  const { contexto } = preparar(t);
  const ctx = contexto("alumna");
  const fetch = t.mock.method(globalThis, "fetch", async (url) => {
    assert.equal(url, "https://api.arasaac.org/v1/pictograms/es/search/gimnasio");
    const pictograma = { _id: 42, keywords: [{ keyword: "gimnasio" }] };
    return Response.json([pictograma, pictograma, { _id: "inválido" }]);
  });
  const actionCtx = {
    runQuery: (_ref, args) => consultarPictogramaGuardado._handler(ctx, args),
  };
  assert.deepEqual(await buscarEnArasaac._handler(actionCtx, { texto: " GYM " }), [
    { arasaacId: "42", nombre: "gimnasio" },
  ]);
  await assert.rejects(buscarEnArasaac._handler({
    runQuery: (_ref, args) => consultarPictogramaGuardado._handler(contexto("otro"), args),
  }, { texto: "animales" }), /permiso/);
  assert.equal(fetch.mock.callCount(), 1);
});

test("importa y reutiliza un pictograma nuevo y permite asociarlo a la tarea", async (t) => {
  const { contexto, datos } = preparar(t);
  const ctx = contexto("alumna");
  const fetch = t.mock.method(globalThis, "fetch", async (url) => {
    assert.equal(url, "https://api.arasaac.org/v1/pictograms/es/42");
    return Response.json({ _id: 42, keywords: [{ keyword: "animales" }] });
  });
  const actionCtx = {
    runQuery: (_ref, args) => consultarPictogramaGuardado._handler(ctx, args),
    runMutation: (_ref, args) => registrarPictogramaArasaac._handler(ctx, args),
  };
  const pictograma = await importarPictograma._handler(actionCtx, { arasaacId: "42" });
  assert.equal((await importarPictograma._handler(actionCtx, { arasaacId: "42" }))._id, pictograma._id);
  assert.equal(fetch.mock.callCount(), 1);
  assert.equal(datos.imagenes.filter((x) => x.arasaacId === "42").length, 1);
  await crear._handler(ctx, { ...args, imagenId: pictograma._id });
  assert.equal((await miAgenda._handler(ctx, agendaDia)).at(-1).imagenId, pictograma._id);
});

test("si ARASAAC falla se conserva el catálogo local", async (t) => {
  const { contexto } = preparar(t);
  const ctx = contexto("alumna");
  t.mock.method(globalThis, "fetch", async () => new Response(null, { status: 504 }));
  await assert.rejects(buscarEnArasaac._handler({
    runQuery: (_ref, args) => consultarPictogramaGuardado._handler(ctx, args),
  }, { texto: "animales" }), /pictogramas guardados/);
  assert.equal((await catalogo._handler(ctx, {}))[0].arasaacId, "7141");
});
