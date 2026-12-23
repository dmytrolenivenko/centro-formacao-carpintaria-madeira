// Registos de diplomas cifrados: data/diplomas.json é público no repositório, mas não mostra nada.
// Cada registo está cifrado (AES-GCM 256) com uma chave tirada do próprio ID da credencial,
// e é procurado por um resumo SHA-256 desse ID. Sem o ID não se lê o nome nem se sabe quantos
// diplomas tem cada pessoa; com o ID lê-se só esse registo, que é o que a página de validação mostra.
// Os IDs têm 21 caracteres aleatórios (cerca de 108 bits), por isso não se descobrem por tentativa.
// Usado por functions/api/validar.js (procurar) e por tools/registar-certificado.mjs (cifrar).

// igual a limpar() em js/validar.js
export const limpar = (n) => String(n).normalize("NFKC").trim().toLowerCase().replace(/[\u2010-\u2015\u2212]/g, "-").replace(/\s+/g, "");

const txt = new TextEncoder();
const sha256 = async (s) => new Uint8Array(await crypto.subtle.digest("SHA-256", txt.encode(s)));
const b64 = (u8) => btoa(String.fromCharCode(...u8));
const deB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

export async function chaveDeProcura(id) {
  return b64(await sha256("cfccm:procura:" + limpar(id))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function chaveDeCifra(id, uso) {
  return crypto.subtle.importKey("raw", await sha256("cfccm:cifra:" + limpar(id)), "AES-GCM", false, [uso]);
}

export async function cifrar(id, registo) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const dados = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await chaveDeCifra(id, "encrypt"), txt.encode(JSON.stringify(registo)));
  return { chave: await chaveDeProcura(id), iv: b64(iv), dados: b64(new Uint8Array(dados)) };
}

// devolve o registo decifrado, ou null se o ID não existir
export async function procurar(lista, id) {
  const chave = await chaveDeProcura(id);
  const r = (lista.registos || []).find((x) => x.chave === chave);
  if (!r) return null;
  const claro = await crypto.subtle.decrypt({ name: "AES-GCM", iv: deB64(r.iv) }, await chaveDeCifra(id, "decrypt"), deB64(r.dados));
  return JSON.parse(new TextDecoder().decode(claro));
}
