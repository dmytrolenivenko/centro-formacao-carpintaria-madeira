// Corre antes de cada página HTML sair do servidor e escreve as datas do dia
// (agenda, próximas turmas, notícias) nos elementos com data-cal="…".
// As regras estão em js/calendario.mjs; quem lê o HTML sem JavaScript vê as mesmas datas.
import { calcular } from "../js/calendario.mjs";

// os mesmos cabeçalhos do ficheiro _headers, porque este não se aplica às respostas das funções
const SEGURANCA = {
  "Strict-Transport-Security": "max-age=31536000",
  "X-Frame-Options": "DENY",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
};

export async function onRequest({ request, next }) {
  // sem If-None-Match: a página muda todos os dias, mesmo que o ficheiro não mude
  const pedido = new Request(request);
  pedido.headers.delete("If-None-Match");
  pedido.headers.delete("If-Modified-Since");
  const resp = await next(pedido);
  if (!(resp.headers.get("Content-Type") || "").includes("text/html")) return resp;

  const datas = calcular();
  const nova = new HTMLRewriter()
    .on("[data-cal]", {
      element(el) {
        const html = datas[el.getAttribute("data-cal")];
        if (html !== undefined) el.setInnerContent(html, { html: true });
      },
    })
    .transform(resp);

  const h = new Headers(nova.headers);
  h.delete("ETag");
  h.delete("Last-Modified");
  h.set("Cache-Control", "no-cache");
  for (const [k, v] of Object.entries(SEGURANCA)) h.set(k, v);
  if (new URL(request.url).hostname.endsWith(".pages.dev")) h.set("X-Robots-Tag", "noindex");
  return new Response(nova.body, { status: nova.status, statusText: nova.statusText, headers: h });
}
