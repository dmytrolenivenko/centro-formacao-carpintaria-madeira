// Envia os formulários do site por email para geral@cfccm.pt, através do Web3Forms.
// A chave de acesso do Web3Forms é pública por natureza: só permite enviar para o email registado.
(function () {
  var CHAVE = "3b2181a5-a418-4eae-af04-442fdc3ec7d8";
  var DESTINO = "geral@cfccm.pt";

  function aviso(f, tipo, titulo, texto) {
    var x = f.parentNode.querySelector(".env-aviso");
    if (!x) {
      x = document.createElement("div");
      x.className = "env-aviso";
      x.setAttribute("role", "status");
      f.insertAdjacentElement("afterend", x);
    }
    x.className = "env-aviso " + tipo;
    x.innerHTML = "";
    var b = document.createElement("b");
    b.textContent = titulo;
    var p = document.createElement("p");
    p.textContent = texto;
    x.appendChild(b);
    x.appendChild(p);
    return x;
  }

  function copiaManual(f, x) {
    // se o envio falhar, a pessoa pode copiar o texto e enviar por email
    var t = [];
    new FormData(f).forEach(function (v, k) {
      if (k === "access_key" || k === "subject" || k === "from_name" || k === "botcheck") return;
      if (String(v).trim()) t.push(k + ": " + v);
    });
    var a = document.createElement("textarea");
    a.readOnly = true;
    a.rows = 6;
    a.value = t.join("\n");
    var bt = document.createElement("button");
    bt.type = "button";
    bt.textContent = "Copiar texto";
    bt.onclick = function () {
      a.select();
      (navigator.clipboard ? navigator.clipboard.writeText(a.value) : Promise.reject()).catch(function () { document.execCommand("copy"); });
      bt.textContent = "Texto copiado";
    };
    var p = document.createElement("p");
    p.innerHTML = 'Pode também copiar o texto e enviá-lo para <a href="mailto:' + DESTINO + '">' + DESTINO + "</a>.";
    x.appendChild(p);
    x.appendChild(a);
    x.appendChild(bt);
  }

  document.querySelectorAll("form[data-enviar]").forEach(function (f) {
    f.addEventListener("submit", async function (e) {
      e.preventDefault();
      var botao = f.querySelector("button:not([type=button])");
      var texto = botao.textContent;
      botao.disabled = true;
      botao.textContent = "A enviar…";
      var dados = {};
      new FormData(f).forEach(function (v, k) { if (String(v).trim()) dados[k] = v; });
      // no email, o nome do curso como aparece na lista, e "Sim" em vez de "on"
      f.querySelectorAll("select[name]").forEach(function (sel) {
        var o = sel.options[sel.selectedIndex];
        if (o && o.value) dados[sel.name] = o.text;
      });
      f.querySelectorAll("input[type=checkbox][name]:not([name=botcheck])").forEach(function (c) {
        if (c.checked) dados[c.name] = "Sim";
      });
      delete dados.botcheck;
      if (f.querySelector("input[name=botcheck]").checked) dados.botcheck = true;
      dados.access_key = CHAVE;
      // responder diretamente a quem escreveu, se deixou um email
      var mail = f.querySelector("input[type=email]");
      if (mail && mail.value) dados.replyto = mail.value;
      var ok = false;
      try {
        if (!CHAVE) throw new Error("sem chave");
        var r = await fetch("https://api.web3forms.com/submit", {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify(dados),
        });
        var j = await r.json();
        ok = r.ok && j.success;
      } catch (err) { ok = false; }
      botao.disabled = false;
      botao.textContent = texto;
      if (ok) {
        aviso(f, "ok", f.getAttribute("data-ok") || "Mensagem enviada.", f.getAttribute("data-ok-texto") || "Obrigado. Vamos responder-lhe em breve.");
        f.reset();
      } else {
        var x = aviso(f, "no", "Não foi possível enviar agora.", "Verifique a ligação à internet e tente de novo dentro de instantes.");
        copiaManual(f, x);
      }
      f.parentNode.querySelector(".env-aviso").scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
  });
})();
