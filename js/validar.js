// Validação de diplomas e certificados pelo ID da credencial.
// O ID é enviado à função /api/validar (functions/api/validar.js), que devolve só esse diploma.
(function () {
  // igual a tools/registar-certificado.mjs
  function limpar(n) {
    return n.normalize("NFKC").trim().toLowerCase().replace(/[\u2010-\u2015\u2212]/g, "-").replace(/\s+/g, "");
  }

  async function procurar(credencial) {
    var resp = await fetch("/api/validar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: credencial }),
      cache: "no-store",
    });
    if (resp.status === 404) return null;
    if (!resp.ok) throw new Error("verificação indisponível");
    return (await resp.json()).diploma || null;
  }

  var ENTIDADE = "Centro de Formação em Carpintaria e Construção em Madeira";
  var ROMANO = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII"];

  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt) e.textContent = txt;
    return e;
  }

  // uma secção numerada da certidão; linhas sem valor não aparecem
  function seccao(titulo, linhas) {
    var s = el("section", "cred-sec");
    s.appendChild(el("h2", "", titulo));
    var dl = el("dl");
    linhas.forEach(function (l) {
      if (!l || !l[1]) return;
      dl.appendChild(el("dt", "", l[0]));
      var dd = el("dd", l[3] || "", l[1]);
      if (l[2]) dd.appendChild(el("small", "", l[2]));
      dl.appendChild(dd);
    });
    s.appendChild(dl);
    return s;
  }

  function dataLonga(iso) {
    return iso ? new Date(iso + "T12:00:00").toLocaleDateString("pt-PT", { day: "numeric", month: "long", year: "numeric" }) : "";
  }

  function agora() {
    return new Date().toLocaleString("pt-PT", { timeZone: "Europe/Lisbon", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) + " (hora de Lisboa)";
  }

  // documento de identificação: só os últimos dígitos, como nos serviços públicos
  function documento(d) {
    if (!d || !d.final) return "";
    return (d.tipo || "Documento de identificação") + " n.º \u2022\u2022\u2022\u2022\u2022" + d.final;
  }

  function certidao(r, c, credencial) {
    var revogada = c.estado === "revogado";
    r.className = revogada ? "cred no revogada" : "cred ok";

    var faixa = el("div", "cred-faixa");
    faixa.appendChild(el("span", "cred-selo", revogada ? "\u2715" : "\u2713"));
    var ft = el("div");
    ft.appendChild(el("p", "cred-estado", revogada ? "Credencial revogada" : "Credencial válida"));
    ft.appendChild(el("p", "cred-sub", revogada
      ? (c.dataRevogacao ? "Revogada em " + dataLonga(c.dataRevogacao) + ". Este documento já não produz efeitos." : "Este documento já não produz efeitos.")
      : "Consta do registo de diplomas e certificados do Centro"));
    faixa.appendChild(ft);
    r.appendChild(faixa);

    var corpo = el("div", "cred-corpo");
    var tipo = (c.tipo || "Diploma").toLowerCase();
    corpo.appendChild(el("p", "cred-atesta", revogada
      ? "O " + ENTIDADE + " declara que o " + tipo + " com o ID " + credencial + ", emitido em nome de " + c.titular + ", foi revogado e não é válido."
      : "O " + ENTIDADE + " declara que o " + tipo + " com o ID " + credencial + " foi emitido em nome de " + c.titular + " e que os dados abaixo correspondem ao seu registo."));

    var nivel = c.nivelQNQ ? "Nível " + c.nivelQNQ + " do Quadro Nacional de Qualificações" : "";
    var periodo = c.periodoFormacao ? (c.periodoFormacao.inicio === c.periodoFormacao.fim ? String(c.periodoFormacao.inicio) : c.periodoFormacao.inicio + "–" + c.periodoFormacao.fim) : "";

    corpo.appendChild(seccao("Titular", [
      ["Nome", c.titular, "", "cred-titular"],
      ["Identificação", documento(c.documentoIdentificacao)],
    ]));
    corpo.appendChild(seccao("Qualificação", [
      ["Designação", c.tipo + (c.nivelQNQ ? " de Nível " + ROMANO[c.nivelQNQ] : "") + " em " + c.qualificacao],
      // os níveis do QNQ correspondem um a um aos do Quadro Europeu de Qualificações
      ["Nível", nivel, nivel ? "Corresponde ao nível " + c.nivelQNQ + " do Quadro Europeu de Qualificações" : ""],
      ["Referencial", c.referencialCNQ && c.referencialCNQ.designacao, c.referencialCNQ ? "Código " + c.referencialCNQ.codigo + " · Catálogo Nacional de Qualificações" : ""],
      ["Área de formação", c.areaFormacao && c.areaFormacao.designacao, c.areaFormacao ? "Código " + c.areaFormacao.codigo + " · CNAEF" : ""],
      ["Enquadramento legal", c.enquadramentoLegal],
    ]));
    corpo.appendChild(seccao("Percurso formativo", [
      ["Período de formação", periodo],
      ["Ano letivo de conclusão", c.anoLetivoConclusao],
      ["Carga horária", c.cargaHorariaHoras ? c.cargaHorariaHoras.toLocaleString("pt-PT") + " horas" : ""],
      ["Classificação final", c.classificacaoFinal],
    ]));
    corpo.appendChild(seccao("Emissão", [
      ["Entidade formadora", ENTIDADE, "R. do Cruzeiro, 1300-332 Lisboa"],
      ["Data de emissão", dataLonga(c.dataEmissao)],
      ["N.º de registo", c.numeroRegisto, "", "cred-mono"],
    ]));

    // verificação: QR para a ligação direta, ID e hora
    var ligacao = "https://cfccm.pt/validar-certificado?id=" + encodeURIComponent(credencial);
    var verif = el("div", "cred-verif");
    var qr = el("div", "cred-qr");
    try {
      var q = qrcode(0, "M");
      q.addData(ligacao);
      q.make();
      qr.innerHTML = q.createSvgTag({ cellSize: 3, margin: 0, scalable: true });
    } catch (err) { /* sem QR, o texto chega */ }
    verif.appendChild(qr);
    var vd = el("dl");
    vd.appendChild(el("dt", "", "ID da credencial"));
    vd.appendChild(el("dd", "cred-mono", credencial));
    vd.appendChild(el("dt", "", "Verificado em"));
    vd.appendChild(el("dd", "", agora()));
    vd.appendChild(el("dt", "", "Verificação"));
    vd.appendChild(el("dd", "", "cfccm.pt/validar-certificado"));
    vd.appendChild(el("p", "cred-onde", "Leia o código QR para confirmar estes dados no registo do Centro."));
    verif.appendChild(vd);
    corpo.appendChild(verif);

    corpo.appendChild(el("p", "cred-nota", "Esta certidão confirma os dados do registo do Centro na data e hora indicadas. Não substitui o diploma original."));
    r.appendChild(corpo);

    var acoes = el("div", "cred-acoes");
    var imprimir = el("button", "btn", "Imprimir ou guardar PDF");
    imprimir.type = "button";
    imprimir.addEventListener("click", function () { window.print(); });
    acoes.appendChild(imprimir);
    var copiar = el("button", "btn sec", "Copiar ligação de verificação");
    copiar.type = "button";
    copiar.addEventListener("click", function () {
      navigator.clipboard.writeText(ligacao).then(function () { copiar.textContent = "Ligação copiada"; });
    });
    acoes.appendChild(copiar);
    r.appendChild(acoes);
  }

  var form = document.getElementById("f");
  form.addEventListener("submit", async function (e) {
    e.preventDefault();
    var r = document.getElementById("res");
    var credencial = limpar(document.getElementById("num").value);
    r.style.display = "block";
    r.className = "cred";
    r.textContent = "A verificar…";
    var c = null;
    var botao = this.querySelector("button");
    botao.disabled = true;
    // a verificação demora sempre pelo menos 1,5 s, para não parecer instantânea
    var espera = new Promise(function (ok) { setTimeout(ok, 1500); });
    var falhou = false;
    try { c = await procurar(credencial); } catch (err) { c = null; falhou = true; }
    await espera;
    botao.disabled = false;
    r.textContent = "";
    document.body.classList.remove("com-resultado");
    if (c) {
      certidao(r, c, credencial);
      history.replaceState(null, "", "?id=" + encodeURIComponent(credencial));
      document.body.classList.add("com-resultado");
    } else if (falhou) {
      r.className = "cred no";
      r.appendChild(el("p", "cred-estado", "Não foi possível verificar agora"));
      r.appendChild(el("p", "", "O serviço de verificação não respondeu. Verifique a ligação à internet e tente de novo dentro de instantes."));
    } else {
      r.className = "cred no";
      r.appendChild(el("p", "cred-estado", "Credencial não encontrada"));
      r.appendChild(el("p", "", "Não existe nenhum diploma ou certificado do Centro com este ID. Confirme o ID tal como aparece no documento. Se o problema continuar, contacte o Centro."));
    }
  });

  // ligação direta (ex.: QR code no diploma): validar-certificado?id=...
  var pedido = new URLSearchParams(location.search).get("id");
  if (pedido) {
    document.getElementById("num").value = pedido;
    form.requestSubmit();
  }
})();
