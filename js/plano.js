// Plano de estudos: each part sits behind its own button. With several tabs the first one starts open; a single button starts closed.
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
    if (bs.length > 1) { bs[0].setAttribute("aria-expanded", "true"); ps[0].hidden = false; }
  });
})();
