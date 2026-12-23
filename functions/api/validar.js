// POST /api/validar  com o corpo {"id": "..."}
// Procura o ID na lista de diplomas e devolve só esse registo.
// A lista (data/diplomas.json) vai dentro desta função quando o site é publicado e está cifrada:
// cada registo só se abre com o seu próprio ID (ver lib/diplomas.mjs).
import lista from "../../data/diplomas.json";
import { limpar, procurar } from "../../lib/diplomas.mjs";

const resposta = (corpo, estado) =>
  new Response(JSON.stringify(corpo), {
    status: estado,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });

export async function onRequestPost({ request }) {
  let id = "";
  try {
    id = limpar((await request.json()).id || "");
  } catch {
    return resposta({ erro: "pedido inválido" }, 400);
  }
  if (!id || id.length > 64) return resposta({ encontrado: false }, 404);
  let d = null;
  try {
    d = await procurar(lista, id);
  } catch {
    d = null;
  }
  if (!d) return resposta({ encontrado: false }, 404);
  return resposta({ encontrado: true, diploma: d }, 200);
}

export function onRequest() {
  return resposta({ erro: "use POST com {\"id\": \"...\"}" }, 405);
}
