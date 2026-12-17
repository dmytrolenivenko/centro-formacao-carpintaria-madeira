// Cria um registo cifrado para js/certificados.js.
// Uso: node tools/registar-certificado.mjs
// O script pergunta os dados e mostra a linha a colar no ficheiro.
// Só quem souber o número do certificado e a data de nascimento do titular
// consegue ler o nome e o curso na página "Validar certificado".
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";

const perguntas = [
  "Número do certificado (ex.: CFCCM-2027-0001): ",
  "Data de nascimento do titular (AAAA-MM-DD): ",
  "Nome completo: ",
  "Curso: ",
  "Data de conclusão (AAAA-MM-DD): ",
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
let [numero, nascimento, nome, curso, data] = respostas.map((s) => (s || "").trim());
numero = numero.toUpperCase().replace(/\s+/g, "");

if (!/^\d{4}-\d{2}-\d{2}$/.test(nascimento) || !/^\d{4}-\d{2}-\d{2}$/.test(data) || !numero || !nome || !curso) {
  console.error("Dados incompletos ou datas fora do formato AAAA-MM-DD.");
  process.exit(1);
}

const enc = new TextEncoder();
const { subtle } = globalThis.crypto;
const hex = (buf) => Buffer.from(buf).toString("hex");
const id = hex(await subtle.digest("SHA-256", enc.encode("cfccm:" + numero)));
const base = await subtle.importKey("raw", enc.encode(numero + "|" + nascimento), "PBKDF2", false, ["deriveKey"]);
const chave = await subtle.deriveKey(
  { name: "PBKDF2", salt: enc.encode(id), iterations: 250000, hash: "SHA-256" },
  base, { name: "AES-GCM", length: 256 }, false, ["encrypt"]);
const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
const ct = await subtle.encrypt({ name: "AES-GCM", iv }, chave, enc.encode(JSON.stringify({ nome, curso, data })));

console.log("\nCole esta linha em js/certificados.js, entre os parênteses retos:\n");
console.log(`{id:"${id}",iv:"${Buffer.from(iv).toString("base64")}",ct:"${Buffer.from(ct).toString("base64")}"},`);
