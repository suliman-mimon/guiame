"use client";

import { useState, type FormEvent } from "react";
import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { api } from "convex/_generated/api";
import type { Id } from "convex/_generated/dataModel";
import { CatalogoProvider, useCatalogo } from "./nueva-actividad/catalogo";
import SelectorPictograma, { MiniaturaPictograma } from "./nueva-actividad/SelectorPictograma";

type Contenido = NonNullable<FunctionReturnType<typeof api.actividades.obtenerParaEditar>>;
const campo = "rounded-boton border border-panel-borde p-2";
const boton = `${campo} min-h-11 font-bold text-panel-primario`;

function Pictograma({ titulo, id, elegir }: {
  titulo: string;
  id: Id<"imagenes">;
  elegir: (id: Id<"imagenes">) => void;
}) {
  const [abierto, setAbierto] = useState(false);
  const { catalogo } = useCatalogo();
  const imagen = catalogo.find((p) => p._id === id);
  return (
    <div className="flex flex-wrap items-center gap-2">
      {imagen && <><MiniaturaPictograma imagen={imagen} /><span>{imagen.textoAlternativo}</span></>}
      <button type="button" className={boton} onClick={() => setAbierto(true)}>{titulo}</button>
      <SelectorPictograma abierto={abierto} titulo={titulo} onCerrar={() => setAbierto(false)}
        onElegir={(valor) => {
          const elegida = catalogo.find((p) => p._id === valor);
          if (elegida) elegir(elegida._id as Id<"imagenes">);
          setAbierto(false);
        }} />
    </div>
  );
}

function Formulario({ actividadId, inicial, cerrar }: {
  actividadId: Id<"actividades">;
  inicial: Contenido;
  cerrar: () => void;
}) {
  const modificar = useMutation(api.actividades.modificar);
  const [imagenId, setImagenId] = useState(inicial.imagenId);
  const [pasosEditados, setPasosEditados] = useState<Contenido["pasos"]>();
  const pasos = pasosEditados ?? inicial.pasos;
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  function cambiarPaso(indice: number, cambio: Partial<Contenido["pasos"][number]>) {
    setPasosEditados((prev) => (prev ?? inicial.pasos).map((paso, i) => i === indice ? { ...paso, ...cambio } : paso));
  }

  async function guardar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const datos = new FormData(evento.currentTarget);
    setGuardando(true);
    setError("");
    try {
      await modificar({
        actividadId,
        titulo: String(datos.get("titulo")).trim(),
        descripcion: String(datos.get("descripcion")).trim(),
        imagenId,
        pasos: pasosEditados,
      });
      cerrar();
    } catch (e) {
      const mensaje = e instanceof Error ? e.message : "";
      setError(mensaje.match(/(?:Uncaught )?Error: ([^\n]+)/)?.[1] ?? "No se pudo guardar la actividad.");
    } finally {
      setGuardando(false);
    }
  }

  return (
    <form className="grid gap-3" onSubmit={guardar}>
      <fieldset disabled={guardando} className="grid gap-3">
        <p>Estos cambios se aplican a la actividad compartida, no solo a esta cita.</p>
        <label className="grid">Título<input name="titulo" defaultValue={inicial.titulo} required className={campo} /></label>
        <label className="grid">Descripción<textarea name="descripcion" defaultValue={inicial.descripcion} className={campo} /></label>
        <Pictograma titulo="Cambiar pictograma de la actividad" id={imagenId} elegir={setImagenId} />
        {pasos.map((paso, i) => (
          <div key={i} className="grid gap-2">
            <label className="grid">Texto del paso {i + 1}
              <input value={paso.texto} required className={campo} onChange={(e) => cambiarPaso(i, { texto: e.target.value })} />
            </label>
            <Pictograma titulo={`Cambiar pictograma del paso ${i + 1}`} id={paso.imagenId}
              elegir={(id) => cambiarPaso(i, { imagenId: id })} />
          </div>
        ))}
        <div className="flex flex-wrap gap-2">
          <button type="submit" className={boton}>Guardar contenido</button>
          <button type="button" className={boton} onClick={cerrar}>Volver</button>
        </div>
      </fieldset>
      {error && <p role="alert">{error}</p>}
    </form>
  );
}

export default function EditarContenidoActividad({ actividadId, cerrar }: {
  actividadId: Id<"actividades">;
  cerrar: () => void;
}) {
  const actividad = useQuery(api.actividades.obtenerParaEditar, { actividadId });
  const catalogo = useQuery(api.imagenes.catalogo, {});
  if (!actividad || !catalogo) return (
    <div>
      <p role="status">{actividad === null ? "No puedes editar esta actividad." : "Cargando la actividad…"}</p>
      <button type="button" className={boton} onClick={cerrar}>Volver</button>
    </div>
  );
  return (
    <CatalogoProvider catalogo={catalogo}>
      <Formulario actividadId={actividadId} inicial={actividad} cerrar={cerrar} />
    </CatalogoProvider>
  );
}
