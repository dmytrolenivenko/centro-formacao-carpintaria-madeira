// Atualiza as datas no navegador, com as mesmas regras do servidor (js/calendario.mjs).
// Serve para uma página que ficou em cache de um dia anterior.
import { calcular } from "./calendario.mjs";

const datas = calcular();
for (const el of document.querySelectorAll("[data-cal]")) {
  const html = datas[el.dataset.cal];
  if (html !== undefined && el.innerHTML !== html) el.innerHTML = html;
}
