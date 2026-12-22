import { aktif } from "./_ortak.js";
export const onRequestGet = ({ env }) => Response.json({ aktif: aktif(env) });
