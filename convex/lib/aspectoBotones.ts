import { v } from "convex/values";

const forma = v.union(v.literal("actual"), v.literal("redondeada"));

export const aspectoBotonesValidator = v.object({
  tamano: v.union(v.literal("pequeno"), v.literal("normal"), v.literal("grande")),
  forma,
});

// Las fichas anteriores pueden conservar el valor «gigante».
export const aspectoBotonesGuardadoValidator = v.union(
  aspectoBotonesValidator,
  v.object({ tamano: v.literal("gigante"), forma }),
);
