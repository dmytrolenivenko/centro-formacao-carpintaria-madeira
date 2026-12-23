// Acrescenta um diploma ou certificado a data/diplomas.json, cifrado com o ID da credencial
// (ver lib/diplomas.mjs): o ficheiro é público no repositório, mas sem o ID não se lê nada.
// Uso: node tools/registar-certificado.mjs
// Revogar: node tools/registar-certificado.mjs --revogar <ID>
// Guarde o ID num sítio seguro: é a única forma de abrir, corrigir ou revogar o registo.
// Deixe o ID vazio para o script criar um (formato xxxxxxx-xxxx-xxxx-xxxxxx).
// Para o curso de 3 anos, Enter nos campos com valor por omissão [entre parênteses retos].
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { readFileSync, writeFileSync } from "node:fs";
import { limpar, cifrar, procurar, chaveDeProcura } from "../lib/diplomas.mjs";

const ficheiro = new URL("../data/diplomas.json", import.meta.url);
const lista = JSON.parse(readFileSync(ficheiro, "utf8"));
const gravar = () => writeFileSync(ficheiro, JSON.stringify(lista, null, 2) + "\n");

if (process.argv[2] === "--revogar") {
  const id = limpar(process.argv[3] || "");
  const registo = id && (await procurar(lista, id));
  if (!registo) {
    console.error("Não há nenhum registo com esse ID. Nada foi alterado.");
    process.exit(1);
  }
  registo.estado = "revogado";
  registo.dataRevogacao = new Date().toISOString().slice(0, 10);
  const chave = await chaveDeProcura(id);
  const i = lista.registos.findIndex((r) => r.chave === chave);
  lista.registos[i] = await cifrar(id, registo);
  gravar();
  console.log(`Revogado: ${registo.tipo} de ${registo.titular}. Publique o site para ficar ativo.`);
  process.exit(0);
}


const perguntas = [
  "ID da credencial (Enter para gerar um): ",
  "Nome completo do titular: ",
  "Tipo (Diploma ou Certificado) [Diploma]: ",
  "Qualificação [Carpintaria e Marcenaria]: ",
  "Nível do QNQ (0 se não tiver) [4]: ",
  "Carga horária em horas (ex.: 3775; opcional): ",
  "Ano de início (ex.: 2009): ",
  "Ano de fim (ex.: 2012): ",
  "Ano letivo de conclusão (ex.: 2011/2012; opcional): ",
  "Classificação final (ex.: 16 valores; opcional): ",
  "Data de emissão (AAAA-MM-DD; opcional): ",
  "N.º de registo do diploma no livro do Centro (opcional): ",
  "Tipo de documento de identificação (ex.: Cartão de Cidadão; opcional): ",
  "Últimos 3 dígitos do documento de identificação (opcional): ",
];
let respostas = [];
if (stdin.isTTY) {
  const rl = createInterface({ input: stdin, output: stdout });
  for (const p of perguntas) respostas.push(await rl.question(p));
  rl.close();
} else {
  // dados enviados por pipe, uma resposta por linha
  let txt = "";
  for await (const parte of stdin) txt += parte;
  respostas = txt.split(/\r?\n/);
}
let [credencial, titular, tipo, qualificacao, nivel, horas, inicio, fim, anoLetivo, nota, emissao, numeroRegisto, docTipo, docFinal] = respostas.map((s) => (s || "").trim());

const aleatorio = (n) => {
  const abc = "abcdefghijklmnopqrstuvwxyz0123456789";
  return Array.from(globalThis.crypto.getRandomValues(new Uint8Array(n)), (b) => abc[b % abc.length]).join("");
};
credencial = limpar(credencial) || [7, 4, 4, 6].map(aleatorio).join("-");
tipo = tipo || "Diploma";
qualificacao = qualificacao || "Carpintaria e Marcenaria";
const nivelQNQ = nivel === "" ? 4 : Number(nivel);
const cargaHorariaHoras = horas === "" ? null : Number(horas);

const erros = [];
if (!titular) erros.push("nome do titular");
if (cargaHorariaHoras !== null && (!Number.isInteger(cargaHorariaHoras) || cargaHorariaHoras <= 0)) erros.push("carga horária (número de horas)");
if (!/^\d{4}$/.test(inicio) || !/^\d{4}$/.test(fim) || Number(fim) < Number(inicio)) erros.push("anos de início e de fim");
if (!Number.isInteger(nivelQNQ) || nivelQNQ < 0 || nivelQNQ > 8) erros.push("nível do QNQ (0 a 8)");
if (anoLetivo && !/^\d{4}\/\d{4}$/.test(anoLetivo)) erros.push("ano letivo (AAAA/AAAA)");
if (emissao && !/^\d{4}-\d{2}-\d{2}$/.test(emissao)) erros.push("data de emissão (AAAA-MM-DD)");
if (docFinal && !/^[0-9A-Za-z]{2,4}$/.test(docFinal)) erros.push("últimos dígitos do documento (2 a 4 caracteres)");
if (erros.length) {
  console.error("Dados em falta ou inválidos: " + erros.join(", ") + ". Nada foi gravado.");
  process.exit(1);
}

const registo = { estado: "valido", titular, tipo, qualificacao };
if (nivelQNQ) registo.nivelQNQ = nivelQNQ;
// o curso de 3 anos corresponde a este referencial do Catálogo Nacional de Qualificações
if (nivelQNQ === 4 && qualificacao === "Carpintaria e Marcenaria") {
  registo.referencialCNQ = { codigo: "543RA087", designacao: "Técnico/a de Marcenaria e Carpintaria" };
  registo.areaFormacao = { codigo: "543", designacao: "Materiais (Indústrias da Madeira, Cortiça, Papel, Plástico, Vidro e Outros)" };
}
if (cargaHorariaHoras) registo.cargaHorariaHoras = cargaHorariaHoras;
registo.periodoFormacao = { inicio: Number(inicio), fim: Number(fim) };
if (anoLetivo) registo.anoLetivoConclusao = anoLetivo;
if (nota) registo.classificacaoFinal = nota;
if (emissao) registo.dataEmissao = emissao;
if (numeroRegisto) registo.numeroRegisto = numeroRegisto;
// só os últimos dígitos: a página mostra "Cartão de Cidadão n.º •••••123"
if (docFinal) registo.documentoIdentificacao = { tipo: docTipo || "Cartão de Cidadão", final: docFinal };

const chave = await chaveDeProcura(credencial);
if (lista.registos.some((r) => r.chave === chave)) {
  console.error("Já existe um registo com este ID. Nada foi gravado.");
  process.exit(1);
}
lista.registos.push(await cifrar(credencial, registo));
gravar();

console.log(`\nID da credencial: ${credencial}`);
console.log(`Ligação direta (para QR code): https://cfccm.pt/validar-certificado?id=${encodeURIComponent(credencial)}`);
console.log(`Gravado em data/diplomas.json (${lista.registos.length} registos, cifrados). Para revogar: node tools/registar-certificado.mjs --revogar <ID>. Publique o site para ficar ativo.`);
