/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as accounts from "../accounts.js";
import type * as actividades from "../actividades.js";
import type * as auth from "../auth.js";
import type * as configuracionesVisuales from "../configuracionesVisuales.js";
import type * as demo from "../demo.js";
import type * as estadosEmocionales from "../estadosEmocionales.js";
import type * as http from "../http.js";
import type * as imagenes from "../imagenes.js";
import type * as lib_arasaac from "../lib/arasaac.js";
import type * as lib_auth from "../lib/auth.js";
import type * as panel from "../panel.js";
import type * as realizaciones from "../realizaciones.js";
import type * as seed from "../seed.js";
import type * as tareasAlumno from "../tareasAlumno.js";
import type * as users from "../users.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  accounts: typeof accounts;
  actividades: typeof actividades;
  auth: typeof auth;
  configuracionesVisuales: typeof configuracionesVisuales;
  demo: typeof demo;
  estadosEmocionales: typeof estadosEmocionales;
  http: typeof http;
  imagenes: typeof imagenes;
  "lib/arasaac": typeof lib_arasaac;
  "lib/auth": typeof lib_auth;
  panel: typeof panel;
  realizaciones: typeof realizaciones;
  seed: typeof seed;
  tareasAlumno: typeof tareasAlumno;
  users: typeof users;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
