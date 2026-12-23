// Plano de estudos: each part sits behind its own button; nothing is open at first.
(function () {
  document.querySelectorAll(".pl").forEach(function (pl) {
    var bs = pl.querySelectorAll(".pl-b button"), ps = pl.querySelectorAll(".pl-p");
    ps.forEach(function (p) { p.hidden = true; });
    bs.forEach(function (b, i) {
      b.setAttribute("aria-expanded", "false");
      b.addEventListener("click", function () {
        var open = b.getAttribute("aria-expanded") === "true";
        bs.forEach(function (x, j) { x.setAttribute("aria-expanded", "false"); ps[j].hidden = true; });
        if (!open) { b.setAttribute("aria-expanded", "true"); ps[i].hidden = false; }
      });
    });
  });
})();
