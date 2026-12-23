// Grava nos ficheiros .html as datas de hoje (agenda, turmas, notícias), com as regras de js/calendario.mjs.
// No site publicado não é preciso: functions/_middleware.js faz o mesmo em cada pedido.
// Serve para abrir as páginas localmente e para o HTML guardado no repositório não ficar desatualizado.
// Uso: node tools/calendario.mjs [AAAA-MM-DD]   (data opcional, para ver o site noutro dia)
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { calcular } from "../js/calendario.mjs";

const raiz = new URL("../", import.meta.url);
const dia = process.argv[2] ? new Date(process.argv[2] + "T12:00:00Z") : new Date();
const datas = calcular(dia);

// troca o conteúdo de cada elemento com data-cal, respeitando elementos do mesmo tipo lá dentro
function preencher(html) {
  let n = 0;
  const abre = /<([a-z0-9]+)\b[^>]*\sdata-cal="([^"]+)"[^>]*>/g;
  let m;
  while ((m = abre.exec(html))) {
    const [tag, nome] = [m[1], m[2]];
    if (!(nome in datas)) throw new Error(`data-cal="${nome}" não existe em js/calendario.mjs`);
    const inicio = m.index + m[0].length;
    const re = new RegExp(`<${tag}\\b[^>]*>|</${tag}>`, "g");
    re.lastIndex = inicio;
    let nivel = 1, fim = -1, x;
    while ((x = re.exec(html))) {
      nivel += x[0][1] === "/" ? -1 : 1;
      if (nivel === 0) { fim = x.index; break; }
    }
    if (fim < 0) throw new Error(`<${tag} data-cal="${nome}"> sem fecho`);
    html = html.slice(0, inicio) + datas[nome] + html.slice(fim);
    abre.lastIndex = inicio + datas[nome].length;
    n++;
  }
  return [html, n];
}

for (const f of readdirSync(raiz).filter((f) => f.endsWith(".html"))) {
  const url = new URL(f, raiz);
  const antes = readFileSync(url, "utf8");
  const [depois, n] = preencher(antes);
  if (depois !== antes) writeFileSync(url, depois);
  if (n) console.log(`${f}: ${n} espaço(s) com datas`);
}
