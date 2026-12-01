/* LP do curso: links de WhatsApp com mensagem por bloco, eventos de medição e animações.
   Eventos no dataLayer (sem dado pessoal): clique_whatsapp (origem), rolagem_50.
   O GTM (GTM-N4BXNL74) já envia clique_whatsapp ao GA4 pelo acionador existente. */
(function () {
  "use strict";
  var w = window, d = document;
  var NUMERO = "5594991182268";
  var PAGINA = { pagina_tipo: "curso", pagina_tratamento: "saude-intestinal-e-disbiose" };
  w.dataLayer = w.dataLayer || [];

  /* ---------- Origem da visita (UTM) para o atendimento saber de onde veio ---------- */
  var q = new URLSearchParams(location.search);
  var utm = ["utm_source", "utm_medium", "utm_campaign", "utm_content"].map(function (k) { return q.get(k) || ""; });
  try {
    if (utm[0]) sessionStorage.setItem("lp_utm", JSON.stringify(utm));
    else utm = JSON.parse(sessionStorage.getItem("lp_utm") || "null") || utm;
  } catch (e) {}
  function codigo(origem) {
    var partes = ["SID", origem];
    if (utm[0]) partes.push(utm[0]);
    if (utm[2]) partes.push(utm[2]);
    return partes.join("-").replace(/[^A-Za-z0-9_-]/g, "").slice(0, 60);
  }

  /* ---------- Links de WhatsApp ---------- */
  d.querySelectorAll("a[data-wa]").forEach(function (a) {
    var origem = a.getAttribute("data-origem") || "pagina";
    var texto = a.getAttribute("data-wa") + "\n\n(código: " + codigo(origem) + ")";
    a.href = "https://wa.me/" + NUMERO + "?text=" + encodeURIComponent(texto);
    a.addEventListener("click", function () {
      w.dataLayer.push(Object.assign({ event: "clique_whatsapp", origem: "curso_" + origem }, PAGINA));
      if (typeof w.fbq === "function") {
        w.fbq("track", "Lead", { content_name: "Inscrição Curso Saúde Intestinal", content_category: "Cursos Presenciais", value: 0, currency: "BRL" });
      }
    });
  });

  /* ---------- Rolagem de 50% ---------- */
  var marcou50 = false;
  function rolagem() {
    if (marcou50) return;
    var h = d.documentElement;
    if ((h.scrollTop + innerHeight) / h.scrollHeight >= 0.5) {
      marcou50 = true;
      w.dataLayer.push(Object.assign({ event: "rolagem_50" }, PAGINA));
    }
  }

  /* ---------- Barra fixa no celular: aparece depois do primeiro botão e some no fechamento ---------- */
  var barra = d.querySelector(".barra");
  var heroCta = d.querySelector(".hero .cta");
  var fecha = d.querySelector(".fecha");
  var passouHero = false, vendoFecha = false;
  function atualizaBarra() { if (barra) barra.classList.toggle("ativa", passouHero && !vendoFecha); }
  if ("IntersectionObserver" in w && barra) {
    new IntersectionObserver(function (es) {
      es.forEach(function (e) { passouHero = !e.isIntersecting && e.boundingClientRect.top < 0; });
      atualizaBarra();
    }).observe(heroCta);
    new IntersectionObserver(function (es) {
      es.forEach(function (e) { vendoFecha = e.isIntersecting; });
      atualizaBarra();
    }, { rootMargin: "0px 0px -20% 0px" }).observe(fecha);
  }

  /* ---------- Animações de entrada ao rolar ---------- */
  var reduz = w.matchMedia && w.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var alvos = d.querySelectorAll("[data-revela]");
  if (reduz || !("IntersectionObserver" in w)) {
    alvos.forEach(function (el) { el.classList.add("visivel"); });
  } else {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("visivel"); io.unobserve(e.target); }
      });
    }, { rootMargin: "0px 0px -12% 0px", threshold: 0.08 });
    alvos.forEach(function (el) { io.observe(el); });
  }

  /* ---------- Linha do programa que acompanha a rolagem ---------- */
  var eixos = d.querySelector(".eixos");
  var linha = d.querySelector(".eixos__linha");
  function progresso() {
    if (!eixos || !linha || reduz) return;
    var r = eixos.getBoundingClientRect();
    var p = (innerHeight * 0.6 - r.top) / r.height;
    linha.style.setProperty("--p", Math.max(0, Math.min(1, p)).toFixed(3));
  }

  var pendente = false;
  function aoRolar() {
    if (pendente) return;
    pendente = true;
    requestAnimationFrame(function () { pendente = false; rolagem(); progresso(); });
  }
  addEventListener("scroll", aoRolar, { passive: true });
  addEventListener("resize", aoRolar, { passive: true });
  progresso();
})();
