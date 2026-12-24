// Calendário do Centro: as datas não estão escritas nas páginas, saem destas regras.
// Cada evento repete-se todos os anos (ex.: Dia Aberto = 3.º sábado de março), por isso o site
// mostra sempre as próximas datas e as notícias mais recentes, seja qual for o dia em que é aberto.
//
// calcular(agora) devolve { nome-do-espaço: html } para cada elemento com data-cal="nome".
// Usado em três sítios, com o mesmo resultado:
//   functions/_middleware.js  no servidor, antes de a página sair (quem lê o HTML já vê as datas certas)
//   js/datas.mjs              no navegador (página guardada em cache de um dia anterior)
//   tools/calendario.mjs      grava as datas de hoje nos ficheiros .html (pré-visualização local)

const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const MES_CURTO = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const DIA_SEMANA = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"];
const DOM = 0, SEG = 1, SEX = 5, SAB = 6;
const DIA = 86400000;
const FUNDACAO = 2001;

// ---------- datas (sempre em UTC, para não haver horas de verão pelo meio) ----------
const D = (a, m, d) => Date.UTC(a, m - 1, d);
const ano = (t) => new Date(t).getUTCFullYear();
const mes = (t) => new Date(t).getUTCMonth() + 1;
const dia = (t) => new Date(t).getUTCDate();
const semana = (t) => new Date(t).getUTCDay();
// n.º dia da semana do mês (n = 1, 2, 3…)
const nesimo = (a, m, ds, n) => {
  const primeiro = D(a, m, 1);
  return primeiro + (((ds - semana(primeiro) + 7) % 7) + 7 * (n - 1)) * DIA;
};
const iso = (t) => new Date(t).toISOString().slice(0, 10);
const extenso = (t) => `${dia(t)} de ${MESES[mes(t) - 1]} de ${ano(t)}`;
const semAno = (t) => `${dia(t)} de ${MESES[mes(t) - 1]}`;
const curta = (t) => `${String(dia(t)).padStart(2, "0")} ${MES_CURTO[mes(t) - 1]} ${ano(t)}`;

// "hoje" em Lisboa, à meia-noite UTC
export function hojeEmLisboa(agora = new Date()) {
  const p = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Lisbon", year: "numeric", month: "2-digit", day: "2-digit" }).format(agora);
  const [a, m, d] = p.split("-").map(Number);
  return D(a, m, d);
}

// ---------- regras do ano ----------
// curso de aprendizagem: candidaturas de 1 de março a 15 de julho, início na 2.ª segunda-feira de setembro
const candAbre = (a) => D(a, 3, 1);
const candFecha = (a) => D(a, 7, 15);
const inicioCurso = (a) => nesimo(a, 9, SEG, 2);
// Dia Aberto: 3.º sábado de março, das 10h às 13h
const diaAberto = (a) => nesimo(a, 3, SAB, 3);
// plano de formação contínua do ano seguinte: publicado na 2.ª sexta-feira de dezembro
const planoPublicado = (a) => nesimo(a, 12, SEX, 2);

// formação contínua: turmas de janeiro a julho do ano do plano
const CONTINUA = [
  { id: "fc-leitura", nome: "Leitura de desenho técnico para carpintaria", horas: 25, regime: "pós-laboral", data: (a) => nesimo(a, 1, SEG, 2) },
  { id: "fc-seguranca", nome: "Segurança e saúde no trabalho: conceitos básicos", horas: 25, regime: "pós-laboral", data: (a) => nesimo(a, 1, SEG, 3) },
  { id: "fc-socorros", nome: "Primeiros socorros", horas: 25, regime: "pós-laboral", data: (a) => nesimo(a, 2, SEG, 1) },
  { id: "fc-afiacao", nome: "Afiação e manutenção de ferramentas", horas: 16, regime: "sábados", data: (a) => nesimo(a, 2, SAB, 1) },
  { id: "fc-sketchup", nome: "Introdução ao SketchUp para carpinteiros", horas: 50, regime: "pós-laboral", data: (a) => nesimo(a, 6, SEG, 2) },
  { id: "fc-altura", nome: "Trabalhos em altura e montagem de andaimes", horas: 16, regime: "sábados", data: (a) => nesimo(a, 6, SAB, 1) },
  { id: "fc-acabamento", nome: "Tratamento e acabamento da madeira", horas: 40, regime: "pós-laboral", data: (a) => nesimo(a, 7, SEG, 1) },
];

// a próxima data (hoje incluído) de uma regra anual
const proxima = (regra, hoje) => {
  for (let a = ano(hoje) - 1; a <= ano(hoje) + 1; a++) if (regra(a) >= hoje) return regra(a);
};

// ---------- notícias ----------
// Todos os anos: Dia Aberto, nova turma, empresas, leitura de desenho, fecho de agosto, diplomas e plano;
// e duas reportagens que rodam entre três temas cada, uma por ano. Os números mudam de ano para ano
// (sempre os mesmos para o mesmo ano), para que as notícias de anos diferentes não sejam iguais.
const sorteio = (chave, a) => {
  let h = 2166136261;
  for (const c of chave + a) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
};
const entre = (chave, a, min, max) => min + Math.floor(sorteio(chave, a) * (max - min + 1));
const POR_EXTENSO = ["zero", "um", "dois", "três", "quatro", "cinco", "seis", "sete", "oito", "nove", "dez", "onze", "doze", "treze", "catorze", "quinze", "dezasseis", "dezassete"];
const Cap = (t) => t[0].toUpperCase() + t.slice(1);
// a reportagem do ano: 0, 1 ou 2
const tema = (a) => a % 3;

const NOTICIAS = [
  {
    id: "dia-aberto-visitas",
    // segunda ou terça a seguir ao Dia Aberto
    data: (a) => diaAberto(a) + entre("da-d", a, 2, 3) * DIA,
    img: "oficina-centro-encaixes.jpg",
    alt: "Pernas e travessas com furos e respigas, em montagem na oficina",
    titulo: (a) => `Dia Aberto ${a}: ${entre("da", a, 8, 14) * 10} visitantes na oficina`,
    resumo: () => "Jovens, pais e adultos a pensar mudar de profissão experimentaram serrar, aplainar e montar uma ligação.",
    texto: () => [
      "Jovens, pais e adultos a pensar mudar de profissão passaram a manhã de sábado na oficina. Muitos experimentaram pela primeira vez a serra de esquadria, a plaina e o formão, e levaram para casa uma ligação feita por eles.",
      'Na conversa sobre o curso de aprendizagem, as perguntas foram sobre a formação em empresa, os apoios e o que se faz depois. As respostas estão nas <a href="faq.html">perguntas frequentes</a>.',
    ],
  },
  {
    id: "casa-madeira",
    data: (a) => (tema(a) === 0 ? nesimo(a, 6, SEG, 1) + entre("cm-d", a, 1, 3) * DIA : null),
    img: "noticia-casa-madeira.jpg",
    alt: "Estrutura de uma casa de madeira num terreno, ao pôr do sol",
    titulo: () => "Especialização em casas de madeira: a estrutura de um anexo, das paredes à cobertura",
    resumo: (a) => `Os formandos montaram a estrutura de um anexo de ${entre("cm", a, 22, 34)} m² como prova final do curso.`,
    texto: (a) => [
      `Os formandos da especialização em Construção de Casas em Madeira montaram a estrutura de um anexo de ${entre("cm", a, 22, 34)} m², das paredes à cobertura, em ${POR_EXTENSO[entre("cm-dias", a, 5, 8)]} dias de trabalho, num terreno cedido por um antigo formando.`,
      "Foi a prova final do curso: cada formando ficou responsável por uma parte da obra.",
    ],
  },
  {
    id: "diplomas",
    data: (a) => nesimo(a, 7, SEG, 3) + entre("dp-d", a, 1, 4) * DIA,
    img: "oficina-centro-grampos.jpg",
    alt: "O pavilhão da oficina do Centro, onde foi a entrega dos diplomas",
    titulo: (a) => `Entrega de diplomas à turma de ${a - 3}–${a}`,
    resumo: (a) => {
      const n = entre("dp", a, 11, 16), c = n - entre("dp-c", a, 2, 5);
      return `${Cap(POR_EXTENSO[n])} formandos terminaram o curso de aprendizagem; ${POR_EXTENSO[c]} já tinham contrato de trabalho no dia da entrega.`;
    },
    texto: (a) => {
      const n = entre("dp", a, 11, 16), c = n - entre("dp-c", a, 2, 5);
      return [
        `${Cap(POR_EXTENSO[n])} formandos terminaram o curso de aprendizagem. ${Cap(POR_EXTENSO[c])} já tinham contrato de trabalho no dia da entrega, a maior parte na empresa onde fizeram a formação prática.`,
        "A cerimónia foi na oficina, entre as bancadas, com as famílias e os formadores.",
      ];
    },
  },
  {
    id: "visita-cobertura",
    data: (a) => (tema(a) === 1 ? nesimo(a, 10, SEG, 2) + entre("vc-d", a, 1, 3) * DIA : null),
    img: "telhados-estruturas-04.jpg",
    alt: "Asnas e madres de madeira de uma cobertura, vistas de baixo",
    titulo: () => "Visita de estudo: uma cobertura de madeira em obra",
    resumo: () => "A turma do 2.º período viu de perto a montagem de asnas numa moradia e falou com a equipa da obra.",
    texto: () => [
      "A turma do 2.º período passou uma manhã numa moradia em construção para ver a montagem das asnas e das madres, o contraventamento e as ligações metálicas.",
      "De volta à oficina, cada grupo desenhou e montou uma asna à escala, com as mesmas ligações.",
    ],
  },
  {
    id: "exposicao",
    data: (a) => (tema(a) === 2 ? nesimo(a, 11, SEG, 2) + entre("ex-d", a, 1, 4) * DIA : null),
    img: "noticia-exposicao.jpg",
    alt: "Mesa de jantar em madeira maciça com cadeiras",
    titulo: () => "Exposição de trabalhos dos formandos",
    resumo: (a) => `Mesas, escadas, portas e uma maqueta de cobertura: a oficina esteve aberta ao público durante uma semana e recebeu ${entre("ex", a, 26, 41) * 10} visitantes.`,
    texto: () => [
      "Durante uma semana, a oficina abriu ao público com peças dos formandos do curso de aprendizagem e das especializações: mesas, escadas por medida, portas almofadadas e uma maqueta de cobertura à escala 1:5.",
      'Muitos visitantes eram empresas à procura de formandos para a formação prática. Algumas das peças estão agora na página de <a href="trabalhos.html">trabalhos dos formandos</a>.',
    ],
  },
  {
    id: "plano",
    data: planoPublicado,
    img: "noticia-formacao-continua.jpg",
    alt: "Parede de ferramentas elétricas arrumadas em painel",
    titulo: (a) => `Publicado o plano de formação contínua para ${a + 1}`,
    resumo: () => "Dez cursos curtos, de 16 a 50 horas, em pós-laboral ou ao sábado. As primeiras turmas começam em janeiro.",
    texto: () => [
      "São dez cursos curtos, de 16 a 50 horas, em pós-laboral ou ao sábado: desenho técnico, segurança, ferramentas, SketchUp, acabamentos, madeira lamelada e eficiência energética, entre outros.",
      'As primeiras turmas começam em janeiro. As inscrições já estão abertas na página de <a href="formacao-continua.html">formação contínua</a>.',
    ],
  },
  {
    id: "nova-turma",
    // terça ou quarta da semana em que começa o curso
    data: (a) => inicioCurso(a) + entre("nt-d", a, 1, 2) * DIA,
    img: "oficina-centro-bancadas.jpg",
    alt: "Bancadas da oficina arrumadas, à espera da nova turma",
    titulo: (a) => `Começou a turma de ${a}–${a + 3} do curso de aprendizagem`,
    resumo: (a) => `${Cap(POR_EXTENSO[entre("nt", a, 14, 17)])} formandos começaram esta semana. A primeira coisa que se aprende é a segurança.`,
    texto: (a) => [
      `${Cap(POR_EXTENSO[entre("nt", a, 14, 17)])} formandos começaram esta semana o curso de aprendizagem. Cada um tem a sua bancada, o seu avental e a sua caixa de ferramentas, que vai usar durante os três anos.`,
      'Nas primeiras semanas não se liga nenhuma máquina: aprende-se a segurança, a medir, a traçar e a trabalhar à mão. As regras da oficina estão no guia de <a href="guia-ferramentas-seguranca.html">ferramentas e segurança</a>.',
    ],
  },
  {
    id: "empresas",
    data: (a) => nesimo(a, 10, SEG, 4) + entre("em-d", a, 1, 3) * DIA,
    img: "pessoas-a-trabalhar-09.jpg",
    alt: "Caixilho de pinho em montagem na bancada de uma carpintaria",
    titulo: (a) => `Mais ${POR_EXTENSO[entre("em", a, 3, 6)]} empresas recebem formandos este ano`,
    resumo: () => "Carpintarias, fábricas de mobiliário e empresas de coberturas e de casas de madeira.",
    texto: (a) => [
      `Este ano juntaram-se ${POR_EXTENSO[entre("em", a, 3, 6)]} empresas às que já recebem formandos nas semanas de formação prática: carpintarias, fábricas de mobiliário e empresas de coberturas e de casas de madeira.`,
      'Cada formando tem um tutor na empresa, que acompanha o trabalho com o formador do Centro. Se a sua empresa quer receber formandos, veja a página para <a href="empresas.html">empresas</a>.',
    ],
  },
  {
    id: "leitura-desenho",
    // a turma de janeiro termina em fevereiro
    data: (a) => nesimo(a, 2, SEG, 3) + entre("ld-d", a, 1, 3) * DIA,
    img: "oficina-tracar-esquadro.jpg",
    alt: "Formador a traçar uma tábua com o esquadro e o lápis de carpinteiro",
    titulo: () => "Terminou a primeira turma do ano de leitura de desenho técnico",
    resumo: (a) => `${Cap(POR_EXTENSO[entre("ld", a, 9, 14)])} profissionais, quase todos já carpinteiros, aprenderam a ler plantas, cortes e pormenores.`,
    texto: (a) => [
      `${Cap(POR_EXTENSO[entre("ld", a, 9, 14)])} profissionais terminaram o curso de leitura de desenho técnico, em pós-laboral. Quase todos já trabalhavam em carpintaria; muitos diziam que faziam tudo de cabeça e queriam aprender a ler o projeto que chega da obra.`,
      'Na última sessão, cada um desenhou uma peça que já tinha feito na sua empresa. Os próximos cursos curtos estão no <a href="formacao-continua.html">plano de formação contínua</a>.',
    ],
  },
  {
    id: "fecho-agosto",
    // aviso publicado na última semana de julho
    data: (a) => nesimo(a, 7, SEG, 4) + entre("fa-d", a, 1, 2) * DIA,
    img: "oficina-serra-fita.jpg",
    alt: "Mão a guiar uma peça de madeira na serra de fita",
    titulo: () => "A oficina fecha em agosto para manutenção",
    resumo: () => "As máquinas são revistas, as lâminas afiadas e a aspiração limpa. A secretaria continua a responder por email.",
    texto: () => [
      "Como todos os anos, a oficina fecha em agosto. É o mês em que se revêem as máquinas, se afiam lâminas e fresas, se limpa a aspiração e se arruma a madeira para o ano seguinte.",
      'A secretaria continua a responder por email e as candidaturas ao curso de aprendizagem que chegaram até julho são todas respondidas antes de setembro. Pode sempre escrever-nos pelos <a href="contactos.html">contactos</a>.',
    ],
  },
  {
    id: "bancos-escola",
    data: (a) => (tema(a) === 0 ? nesimo(a, 4, SEG, 4) + entre("be-d", a, 1, 3) * DIA : null),
    img: "marcenaria-lixar-banco.jpg",
    alt: "Formanda a lixar o assento de um banco de madeira",
    titulo: () => "Bancos novos para o recreio da escola do bairro",
    resumo: (a) => `A turma do 1.º período fez ${POR_EXTENSO[entre("be", a, 6, 10)]} bancos de pinho para a escola básica aqui ao lado.`,
    texto: (a) => [
      `A escola básica do bairro pediu ajuda para o recreio e a turma do 1.º período aceitou: ${POR_EXTENSO[entre("be", a, 6, 10)]} bancos de pinho tratado, com ligações de furo e respiga e sem um único parafuso à vista.`,
      "Foi o primeiro trabalho da turma para fora da oficina. Os bancos foram entregues numa sexta-feira à tarde e os miúdos estrearam-nos no intervalo.",
    ],
  },
  {
    id: "escada-antiga",
    data: (a) => (tema(a) === 1 ? nesimo(a, 5, SEG, 3) + entre("ea-d", a, 1, 3) * DIA : null),
    img: "escada-direita.jpg",
    alt: "Escada de madeira com balaústres, numa casa antiga",
    titulo: () => "Reabilitação: uma escada de castanho com mais de cem anos",
    resumo: () => "Os formandos do 3.º período desmontaram, repararam e voltaram a montar a escada de um prédio antigo.",
    texto: (a) => [
      `Os formandos do 3.º período passaram ${POR_EXTENSO[entre("ea", a, 3, 5)]} semanas a reabilitar a escada de castanho de um prédio antigo da cidade. Os degraus gastos foram substituídos, os balaústres partidos foram torneados de novo e o resto ficou como estava.`,
      'A regra foi trocar só o que estava mesmo estragado. Nenhuma madeira nova foi posta onde a antiga ainda aguentava. Mais sobre o castanho no guia das <a href="guia-madeiras.html#castanho">madeiras que usamos</a>.',
    ],
  },
  {
    id: "visita-serracao",
    data: (a) => (tema(a) === 2 ? nesimo(a, 4, SEG, 3) + entre("vs-d", a, 1, 3) * DIA : null),
    img: "madeira-toros.jpg",
    alt: "Toros de madeira empilhados no estaleiro de uma serração",
    titulo: () => "Visita de estudo a uma serração",
    resumo: () => "Do toro à tábua: a turma do 1.º período viu como se serra, seca e classifica a madeira que usa na oficina.",
    texto: () => [
      "A turma do 1.º período passou o dia numa serração do Centro do país. Viram chegar os toros de pinho, a serra a desdobrá-los em tábuas e as pilhas a secar ao ar e na estufa.",
      'Na volta, já sabiam porque é que uma tábua empena e outra não. Está tudo no guia das <a href="guia-madeiras.html#humidade">madeiras que usamos</a>.',
    ],
  },
];

// ---------- HTML ----------
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const ld = (obj) => JSON.stringify(obj).replace(/</g, "\\u003c");

function agenda(hoje) {
  const fim = hoje + 365 * DIA;
  const itens = [];
  const junta = (t, i) => { if (t >= hoje && t < fim) itens.push({ t, ...i }); };
  for (let a = ano(hoje); a <= ano(hoje) + 1; a++) {
    for (const c of CONTINUA) {
      const t = c.data(a);
      const aberto = hoje >= planoPublicado(a - 1);
      junta(t, { href: "formacao-continua.html", titulo: c.nome, sub: `${c.horas} horas · ${c.regime}`, est: aberto ? "Inscrições abertas" : "Em breve" });
    }
    junta(candAbre(a), { href: "curso-carpinteiro-de-construcao.html", ev: true, titulo: "Abrem as candidaturas ao curso de aprendizagem", sub: `Turma de setembro · até ${semAno(candFecha(a))}`, est: "Candidaturas" });
    if (hoje >= candAbre(a)) junta(candFecha(a), { href: "inscricao.html", ev: true, titulo: "Último dia de candidaturas ao curso de aprendizagem", sub: `Turma que começa a ${semAno(inicioCurso(a))}`, est: "Candidaturas" });
    junta(diaAberto(a), { href: "noticias.html#dia-aberto", ev: true, titulo: "Dia Aberto na oficina", sub: "Sábado, das 10h às 13h · entrada livre", est: "Evento" });
    junta(D(a, 8, 1), { href: "noticias.html", titulo: "Oficina fechada para manutenção", sub: `Durante o mês de agosto · reabre a ${semAno(D(a, 9, 1))}`, est: "Aviso" });
    junta(inicioCurso(a), { href: "curso-carpinteiro-de-construcao.html", titulo: "Início do curso de aprendizagem", sub: "Cerca de 3 anos · 3.775 horas · das 09h30 às 16h30", est: "Nova turma" });
    junta(planoPublicado(a), { href: "formacao-continua.html", ev: true, titulo: `Publicação do plano de formação contínua ${a + 1}`, sub: "Cursos curtos de janeiro a julho", est: "Novidade" });
  }
  return itens.sort((x, y) => x.t - y.t);
}

const itemAgenda = (i, aqui) =>
  `<a href="${aqui && i.href.startsWith("noticias.html#") ? i.href.slice(13) : i.href}"><span class="dt${i.ev ? " ev" : ""}"><time datetime="${iso(i.t)}"><b>${String(dia(i.t)).padStart(2, "0")}</b><small>${MES_CURTO[mes(i.t) - 1]} ${ano(i.t)}</small></time></span><span><h3>${esc(i.titulo)}</h3><p>${esc(i.sub)}</p></span><span class="est${i.ev ? " ev" : ""}">${esc(i.est)}</span></a>`;

// as notícias publicadas nos últimos doze meses (cada tema uma só vez), da mais recente para a mais antiga
function noticias(hoje) {
  const lista = [];
  for (let a = ano(hoje) - 1; a <= ano(hoje); a++)
    for (const n of NOTICIAS) {
      const t = n.data(a);
      if (t !== null && t <= hoje && hoje - t < 366 * DIA) lista.push({ ...n, t, a, tema: n.id, id: `${n.id}-${a}` });
    }
  const visto = new Set();
  return lista.sort((x, y) => y.t - x.t).filter((n) => !visto.has(n.tema) && visto.add(n.tema));
}

function promoPrincipal(hoje) {
  const da = proxima(diaAberto, hoje);
  const a = ano(hoje);
  const img = '<img src="img/fotos/dia-aberto-pavilhao.jpg" alt="Pavilhão da oficina com bancadas e madeira empilhada" loading="lazy">';
  if ((da - hoje) / DIA <= 150)
    return `<a href="noticias.html#dia-aberto">${img}<span class="kick">Agenda · ${DIA_SEMANA[semana(da)]}, <time datetime="${iso(da)}">${semAno(da)}</time></span><b>Dia Aberto ${ano(da)}: venha ver a oficina a trabalhar</b><span class="txt">Conheça os formadores, experimente as ferramentas e veja os trabalhos dos formandos.</span><span class="mais">Saber mais &rarr;</span></a>`;
  if (hoje >= candAbre(a) && hoje <= candFecha(a))
    return `<a href="curso-carpinteiro-de-construcao.html">${img}<span class="kick">Candidaturas abertas · até <time datetime="${iso(candFecha(a))}">${semAno(candFecha(a))}</time></span><b>Curso de aprendizagem: nova turma em setembro</b><span class="txt">Nível 4 em Marcenaria e Carpintaria. Começa a ${semAno(inicioCurso(a))}.</span><span class="mais">Ver o curso &rarr;</span></a>`;
  if (hoje < inicioCurso(a))
    return `<a href="curso-carpinteiro-de-construcao.html">${img}<span class="kick">Nova turma · <time datetime="${iso(inicioCurso(a))}">${semAno(inicioCurso(a))}</time></span><b>O curso de aprendizagem começa em setembro</b><span class="txt">As candidaturas fecharam a ${semAno(candFecha(a))}. Fale connosco se ainda quer entrar: pode haver vagas.</span><span class="mais">Ver o curso &rarr;</span></a>`;
  return `<a href="noticias.html#dia-aberto">${img}<span class="kick">Agenda · ${DIA_SEMANA[semana(da)]}, <time datetime="${iso(da)}">${semAno(da)}</time></span><b>Dia Aberto ${ano(da)}: venha ver a oficina a trabalhar</b><span class="txt">Conheça os formadores, experimente as ferramentas e veja os trabalhos dos formandos.</span><span class="mais">Saber mais &rarr;</span></a>`;
}

function promoPlano(hoje) {
  const a = ano(hoje);
  if (hoje >= planoPublicado(a))
    return `<a class="liso" href="formacao-continua.html"><span class="kick">Já publicado</span><b>Plano de Formação Contínua ${a + 1}</b><span class="txt">Dez cursos curtos, em pós-laboral ou ao sábado. As primeiras turmas começam em janeiro.</span><span class="mais">Ver o plano &rarr;</span></a>`;
  if (mes(hoje) <= 6)
    return `<a class="liso" href="formacao-continua.html"><span class="kick">Inscrições abertas</span><b>Plano de Formação Contínua ${a}</b><span class="txt">Cursos curtos em pós-laboral ou ao sábado, até julho.</span><span class="mais">Ver o plano &rarr;</span></a>`;
  return `<a class="liso" href="formacao-continua.html"><span class="kick">Em preparação</span><b>Plano de Formação Contínua ${a + 1}</b><span class="txt">Sai a ${semAno(planoPublicado(a))}: cursos curtos de janeiro a julho, em pós-laboral ou ao sábado.</span><span class="mais">Ver os cursos &rarr;</span></a>`;
}

function inicioTexto(hoje, rotulo) {
  const a = ano(hoje);
  const ini = proxima(inicioCurso, hoje);
  const ai = ano(ini);
  const b = rotulo ? "<b>Início:</b> " : "";
  if (ai === a && hoje >= candAbre(a) && hoje <= candFecha(a))
    return `${b}${extenso(ini)}. Candidaturas abertas até ${extenso(candFecha(a))}.`;
  if (ai === a && hoje > candFecha(a))
    return `${b}${extenso(ini)}. As candidaturas fecharam a ${semAno(candFecha(a))}; pergunte-nos se ainda há vagas. A turma seguinte abre candidaturas a ${extenso(candAbre(a + 1))}.`;
  return `${b}${extenso(ini)}. Candidaturas de ${semAno(candAbre(ai))} a ${extenso(candFecha(ai))}.`;
}

export function calcular(agora = new Date()) {
  const hoje = hojeEmLisboa(agora);
  const out = {};
  const ag = agenda(hoje);
  out["agenda-curta"] = ag.slice(0, 6).map((i) => itemAgenda(i)).join("");
  out["agenda"] = ag.slice(0, 10).map((i) => itemAgenda(i, true)).join("");
  out["promo"] = promoPrincipal(hoje) + promoPlano(hoje);
  out["anos"] = `${ano(hoje) - FUNDACAO} anos`;

  const ns = noticias(hoje);
  out["noticias-curtas"] = ns.slice(0, 3).map((n) =>
    `<div class="card"><img src="img/fotos/${n.img}" alt="${esc(n.alt)}" loading="lazy"><div><span class="tag">Notícia</span><time class="data" datetime="${iso(n.t)}">${extenso(n.t)}</time><h3 style="margin-top:6px"><a href="noticias.html#${n.id}">${esc(n.titulo(n.a))}</a></h3><p>${esc(n.resumo(n.a))}</p><a href="noticias.html#${n.id}">Ler mais</a></div></div>`).join("");
  out["noticias"] = ns.map((n) =>
    `<article class="noticia" id="${n.id}"><img src="img/fotos/${n.img}" alt="${esc(n.alt)}" loading="lazy"><div><span class="tag">Notícia</span> <time class="data" datetime="${iso(n.t)}">· ${extenso(n.t)}</time><h2>${esc(n.titulo(n.a))}</h2>${n.texto(n.a).map((p) => `<p>${p}</p>`).join("")}</div></article>`).join("");

  const da = proxima(diaAberto, hoje);
  out["da-kick"] = `Evento · ${DIA_SEMANA[semana(da)]}, <time datetime="${iso(da)}T10:00">${extenso(da)}</time> · 10h–13h`;
  out["da-titulo"] = `Dia Aberto ${ano(da)}`;

  out["curso-inicio"] = inicioTexto(hoje, true);
  out["faq-inicio"] = `A próxima turma do curso de aprendizagem começa a ${inicioTexto(hoje, false)} As datas dos cursos curtos estão na <a href="noticias.html">agenda</a>. Pode deixar já a sua <a href="inscricao.html">pré-inscrição</a>, sem compromisso.`;

  for (const c of CONTINUA) {
    const t = proxima(c.data, hoje);
    out[c.id] = `<time datetime="${iso(t)}">${curta(t)}</time>`;
  }

  const ini = proxima(inicioCurso, hoje);
  const morada = { "@type": "Place", name: "Centro de Formação em Carpintaria e Construção em Madeira", address: { "@type": "PostalAddress", streetAddress: "R. do Cruzeiro", postalCode: "1300-332", addressLocality: "Lisboa", addressCountry: "PT" } };
  out["ld-eventos"] = ld({
    "@context": "https://schema.org",
    "@type": "Event",
    name: `Dia Aberto ${ano(da)}`,
    startDate: `${iso(da)}T10:00:00`,
    endDate: `${iso(da)}T13:00:00`,
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    isAccessibleForFree: true,
    location: morada,
    organizer: { "@type": "EducationalOrganization", name: "Centro de Formação em Carpintaria e Construção em Madeira", url: "https://cfccm.pt/" },
  });
  out["ld-curso"] = ld({
    "@context": "https://schema.org",
    "@type": "Course",
    name: "Técnico/a de Marcenaria e Carpintaria",
    description: "Curso de aprendizagem de nível 4 do Quadro Nacional de Qualificações, no Centro e em empresas da indústria da madeira e do mobiliário.",
    educationalCredentialAwarded: "Nível 4 do QNQ",
    provider: { "@type": "EducationalOrganization", name: "Centro de Formação em Carpintaria e Construção em Madeira", url: "https://cfccm.pt/" },
    hasCourseInstance: { "@type": "CourseInstance", courseMode: "Onsite", startDate: iso(ini), location: morada },
  });
  return out;
}
