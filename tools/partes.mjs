// Escreve o cabeçalho e o rodapé comuns (partes/cabecalho.html, partes/rodape.html) em todas as páginas.
// Edita-se só a parte; este script copia-a para cada .html e marca no menu a secção da página
// (class="on" no item de topo, aria-current="page" na ligação da própria página).
// Uso: node tools/partes.mjs              atualiza as páginas
//      node tools/partes.mjs --verificar  só verifica (sai com erro se alguma página estiver diferente; usado na publicação)
import { readFileSync, writeFileSync, readdirSync } from "node:fs";

const raiz = new URL("../", import.meta.url);
const ler = (f) => readFileSync(new URL(f, raiz), "utf8");
// a parte é legível (uma etiqueta por linha); na página fica numa linha, como o resto do HTML
const compacta = (s) => s.replace(/<!--[\s\S]*?-->\s*/g, "").trim().replace(/>\s*\n\s*</g, "><");
const cabecalho = compacta(ler("partes/cabecalho.html"));
const rodape = compacta(ler("partes/rodape.html"));
const verificar = process.argv.includes("--verificar");

const semCardinal = (h) => h.split("#")[0];

function marcar(cab, pagina) {
  const nav = cab.match(/<nav>([\s\S]*)<\/nav>/)[1];
  let novo = "";
  // percorre os itens de topo: ligações simples e menus (div.dd)
  const itens = nav.match(/<div class="dd">[\s\S]*?<\/div><\/div>|<a [^>]*>[^<]*<\/a>/g);
  for (let item of itens) {
    if (item.startsWith('<div class="dd">')) {
      const hrefs = [...item.matchAll(/href="([^"]+)"/g)].map((m) => semCardinal(m[1]));
      if (hrefs.includes(pagina)) {
        item = item.replace(/^(<div class="dd"><a href="[^"]+")/, '$1 class="on"');
        // aria-current só na ligação exata do submenu (sem #)
        item = item.replace(new RegExp(`(<div class="dm">[\\s\\S]*?<a href="${pagina.replace(/\./g, "\\.")}")`), '$1 aria-current="page"');
      }
    } else if (!item.includes("nav-cta") && item.includes(`href="${pagina}"`)) {
      item = item.replace(`href="${pagina}"`, `href="${pagina}" class="on" aria-current="page"`);
    }
    novo += item;
  }
  if (novo.replace(/ class="on"| aria-current="page"/g, "") !== nav) throw new Error("menu com estrutura inesperada em partes/cabecalho.html");
  return cab.replace(nav, novo);
}

let diferentes = 0;
for (const f of readdirSync(raiz).filter((f) => f.endsWith(".html"))) {
  const antes = ler(f);
  if (!/<header>[\s\S]*?<\/header>/.test(antes) || !/<footer>[\s\S]*?<\/footer>/.test(antes)) {
    console.error(`${f}: sem <header> ou <footer>`);
    diferentes++;
    continue;
  }
  const depois = antes
    .replace(/<header>[\s\S]*?<\/header>/, () => marcar(cabecalho, f))
    .replace(/<footer>[\s\S]*?<\/footer>/, () => rodape);
  if (depois === antes) continue;
  diferentes++;
  if (verificar) console.error(`${f}: cabeçalho ou rodapé diferente de partes/ (corra node tools/partes.mjs)`);
  else { writeFileSync(new URL(f, raiz), depois); console.log(`${f}: atualizado`); }
}
if (verificar && diferentes) process.exit(1);
if (verificar) console.log("Cabeçalho e rodapé iguais em todas as páginas.");
