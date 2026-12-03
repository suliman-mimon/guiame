"use client";

import { useState, type FormEvent } from "react";
import { useMutation } from "convex/react";
import { api } from "convex/_generated/api";
import type { AgendaDelServidor } from "./conexion";
import { epochEnMadrid, horaEnMadrid } from "./fechas";
import EditarContenidoActividad from "./EditarContenidoActividad";

const boton = "min-h-11 rounded-boton border border-panel-borde px-3 font-bold text-panel-primario";

export default function AccionesCita({ cita, fecha }: {
  cita: AgendaDelServidor["actividades"][number];
  fecha: string;
}) {
  const reprogramar = useMutation(api.realizaciones.reprogramar);
  const cancelar = useMutation(api.realizaciones.cancelarCita);
  const [editando, setEditando] = useState(false);
  const [editandoContenido, setEditandoContenido] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");

  async function ejecutar(accion: () => Promise<unknown>) {
    setOcupado(true);
    setError("");
    try {
      await accion();
      setEditando(false);
    } catch (e) {
      const mensaje = e instanceof Error ? e.message : "";
      setError(mensaje.match(/(?:Uncaught )?Error: ([^\n]+)/)?.[1] ?? "No se pudo guardar el cambio. Inténtalo de nuevo.");
    } finally {
      setOcupado(false);
    }
  }

  function guardar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const datos = new FormData(evento.currentTarget);
    const dia = String(datos.get("dia"));
    void ejecutar(() => reprogramar({
      realizacionId: cita.id,
      fInicioProgramada: epochEnMadrid(dia, String(datos.get("inicio"))),
      fFinProgramada: epochEnMadrid(dia, String(datos.get("fin"))),
    }));
  }

  if (editandoContenido) return (
    <div className="w-full">
      <EditarContenidoActividad actividadId={cita.actividadId} cerrar={() => setEditandoContenido(false)} />
    </div>
  );

  return (
    <div className={editando ? "w-full" : undefined}>
      {editando ? (
        <form className="flex flex-wrap items-end gap-3" onSubmit={guardar}>
          <label className="grid">Fecha<input required name="dia" type="date" defaultValue={fecha} /></label>
          <label className="grid">Inicio<input required name="inicio" type="time" defaultValue={horaEnMadrid(cita.fInicioProgramada)} /></label>
          <label className="grid">Fin<input required name="fin" type="time" defaultValue={horaEnMadrid(cita.fFinProgramada)} /></label>
          <button className={boton} disabled={ocupado} type="submit">Guardar horario</button>
          <button className={boton} disabled={ocupado} type="button" onClick={() => { setEditando(false); setError(""); }}>Volver</button>
        </form>
      ) : (
        <div className="flex flex-wrap gap-2">
          <button className={boton} disabled={ocupado} type="button" onClick={() => { setError(""); setEditandoContenido(true); }}>Editar contenido</button>
          <button className={boton} disabled={ocupado} type="button" onClick={() => { setEditando(true); setError(""); }}>Editar horario</button>
          <button className={boton} disabled={ocupado} type="button" onClick={() => {
            if (window.confirm(`¿Cancelar «${cita.titulo}» solo en esta cita de las ${horaEnMadrid(cita.fInicioProgramada)}?`)) {
              void ejecutar(() => cancelar({ realizacionId: cita.id }));
            }
          }}>Cancelar cita</button>
        </div>
      )}
      {error && <p role="alert" className="mt-2 text-texto">{error}</p>}
    </div>
  );
}
