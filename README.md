# CFCCM

Site do Centro de Formação em Carpintaria e Construção em Madeira.

## Datas (agenda, turmas, notícias)

Nenhuma data está escrita à mão nas páginas. As regras anuais estão em `js/calendario.mjs`
(ex.: Dia Aberto no 3.º sábado de março, início do curso na 2.ª segunda-feira de setembro,
candidaturas de 1 de março a 15 de julho). Cada elemento com `data-cal="…"` recebe as datas do dia:

- no servidor, por `functions/_middleware.js`, antes de a página sair (o HTML já vem certo, mesmo sem JavaScript);
- no navegador, por `js/datas.mjs`;
- nos ficheiros, com `node tools/calendario.mjs [AAAA-MM-DD]` (pré-visualização local, ou ver o site noutro dia).

## Validação de diplomas

- Registar: `node tools/registar-certificado.mjs`. Revogar: `node tools/registar-certificado.mjs --revogar <ID>`.
- `data/diplomas.json` está cifrado: cada registo só se abre com o ID da credencial (`lib/diplomas.mjs`).
  O ficheiro não é publicado no site; vai dentro da função `functions/api/validar.js`, que responde a
  `POST /api/validar` com `{"id": "..."}` e devolve só esse diploma.

## Cabeçalho e rodapé

Editam-se só em `partes/cabecalho.html` e `partes/rodape.html`; depois `node tools/partes.mjs` copia-os para todas
as páginas e marca no menu a secção de cada uma. A publicação falha se alguma página estiver diferente.
