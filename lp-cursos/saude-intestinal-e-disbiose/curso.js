/* LP do curso Saúde Intestinal e Disbiose
   - Todos os botões de WhatsApp (e o flutuante) abrem o pop-up: nome, WhatsApp e e-mail
   - O lead vai para a planilha "Leads do site - Empatia Humana" (Apps Script) com UTMs e origem
   - Depois abre o WhatsApp da equipe com o nome da pessoa na mensagem
   Eventos no dataLayer (sem nome, telefone ou e-mail): abriu_formulario, inicio_formulario,
   lead (lead_id, origem), clique_whatsapp (origem), rolagem_50. */
(function () {
  "use strict";
  var w = window, d = document;
  var NUMERO = "5594991182268";
  var PLANILHA = "https://script.google.com/macros/s/AKfycbyDABfRPIiGlrl3FKf62RpGYAWL0ODpTfLBtv8lNuq--mf9JXOHP9l9e2VHZE7y3blw3w/exec";
  var INTERESSE = "Curso Saúde Intestinal e Disbiose";
  var PAGINA_ID = "curso-saude-intestinal-e-disbiose";
  var reduz = w.matchMedia && w.matchMedia("(prefers-reduced-motion: reduce)").matches;

  w.dataLayer = w.dataLayer || [];
  function sinal(evento, dados) {
    var base = { event: evento, pagina_tipo: "curso", pagina_tratamento: "saude-intestinal-e-disbiose" };
    if (dados) for (var k in dados) if (Object.prototype.hasOwnProperty.call(dados, k)) base[k] = dados[k];
    w.dataLayer.push(base);
  }

  /* ---------- Origem (UTM e clid): último toque na sessão, primeiro toque no aparelho com consentimento ---------- */
  var CHAVES = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid", "gclid", "gbraid", "wbraid"];
  function lerJ(store, chave) { try { return JSON.parse(store.getItem(chave) || "null"); } catch (e) { return null; } }
  function gravarJ(store, chave, valor) { try { store.setItem(chave, JSON.stringify(valor)); } catch (e) {} }
  (function () {
    var params = new URLSearchParams(location.search), atual = {};
    CHAVES.forEach(function (k) { var v = params.get(k); if (v) atual[k] = v.slice(0, 150); });
    if (!Object.keys(atual).length) return;
    atual.em = new Date().toISOString();
    gravarJ(sessionStorage, "lp_ultimo_toque", atual);
    if (!lerJ(sessionStorage, "lp_primeiro_toque")) gravarJ(sessionStorage, "lp_primeiro_toque", atual);
    function guardaPrimeiro() { if (!lerJ(localStorage, "lp_primeiro_toque")) gravarJ(localStorage, "lp_primeiro_toque", atual); }
    var med = w.LP_MEDICAO;
    if (med && med.consentiu()) guardaPrimeiro();
    else if (med) med.aoEscolher(function (sim) { if (sim) guardaPrimeiro(); });
  })();
  function origem() {
    return {
      ultimo: lerJ(sessionStorage, "lp_ultimo_toque") || {},
      primeiro: lerJ(localStorage, "lp_primeiro_toque") || lerJ(sessionStorage, "lp_primeiro_toque") || {},
    };
  }
  function linkWhats(texto) {
    var o = origem().ultimo;
    var ref = [o.utm_source, o.utm_campaign, o.utm_content].filter(Boolean).join("-");
    if (ref) texto += "\n\n(ref: " + ref.slice(0, 60) + ")";
    return "https://wa.me/" + NUMERO + "?text=" + encodeURIComponent(texto);
  }

  /* ---------- Pop-up de inscrição ---------- */
  var modal = d.getElementById("inscricao");
  var temDialog = modal && typeof modal.showModal === "function";
  var form = modal && modal.querySelector("form");
  var origemAtual = "pagina", mensagemAtual = "", comecou = false, enviando = false;

  function abrir(origemClique, mensagem) {
    origemAtual = origemClique || "pagina";
    mensagemAtual = mensagem || "Quero saber mais sobre o curso Saúde Intestinal e Disbiose (09/01/2027).";
    modal.classList.remove("modal--ok");
    sinal("abriu_formulario", { origem: "curso_" + origemAtual });
    modal.showModal();
    if (w.matchMedia && w.matchMedia("(pointer: fine)").matches) form.elements.nome.focus();
  }

  d.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("[data-inscrever]");
    if (!a) return;
    var origemClique = a.getAttribute("data-origem") || "pagina";
    if (temDialog) {
      e.preventDefault();
      abrir(origemClique, a.getAttribute("data-wa"));
    } else {
      // Navegador sem pop-up: segue direto para o WhatsApp
      a.href = linkWhats("Olá! " + (a.getAttribute("data-wa") || ""));
      sinal("clique_whatsapp", { origem: "curso_" + origemClique });
    }
  });

  if (temDialog && form) {
    var nome = form.elements.nome, tel = form.elements.whatsapp, email = form.elements.email;
    var botao = form.querySelector('button[type="submit"]');
    var rotuloBotao = botao.querySelector("span").textContent;

    modal.addEventListener("click", function (e) {
      if (e.target === modal || (e.target.closest && e.target.closest("[data-fechar]"))) modal.close();
    });
    modal.addEventListener("close", function () {
      enviando = false;
      botao.disabled = false;
      botao.querySelector("span").textContent = rotuloBotao;
    });

    var DDDS = "11 12 13 14 15 16 17 18 19 21 22 24 27 28 31 32 33 34 35 37 38 41 42 43 44 45 46 47 48 49 51 53 54 55 61 62 63 64 65 66 67 68 69 71 73 74 75 77 79 81 82 83 84 85 86 87 88 89 91 92 93 94 95 96 97 98 99".split(" ");
    var DOMINIOS = { "gmial.com": "gmail.com", "gmal.com": "gmail.com", "gmai.com": "gmail.com", "gmail.co": "gmail.com", "gmail.con": "gmail.com", "gamil.com": "gmail.com", "hotmal.com": "hotmail.com", "hotmail.co": "hotmail.com", "hotmail.con": "hotmail.com", "hotmial.com": "hotmail.com", "outlok.com": "outlook.com", "yahoo.com.b": "yahoo.com.br", "icloud.co": "icloud.com" };
    var digitos = function (v) {
      var x = String(v || "").replace(/\D/g, "");
      if ((x.length === 12 || x.length === 13) && x.indexOf("55") === 0) x = x.slice(2);
      if ((x.length === 11 || x.length === 12) && x[0] === "0") x = x.slice(1);
      return x;
    };
    var telValido = function (x) {
      if (x.length !== 10 && x.length !== 11) return false;
      if (DDDS.indexOf(x.slice(0, 2)) < 0) return false;
      if (x.length === 11 && x[2] !== "9") return false;
      return !/^(\d)\1+$/.test(x.slice(2));
    };
    var mascara = function (x) {
      if (x.length <= 2) return x.length ? "(" + x : "";
      var meio = x.length > 10 ? 5 : 4;
      if (x.length <= 2 + meio) return "(" + x.slice(0, 2) + ") " + x.slice(2);
      return "(" + x.slice(0, 2) + ") " + x.slice(2, 2 + meio) + "-" + x.slice(2 + meio, 11);
    };
    var emailValido = function (v) { return /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v); };
    var erro = function (campo, msg) {
      var p = d.getElementById(campo.id + "-erro");
      if (msg) campo.setAttribute("aria-invalid", "true"); else campo.removeAttribute("aria-invalid");
      if (p) { p.textContent = msg || ""; p.hidden = !msg; }
    };

    form.addEventListener("focusin", function () {
      if (comecou) return;
      comecou = true;
      sinal("inicio_formulario", { origem: "curso_" + origemAtual });
    });
    /* Máscaras: aplica a regra ao texto e mantém o cursor no mesmo ponto da digitação */
    var mascarar = function (campo, regra) {
      var v = campo.value, pos = campo.selectionStart;
      var novo = regra(v);
      if (novo === v) return;
      var cursor = pos == null ? novo.length : regra(v.slice(0, pos)).length;
      campo.value = novo;
      try { campo.setSelectionRange(cursor, cursor); } catch (e) {}
    };

    // WhatsApp: (94) 99999-9999 — o cursor acompanha os dígitos, mesmo editando no meio
    tel.addEventListener("input", function () {
      var bruto = tel.value, pos = tel.selectionStart == null ? bruto.length : tel.selectionStart;
      var todos = bruto.replace(/\D/g, ""), x = todos;
      var comMais = /^\s*\+/.test(bruto);
      if (comMais && x.length <= 2) return; // ainda digitando o +55
      if ((comMais || x.length >= 12) && x.indexOf("55") === 0) x = x.slice(2); // código do país
      x = x.replace(/^0+/, ""); // zero antes do DDD
      var antes = Math.max(0, bruto.slice(0, pos).replace(/\D/g, "").length - (todos.length - x.length));
      x = x.slice(0, 11);
      tel.value = mascara(x);
      var cursor = tel.value.length, n = 0;
      if (antes < x.length) for (var i = 0; i < tel.value.length; i++) { if (/\d/.test(tel.value[i]) && ++n === antes) { cursor = i + 1; break; } }
      if (antes === 0) cursor = tel.value.indexOf("(") === 0 ? 1 : 0;
      try { tel.setSelectionRange(cursor, cursor); } catch (e) {}
      if (tel.getAttribute("aria-invalid")) erro(tel, "");
    });

    // Nome: só letras, espaço, hífen e apóstrofo; inicial maiúscula em cada nome (menos "da", "de", "do", "dos", "das", "e")
    var LIGACOES = ["da", "de", "do", "das", "dos", "e", "di", "du"];
    var regraNome = function (v) {
      return v.replace(/[^A-Za-zÀ-ÖØ-öø-ÿ' -]/g, "").replace(/^\s+/, "").replace(/\s{2,}/g, " ")
        .replace(/(^|[\s-])([^\s-]+)/g, function (m, sep, p) {
          if (sep && LIGACOES.indexOf(p.toLowerCase()) > -1) return sep + p.toLowerCase();
          return sep + p.charAt(0).toLocaleUpperCase("pt-BR") + p.slice(1);
        });
    };
    nome.addEventListener("input", function () {
      mascarar(nome, regraNome);
      if (nome.getAttribute("aria-invalid")) erro(nome, "");
    });
    nome.addEventListener("blur", function () {
      var v = nome.value.trim();
      var semLigacoes = v.split(/\s+/).filter(function (p) { return LIGACOES.indexOf(p.toLowerCase()) < 0; }).join(" ");
      // NOME TODO EM MAIÚSCULAS vira "Nome Todo em Maiúsculas"
      if (semLigacoes.length > 1 && semLigacoes === semLigacoes.toLocaleUpperCase("pt-BR")) v = regraNome(v.toLocaleLowerCase("pt-BR"));
      nome.value = v;
    });

    // E-mail: minúsculas, sem espaços nem acentos, um único @
    var regraEmail = function (v) {
      var x = v.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9@._+-]/g, "");
      var i = x.indexOf("@");
      return i < 0 ? x : x.slice(0, i + 1) + x.slice(i + 1).replace(/@/g, "");
    };
    email.addEventListener("input", function () {
      mascarar(email, regraEmail);
      if (email.getAttribute("aria-invalid")) erro(email, "");
    });
    email.addEventListener("blur", function () {
      var v = email.value.trim().toLowerCase();
      var dom = v.split("@")[1];
      if (!dom || !DOMINIOS[dom]) return;
      var sugestao = v.split("@")[0] + "@" + DOMINIOS[dom];
      var p = d.getElementById(email.id + "-erro");
      p.hidden = false;
      p.textContent = "";
      var b = d.createElement("button");
      b.type = "button";
      b.className = "sugestao";
      b.textContent = "Você quis dizer " + sugestao + "?";
      b.addEventListener("click", function () { email.value = sugestao; p.hidden = true; email.focus(); });
      p.appendChild(b);
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (enviando) return;
      var vNome = nome.value.replace(/\s+/g, " ").trim();
      var vTel = digitos(tel.value);
      var vEmail = email.value.trim();
      var primeiro = null;
      if (vNome.length < 2) { erro(nome, "Escreva seu nome para a equipe saber com quem vai falar."); primeiro = nome; } else erro(nome, "");
      if (!telValido(vTel)) { erro(tel, vTel.length < 10 ? "Confira o número: coloque o DDD e o celular, por exemplo (94) 99999-9999." : "Esse número não parece um celular válido. Confira o DDD e os dígitos."); primeiro = primeiro || tel; } else erro(tel, "");
      if (!vEmail) { erro(email, "Coloque seu e-mail para receber as informações do curso."); primeiro = primeiro || email; }
      else if (!emailValido(vEmail)) { erro(email, "Confira o e-mail, por exemplo maria@gmail.com."); primeiro = primeiro || email; }
      else erro(email, "");
      if (primeiro) { primeiro.focus(); return; }

      enviando = true;
      botao.disabled = true;
      botao.querySelector("span").textContent = "Abrindo o WhatsApp…";

      var leadId = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      var o = origem();
      var dados = {
        lead_id: leadId,
        nome: vNome.slice(0, 80),
        whatsapp: "55" + vTel,
        email: vEmail.slice(0, 120),
        interesse: INTERESSE,
        tratamento_pagina: PAGINA_ID,
        formulario: ("curso_" + origemAtual).slice(0, 20),
        pagina: location.href.split("#")[0].split("?")[0],
        utm_source: o.ultimo.utm_source || "",
        utm_medium: o.ultimo.utm_medium || "",
        utm_campaign: o.ultimo.utm_campaign || "",
        utm_content: o.ultimo.utm_content || "",
        utm_term: o.ultimo.utm_term || "",
        clique: o.ultimo.fbclid ? "fbclid" : o.ultimo.gclid ? "gclid" : o.ultimo.gbraid ? "gbraid" : o.ultimo.wbraid ? "wbraid" : "",
        primeira_origem: [o.primeiro.utm_source, o.primeiro.utm_campaign].filter(Boolean).join(" / "),
        origem: d.referrer || "",
        site: form.elements.site ? form.elements.site.value : "",
      };

      // Planilha: envio que termina mesmo se a pessoa sair da página
      try {
        var corpo = new URLSearchParams(dados);
        var foi = navigator.sendBeacon && navigator.sendBeacon(PLANILHA, corpo);
        if (!foi) fetch(PLANILHA, { method: "POST", mode: "no-cors", keepalive: true, body: corpo }).catch(function () {});
      } catch (err) {}

      sinal("lead", { lead_id: leadId, origem: dados.formulario });
      if (typeof w.fbq === "function") w.fbq("track", "Lead", { content_name: INTERESSE, content_category: "Cursos Presenciais" }, { eventID: leadId });
      sinal("clique_whatsapp", { origem: dados.formulario });
      if (typeof w.fbq === "function") w.fbq("track", "Contact");

      var primeiroNome = vNome.split(" ")[0];
      var destino = linkWhats("Olá! Meu nome é " + primeiroNome + ". " + mensagemAtual);
      var ok = modal.querySelector(".modal__ok");
      ok.querySelector("[data-primeiro-nome]").textContent = primeiroNome;
      ok.querySelector("[data-wa-final]").href = destino;
      modal.classList.add("modal--ok");
      form.reset();
      comecou = false;

      // Abre no mesmo toque (o navegador não bloqueia); se bloquear, abre nesta aba
      var janela = null;
      try { janela = w.open(destino, "_blank"); } catch (err) {}
      if (janela) { try { janela.opener = null; } catch (err) {} }
      else setTimeout(function () { location.href = destino; }, 250);
    });
  }

  /* ---------- Vídeo da turma: toca só quando aparece na tela ---------- */
  var caixa = d.querySelector(".video");
  if (caixa) {
    var video = caixa.querySelector("video");
    var som = caixa.querySelector(".video__som");
    var ICONE_MUDO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5z"/><path d="M22 9l-6 6M16 9l6 6"/></svg>';
    var ICONE_SOM = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg>';
    var naTela = false, pediuPlay = !reduz;
    var tocar = function () { var p = video.play(); if (p && p.catch) p.catch(function () {}); };
    var rotulo = function () {
      var ligado = !video.muted && !video.paused;
      som.setAttribute("aria-pressed", ligado ? "true" : "false");
      som.innerHTML = (ligado ? ICONE_SOM : ICONE_MUDO) + "<span>" + (ligado ? "Desativar som" : (video.paused && reduz ? "Assistir com som" : "Ativar som")) + "</span>";
    };
    if ("IntersectionObserver" in w) {
      new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          naTela = e.isIntersecting;
          if (naTela && pediuPlay) tocar(); else if (!naTela) video.pause();
        });
      }, { threshold: 0.35 }).observe(caixa);
    }
    som.addEventListener("click", function () {
      if (video.paused || video.muted) { video.muted = false; pediuPlay = true; tocar(); }
      else video.muted = true;
      setTimeout(rotulo, 60);
    });
    video.addEventListener("volumechange", rotulo);
    video.addEventListener("play", rotulo);
    video.addEventListener("pause", rotulo);
    rotulo();
  }

  /* ---------- Botão flutuante: no celular só aparece depois que o botão do topo sai da tela ---------- */
  var ctaTopo = d.querySelector(".hero .cta");
  if (ctaTopo && "IntersectionObserver" in w) {
    new IntersectionObserver(function (es) {
      es.forEach(function (e) { d.documentElement.classList.toggle("hero-cta-visivel", e.isIntersecting); });
    }).observe(ctaTopo);
  } else {
    d.documentElement.classList.remove("hero-cta-visivel");
  }

  /* ---------- Rolagem de 50% ---------- */
  var marcou50 = false;
  function rolagem() {
    if (marcou50) return;
    var h = d.documentElement;
    if ((h.scrollTop + innerHeight) / h.scrollHeight >= 0.5) { marcou50 = true; sinal("rolagem_50"); }
  }

  /* ---------- Animações de entrada ao rolar ---------- */
  var alvos = d.querySelectorAll("[data-revela]");
  if (reduz || !("IntersectionObserver" in w)) {
    alvos.forEach(function (el) { el.classList.add("visivel"); });
  } else {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("visivel"); io.unobserve(e.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });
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
