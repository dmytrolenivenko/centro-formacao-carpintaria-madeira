// Validação de certificados.
// Cada registo em certificados.js está cifrado: só o número do certificado
// junto com a data de nascimento do titular permite ler o nome e o curso.
(function () {
  var enc = new TextEncoder();

  function hex(buf) {
    return Array.prototype.map.call(new Uint8Array(buf), function (b) {
      return ("0" + b.toString(16)).slice(-2);
    }).join("");
  }
  function b64(s) {
    return Uint8Array.from(atob(s), function (c) { return c.charCodeAt(0); });
  }
  function limpar(n) {
    return n.trim().toUpperCase().replace(/\s+/g, "");
  }

  async function procurar(numero, nascimento) {
    var id = hex(await crypto.subtle.digest("SHA-256", enc.encode("cfccm:" + numero)));
    var reg = (window.CERTIFICADOS || []).filter(function (x) { return x.id === id; })[0];
    if (!reg) return null;
    var base = await crypto.subtle.importKey("raw", enc.encode(numero + "|" + nascimento), "PBKDF2", false, ["deriveKey"]);
    var chave = await crypto.subtle.deriveKey(
      { name: "PBKDF2", salt: enc.encode(id), iterations: 250000, hash: "SHA-256" },
      base, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
    try {
      var claro = await crypto.subtle.decrypt({ name: "AES-GCM", iv: b64(reg.iv) }, chave, b64(reg.ct));
      return JSON.parse(new TextDecoder().decode(claro));
    } catch (e) {
      return null; // data de nascimento errada
    }
  }

  function linha(el, rotulo, valor) {
    el.appendChild(document.createElement("br"));
    el.appendChild(document.createTextNode(rotulo + valor));
  }

  document.getElementById("f").addEventListener("submit", async function (e) {
    e.preventDefault();
    var r = document.getElementById("res");
    var numero = limpar(document.getElementById("num").value);
    var nascimento = document.getElementById("dn").value;
    r.style.display = "block";
    r.className = "";
    r.textContent = "A verificar…";
    var c = null;
    try { c = await procurar(numero, nascimento); } catch (err) { c = null; }
    r.textContent = "";
    var b = document.createElement("b");
    if (c) {
      r.className = "ok";
      b.textContent = "Certificado válido.";
      r.appendChild(b);
      linha(r, "Titular: ", c.nome);
      linha(r, "Curso: ", c.curso);
      linha(r, "Data de conclusão: ", c.data.split("-").reverse().join("/"));
    } else {
      r.className = "no";
      b.textContent = "Não foi possível validar este certificado.";
      r.appendChild(b);
      linha(r, "", "Confirme o número e a data de nascimento do titular. Se o problema continuar, contacte o Centro.");
    }
  });
})();
