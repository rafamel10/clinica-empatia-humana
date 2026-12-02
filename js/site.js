/* Site da Empatia Humana: formulário de lead (nome, WhatsApp, e-mail) que grava na planilha
   e leva direto para o WhatsApp, janela de agendamento, menu, barra fixa, filtros do blog e eventos.
   Eventos no dataLayer (nomes neutros, sem dado de saúde):
   inicio_formulario, lead (lead_id), clique_whatsapp (origem), abriu_formulario (origem),
   rolagem_50, abriu_duvida, cookies_aceitos / cookies_recusados (no medicao.js). */
(function () {
  "use strict";
  var w = window, d = document;
  var cfg = w.EMPATIA || {};
  var NUMERO = String(cfg.whatsapp || "5594991182268").replace(/\D/g, "");
  var reduzir = w.matchMedia && w.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var tratamentoPagina = d.body.getAttribute("data-tratamento") || "";

  /* Links antigos dos anúncios (?tratamento=varizes etc.) vão para a página do tratamento, mantendo as UTMs */
  (function () {
    var mapa = { varizes: "tratamentos/vasinhos-e-varizes/", dor: "tratamentos/ozonioterapia/", medidas: "tratamentos/lipo-ozonizada/", pele: "tratamentos/limpeza-de-pele/", intestino: "tratamentos/saude-intestinal/", cursos: "cursos/", integrativa: "tratamentos/consulta-integrativa/", soroterapia: "tratamentos/soroterapia/" };
    var params = new URLSearchParams(location.search);
    var alvo = mapa[String(params.get("tratamento") || "").toLowerCase()];
    if (!alvo || d.body.getAttribute("data-pagina") !== "inicio") return;
    params.delete("tratamento");
    var resto = params.toString();
    location.replace((w.EMPATIA_BASE || "/") + alvo + (resto ? "?" + resto : "") + location.hash);
  })();

  w.dataLayer = w.dataLayer || [];
  function sinal(evento, dados) {
    var base = { event: evento, pagina_tipo: d.body.getAttribute("data-pagina") || "", pagina_tratamento: tratamentoPagina || "geral" };
    if (dados) for (var k in dados) if (Object.prototype.hasOwnProperty.call(dados, k)) base[k] = dados[k];
    w.dataLayer.push(base);
  }

  /* Origem (UTM e clid): último toque na sessão, primeiro toque no aparelho com consentimento */
  var CHAVES = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid", "gclid", "gbraid", "wbraid"];
  function lerJ(store, chave) { try { return JSON.parse(store.getItem(chave) || "null"); } catch (e) { return null; } }
  function gravarJ(store, chave, valor) { try { store.setItem(chave, JSON.stringify(valor)); } catch (e) {} }
  (function () {
    var params = new URLSearchParams(location.search), atual = {};
    CHAVES.forEach(function (k) { var v = params.get(k); if (v) atual[k] = v.slice(0, 150); });
    if (!Object.keys(atual).length) return;
    atual.pagina = location.pathname;
    atual.em = new Date().toISOString();
    gravarJ(sessionStorage, "lp_ultimo_toque", atual);
    if (!lerJ(sessionStorage, "lp_primeiro_toque")) gravarJ(sessionStorage, "lp_primeiro_toque", atual);
    var med = w.LP_MEDICAO;
    if (med && med.consentiu() && !lerJ(localStorage, "lp_primeiro_toque")) gravarJ(localStorage, "lp_primeiro_toque", atual);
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

  /* Põe o nome da pessoa na mensagem do WhatsApp ("Olá! Meu nome é Ana. ...") */
  function comNome(url, nome) {
    if (!nome || url.indexOf("https://wa.me/") !== 0 || url.indexOf("?text=") < 0) return url;
    var partes = url.split("?text=");
    var texto;
    try { texto = decodeURIComponent(partes[1].replace(/\+/g, " ")); } catch (e) { return url; }
    if (texto.indexOf("Meu nome é") > -1) return url;
    texto = /^Olá!?\s*/i.test(texto) ? texto.replace(/^Olá!?\s*/i, "Olá! Meu nome é " + nome + ". ") : "Meu nome é " + nome + ". " + texto;
    return partes[0] + "?text=" + encodeURIComponent(texto);
  }

  /* Menu do celular: Esc fecha e o resto da página fica fora da tabulação enquanto ele está aberto */
  var menuBotao = d.querySelector(".menu-botao");
  var menu = d.getElementById("menu");
  function menuAberto() { return menuBotao && menuBotao.getAttribute("aria-expanded") === "true"; }
  function abrirFecharMenu(abrir) {
    menuBotao.setAttribute("aria-expanded", String(abrir));
    menuBotao.textContent = abrir ? "Fechar" : "Menu";
    d.body.classList.toggle("menu-aberto", abrir);
    ["main", ".rodape", "[data-barra-fixa]"].forEach(function (sel) {
      var el = d.querySelector(sel);
      if (!el) return;
      if (abrir) el.setAttribute("inert", ""); else el.removeAttribute("inert");
    });
  }
  if (menuBotao && menu) {
    menuBotao.addEventListener("click", function () { abrirFecharMenu(!menuAberto()); });
    menu.addEventListener("click", function (e) {
      if (e.target.closest("a") && menuAberto()) abrirFecharMenu(false);
    });
    d.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && menuAberto()) { abrirFecharMenu(false); menuBotao.focus(); }
    });
  }

  /* Janela de agendamento */
  var modal = d.getElementById("modal-agendar");
  var formModal = modal && modal.querySelector("[data-form-lead]");
  var cartaoPagina = d.getElementById("agendar");

  function abrirForm(origemClique, interesse) {
    sinal("abriu_formulario", { origem: origemClique || "botao" });
    // Se a página tem o formulário no topo e ele está perto, rola até ele; senão, abre a janela.
    if (formModal) {
      if (interesse) formModal.setAttribute("data-interesse", interesse);
      if (modal.showModal) {
        modal.showModal();
      } else {
        modal.setAttribute("open", "");
      }
      d.body.classList.add("modal-aberto");
      var nome = formModal.querySelector('input[name="nome"]');
      if (nome && !("ontouchstart" in w)) setTimeout(function () { nome.focus(); }, 50);
      return;
    }
    if (cartaoPagina) cartaoPagina.scrollIntoView({ behavior: reduzir ? "auto" : "smooth", block: "start" });
  }
  function fecharForm() {
    if (!modal) return;
    if (modal.close) modal.close(); else modal.removeAttribute("open");
    d.body.classList.remove("modal-aberto");
  }
  if (modal) {
    modal.addEventListener("click", function (e) {
      if (e.target === modal || (e.target.closest && e.target.closest("[data-fechar-form]"))) fecharForm();
    });
    modal.addEventListener("close", function () { d.body.classList.remove("modal-aberto"); });
  }
  d.addEventListener("click", function (e) {
    var g = e.target.closest && e.target.closest("[data-abrir-form]");
    if (!g) return;
    e.preventDefault();
    abrirForm(g.getAttribute("data-origem"), g.getAttribute("data-interesse"));
  });

  /* Formulários */
  var DDDS = "11 12 13 14 15 16 17 18 19 21 22 24 27 28 31 32 33 34 35 37 38 41 42 43 44 45 46 47 48 49 51 53 54 55 61 62 63 64 65 66 67 68 69 71 73 74 75 77 79 81 82 83 84 85 86 87 88 89 91 92 93 94 95 96 97 98 99".split(" ");
  function digitos(v) {
    var x = String(v || "").replace(/\D/g, "");
    if ((x.length === 12 || x.length === 13) && x.indexOf("55") === 0) x = x.slice(2);
    if ((x.length === 11 || x.length === 12) && x[0] === "0") x = x.slice(1);
    return x;
  }
  function telValido(x) {
    if (x.length !== 10 && x.length !== 11) return false;
    if (DDDS.indexOf(x.slice(0, 2)) < 0) return false;
    if (x.length === 11 && x[2] !== "9") return false;
    if (/^(\d)\1+$/.test(x.slice(2))) return false;
    return true;
  }
  function mascara(x) {
    if (x.length <= 2) return x.length ? "(" + x : "";
    var meio = x.length > 10 ? 5 : 4;
    if (x.length <= 2 + meio) return "(" + x.slice(0, 2) + ") " + x.slice(2);
    return "(" + x.slice(0, 2) + ") " + x.slice(2, 2 + meio) + "-" + x.slice(2 + meio, 11);
  }
  var DOMINIOS = { "gmial.com": "gmail.com", "gmal.com": "gmail.com", "gmai.com": "gmail.com", "gmail.co": "gmail.com", "gmail.con": "gmail.com", "gamil.com": "gmail.com", "hotmal.com": "hotmail.com", "hotmail.co": "hotmail.com", "hotmail.con": "hotmail.com", "hotmial.com": "hotmail.com", "outlok.com": "outlook.com", "yahoo.com.b": "yahoo.com.br", "icloud.co": "icloud.com" };
  function emailValido(v) { return /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v); }

  function erro(campo, msg) {
    var p = d.getElementById(campo.id + "-erro");
    if (msg) campo.setAttribute("aria-invalid", "true"); else campo.removeAttribute("aria-invalid");
    if (p) { p.textContent = msg || ""; p.hidden = !msg; }
  }

  var enviando = false;
  var comecou = false;

  d.querySelectorAll("[data-form-lead]").forEach(function (form) {
    var nome = form.elements.nome, tel = form.elements.whatsapp, email = form.elements.email;
    var botao = form.querySelector(".form-lead__enviar");
    var opcional = form.querySelector("[data-email-opcional]");
    if (!cfg.emailObrigatorio && opcional) opcional.hidden = false;
    var guia = form.getAttribute("data-guia");
    if (cfg.emailObrigatorio || guia) email.required = true;

    form.addEventListener("focusin", function () {
      if (comecou) return;
      comecou = true;
      sinal("inicio_formulario", { origem: form.getAttribute("data-origem") || "" });
    });
    tel.addEventListener("input", function () {
      var x = digitos(tel.value).slice(0, 11);
      var fim = tel.selectionStart === tel.value.length;
      tel.value = mascara(x);
      if (fim) try { tel.setSelectionRange(tel.value.length, tel.value.length); } catch (e) {}
      if (tel.getAttribute("aria-invalid")) erro(tel, "");
    });
    nome.addEventListener("input", function () { if (nome.getAttribute("aria-invalid")) erro(nome, ""); });
    email.addEventListener("input", function () { if (email.getAttribute("aria-invalid")) erro(email, ""); });
    email.addEventListener("blur", function () {
      var v = email.value.trim().toLowerCase();
      var dom = v.split("@")[1];
      if (dom && DOMINIOS[dom]) {
        var sugestao = v.split("@")[0] + "@" + DOMINIOS[dom];
        var p = d.getElementById(email.id + "-erro");
        if (p) {
          p.hidden = false;
          p.innerHTML = "";
          var b = d.createElement("button");
          b.type = "button";
          b.className = "sugestao";
          b.textContent = "Você quis dizer " + sugestao + "?";
          b.addEventListener("click", function () { email.value = sugestao; p.hidden = true; email.focus(); });
          p.appendChild(b);
        }
      }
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
      if (vEmail && !emailValido(vEmail)) { erro(email, "Confira o e-mail, por exemplo maria@gmail.com."); primeiro = primeiro || email; }
      else if (!vEmail && (cfg.emailObrigatorio || guia)) { erro(email, "Coloque seu e-mail para receber as orientações da clínica."); primeiro = primeiro || email; }
      else erro(email, "");
      if (primeiro) { primeiro.focus(); return; }

      enviando = true;
      var textoBotao = botao.innerHTML;
      botao.disabled = true;
      botao.querySelector("span").textContent = guia ? "Liberando o guia…" : "Abrindo o WhatsApp…";

      var leadId = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      var interesse = form.getAttribute("data-interesse") || "";
      var o = origem();
      var dados = {
        lead_id: leadId,
        nome: vNome,
        whatsapp: "55" + vTel,
        email: vEmail,
        interesse: interesse,
        tratamento_pagina: tratamentoPagina,
        formulario: form.getAttribute("data-origem") || "",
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

      // Planilha: sem bloquear a pessoa (keepalive deixa o envio terminar mesmo saindo da página)
      if (cfg.planilhaUrl) {
        try {
          var corpo = new URLSearchParams(dados);
          if (navigator.sendBeacon) navigator.sendBeacon(cfg.planilhaUrl, corpo);
          else fetch(cfg.planilhaUrl, { method: "POST", mode: "no-cors", keepalive: true, body: corpo }).catch(function () {});
        } catch (err) {}
      } else if (w.console) {
        console.warn("Empatia Humana: planilhaUrl vazio em js/config.js, o lead não foi gravado.");
      }

      // Eventos (sem nome, telefone ou e-mail nas ferramentas de anúncio)
      sinal("lead", { lead_id: leadId, origem: dados.formulario });
      if (typeof w.fbq === "function") w.fbq("track", "Lead", {}, { eventID: leadId });

      if (guia) {
        sinal("guia_liberado", { origem: dados.formulario });
        var okg = form.querySelector(".form-lead__ok");
        if (okg) { okg.hidden = false; form.classList.add("form-lead--enviado"); }
        setTimeout(function () { enviando = false; botao.disabled = false; botao.innerHTML = textoBotao; location.href = guia; }, 900);
        return;
      }

      var primeiroNome = vNome.split(" ")[0];
      var destino;
      var destinoBotao = form.getAttribute("data-destino");
      if (destinoBotao) {
        // Veio de um botão de agendar: abre o mesmo destino do botão, com o nome na mensagem
        destino = comNome(destinoBotao, primeiroNome);
        gravarJ(localStorage, "eh_contato", { nome: primeiroNome, em: new Date().toISOString().slice(0, 10) });
      } else {
        var msg = "Olá! Meu nome é " + primeiroNome + ". Vim pelo site da Empatia Humana e quero saber valores e horários" + (interesse ? " para " + interesse : " dos tratamentos") + ".";
        if (interesse === "cursos para profissionais") msg = "Olá! Meu nome é " + primeiroNome + ". Vim pelo site da Empatia Humana e quero saber das próximas turmas dos cursos.";
        destino = linkWhats(msg);
      }
      sinal("clique_whatsapp", { origem: form.getAttribute("data-origem-clique") || "formulario" });
      if (typeof w.fbq === "function") w.fbq("track", "Contact");

      if (destinoBotao) {
        // Abre em outra aba no mesmo toque (o navegador não bloqueia); se bloquear, abre nesta aba
        var janela = null;
        try { janela = w.open(destino, "_blank"); } catch (err) {}
        if (janela) { try { janela.opener = null; } catch (err) {} }
        var okb = form.querySelector(".form-lead__ok");
        if (okb) {
          var ab = okb.querySelector("[data-wa-link]");
          if (ab) ab.href = destino;
          okb.hidden = false;
          form.classList.add("form-lead--enviado");
        }
        enviando = false;
        botao.disabled = false;
        botao.innerHTML = textoBotao;
        if (!janela) setTimeout(function () { location.href = destino; }, 450);
        return;
      }

      // Tela de "abrindo o WhatsApp" com o link, caso o aplicativo não abra sozinho (computador, navegador interno)
      var ok = form.querySelector(".form-lead__ok");
      if (ok) {
        var a = ok.querySelector("[data-wa-link]");
        if (a) a.href = destino;
        ok.hidden = false;
        form.classList.add("form-lead--enviado");
      }

      // Dá um instante para o Pixel e o GTM mandarem o evento antes de sair
      setTimeout(function () {
        enviando = false;
        botao.disabled = false;
        botao.innerHTML = textoBotao;
        location.href = destino;
      }, 450);
    });
  });

  /* Botões de agendar e links de WhatsApp: antes de abrir, a janela pede nome, WhatsApp e e-mail.
     Quem já preencheu neste aparelho vai direto, com o nome na mensagem. */
  d.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href^="https://wa.me/"], a[data-agendar]');
    if (!a || a.hasAttribute("data-wa-link")) return;
    var ehWhats = a.href.indexOf("https://wa.me/") === 0;
    var o = origem().ultimo;
    var ref = [o.utm_source, o.utm_campaign, o.utm_content].filter(Boolean).join("-");
    var destino = a.href;
    if (ehWhats && ref && destino.indexOf("text=") > -1 && destino.indexOf("ref%3A") < 0) destino += encodeURIComponent("\n\n(ref: " + ref.slice(0, 60) + ")");
    var origemClique = a.getAttribute("data-origem") || "link";
    var salvo = lerJ(localStorage, "eh_contato");
    if (formModal && !(salvo && salvo.nome)) {
      e.preventDefault();
      formModal.setAttribute("data-destino", destino);
      formModal.setAttribute("data-origem-clique", origemClique);
      formModal.classList.remove("form-lead--enviado");
      var okm = formModal.querySelector(".form-lead__ok");
      if (okm) okm.hidden = true;
      abrirForm(origemClique);
      return;
    }
    if (salvo && salvo.nome) a.href = comNome(destino, salvo.nome);
    else a.href = destino;
    a.setAttribute("data-ref", "1");
    sinal(ehWhats ? "clique_whatsapp" : "clique_agendamento", { origem: origemClique });
    if (typeof w.fbq === "function") w.fbq("track", "Contact");
  });

  /* FAQ: primeira pergunta aberta na visita */
  var abriuDuvida = false;
  d.querySelectorAll("details").forEach(function (det) {
    det.addEventListener("toggle", function () {
      if (det.open && !abriuDuvida) { abriuDuvida = true; sinal("abriu_duvida"); }
    });
  });

  /* Rolagem de 50% */
  var rolou = false;
  var alvo50 = d.createElement("div");
  alvo50.setAttribute("aria-hidden", "true");
  alvo50.style.cssText = "position:absolute;left:0;width:1px;height:1px;pointer-events:none";
  if ("IntersectionObserver" in w) {
    d.body.appendChild(alvo50);
    var posicionar = function () { alvo50.style.top = Math.round(d.documentElement.scrollHeight / 2) + "px"; };
    posicionar();
    w.addEventListener("load", posicionar);
    new IntersectionObserver(function (en) {
      if (en[0].isIntersecting && !rolou) { rolou = true; sinal("rolagem_50"); }
    }).observe(alvo50);
  }

  /* Setas do carrossel de avaliações */
  d.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-carrossel]");
    if (!b) return;
    var alvo = d.getElementById(b.getAttribute("aria-controls"));
    if (!alvo) return;
    var passo = Math.max(280, alvo.clientWidth * 0.7) * (b.getAttribute("data-carrossel") === "anterior" ? -1 : 1);
    alvo.scrollBy({ left: passo, behavior: reduzir ? "auto" : "smooth" });
  });
  d.querySelectorAll(".carrossel").forEach(function (car) {
    if (!car.id) return;
    var ant = d.querySelector('[data-carrossel="anterior"][aria-controls="' + car.id + '"]');
    var prox = d.querySelector('[data-carrossel="proximo"][aria-controls="' + car.id + '"]');
    if (!ant || !prox) return;
    var conferir = function () {
      ant.disabled = car.scrollLeft < 8;
      prox.disabled = car.scrollLeft + car.clientWidth > car.scrollWidth - 8;
    };
    car.addEventListener("scroll", conferir, { passive: true });
    conferir();
  });

  /* Filtros do blog */
  var filtros = d.querySelectorAll(".filtro");
  if (filtros.length) {
    filtros.forEach(function (b) {
      b.addEventListener("click", function () {
        var cat = b.getAttribute("data-filtro");
        filtros.forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
        d.querySelectorAll(".cards-post--blog .card-post").forEach(function (c) {
          c.hidden = !!cat && c.getAttribute("data-categoria") !== cat;
        });
      });
    });
  }

  /* Barra fixa do WhatsApp: aparece depois do hero e some na faixa final, no rodapé e com menu/janela abertos */
  var barra = d.querySelector("[data-barra-fixa]");
  if (barra && "IntersectionObserver" in w) {
    var hero = d.querySelector("[data-hero], .hero, .cabeca-pagina, .post__cabeca");
    var passouHero = !hero, escondem = 0;
    var atualizar = function () {
      var mostrar = passouHero && escondem === 0 && !d.body.classList.contains("menu-aberto") && !d.body.classList.contains("modal-aberto");
      barra.classList.toggle("barra-fixa--visivel", mostrar);
      if (mostrar) barra.removeAttribute("inert"); else barra.setAttribute("inert", "");
    };
    if (hero) {
      new IntersectionObserver(function (en) {
        var e = en[0];
        passouHero = !e.isIntersecting && e.boundingClientRect.top < 0;
        atualizar();
      }).observe(hero);
    }
    var vistos = new Set();
    var obsEsconde = new IntersectionObserver(function (en) {
      en.forEach(function (e) { if (e.isIntersecting) vistos.add(e.target); else vistos.delete(e.target); });
      escondem = vistos.size;
      atualizar();
    });
    d.querySelectorAll(".faixa-cta, .rodape, [data-esconde-barra], .cta-post, .comecar").forEach(function (el) { obsEsconde.observe(el); });
    new MutationObserver(atualizar).observe(d.body, { attributes: true, attributeFilter: ["class"] });
    atualizar();
  } else if (barra) {
    barra.classList.add("barra-fixa--visivel");
  }

  /* Depoimentos recolhidos em 4 linhas, com "Ler depoimento completo" só quando o texto passa disso */
  d.querySelectorAll(".dep-v2 .avaliacao").forEach(function (card, k) {
    var txt = card.querySelector(".avaliacao__texto");
    if (!txt || txt.scrollHeight <= txt.clientHeight + 2) return;
    txt.id = txt.id || "dep-texto-" + k;
    var b = d.createElement("button");
    b.type = "button";
    b.className = "ler-mais";
    b.setAttribute("aria-expanded", "false");
    b.setAttribute("aria-controls", txt.id);
    b.textContent = "Ler depoimento completo";
    b.addEventListener("click", function () {
      var aberto = card.classList.toggle("avaliacao--aberta");
      b.setAttribute("aria-expanded", String(aberto));
      b.textContent = aberto ? "Recolher" : "Ler depoimento completo";
    });
    card.appendChild(b);
  });

  /* Mapa só ao tocar (nenhum iframe do Google no carregamento) */
  d.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-ver-mapa]");
    if (!b) return;
    var caixa = b.closest("[data-mapa]");
    if (!caixa) return;
    var f = d.createElement("iframe");
    f.src = caixa.getAttribute("data-mapa");
    f.title = "Mapa com a localização da Clínica Empatia Humana em Canaã dos Carajás";
    f.loading = "lazy";
    f.referrerPolicy = "no-referrer-when-downgrade";
    caixa.innerHTML = "";
    caixa.appendChild(f);
  });

  /* Chips de filtro em Procedimentos: sem JS são âncoras para os grupos */
  var chips = d.querySelectorAll("[data-chip]");
  if (chips.length) {
    var contagem = d.querySelector(".chips__contagem");
    var grupos = d.querySelectorAll(".grupo-trat");
    var contar = function () {
      var n = 0;
      grupos.forEach(function (g) { if (!g.hidden) n += g.querySelectorAll(".card-serv").length; });
      if (contagem) contagem.textContent = n + (n === 1 ? " procedimento" : " procedimentos");
    };
    chips.forEach(function (c) {
      c.addEventListener("click", function (e) {
        e.preventDefault();
        var alvo = c.getAttribute("data-chip");
        chips.forEach(function (x) { x.setAttribute("aria-pressed", String(x === c)); });
        grupos.forEach(function (g) { g.hidden = !!alvo && g.getAttribute("aria-labelledby") !== "g-" + alvo; });
        contar();
        sinal("filtro_procedimentos", { filtro: alvo || "todos" });
      });
    });
    contar();
  }

  /* Números que contam até o valor quando aparecem (sem animação para quem pede menos movimento) */
  if ("IntersectionObserver" in w && !reduzir) {
    var obsNum = new IntersectionObserver(function (en) {
      en.forEach(function (e) {
        if (!e.isIntersecting) return;
        obsNum.unobserve(e.target);
        var el = e.target, alvoTxt = el.getAttribute("data-contar"), dec = alvoTxt.indexOf(",") > -1;
        var alvo = parseFloat(alvoTxt.replace(",", ".")), pre = el.getAttribute("data-prefixo") || "", suf = el.getAttribute("data-sufixo") || "";
        var ini = null, dur = 1200;
        var passo = function (ts) {
          if (ini === null) ini = ts;
          var k = Math.min(1, (ts - ini) / dur), v = alvo * (1 - Math.pow(1 - k, 3));
          el.textContent = pre + (dec ? v.toFixed(1).replace(".", ",") : Math.round(v)) + suf;
          if (k < 1) requestAnimationFrame(passo);
        };
        requestAnimationFrame(passo);
      });
    }, { threshold: 0.6 });
    d.querySelectorAll("[data-contar]").forEach(function (el) { obsNum.observe(el); });
  }

  /* Hero da home conforme a campanha do anúncio (utm_campaign, utm_content ou utm_term) */
  (function () {
    var hero = d.querySelector("[data-variantes]");
    if (!hero) return;
    var variantes;
    try { variantes = JSON.parse(hero.getAttribute("data-variantes") || "{}"); } catch (e) { return; }
    var o = origem().ultimo, q = new URLSearchParams(location.search);
    var texto = [q.get("utm_campaign"), q.get("utm_content"), q.get("utm_term"), o.utm_campaign, o.utm_content, o.utm_term].filter(Boolean).join(" ")
      .toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
    if (!texto) return;
    for (var chave in variantes) {
      if (!Object.prototype.hasOwnProperty.call(variantes, chave)) continue;
      if (!new RegExp(chave).test(texto)) continue;
      var v = variantes[chave], h1 = hero.querySelector("h1"), sub = hero.querySelector(".hero__sub"), cta = hero.querySelector(".hero__acoes a[data-agendar]");
      if (h1 && v.h1) h1.innerHTML = v.h1;
      if (sub && v.sub) sub.textContent = v.sub;
      if (cta && v.msg && cta.href.indexOf("https://wa.me/") === 0) cta.href = "https://wa.me/" + NUMERO + "?text=" + encodeURIComponent(v.msg);
      sinal("hero_variante", { variante: chave.split("|")[0] });
      break;
    }
  })();

  /* Minimapa: carrega o mapa sozinho quando o bloco chega perto da tela */
  if ("IntersectionObserver" in w) {
    var obsMapa = new IntersectionObserver(function (en) {
      en.forEach(function (e) {
        if (!e.isIntersecting) return;
        obsMapa.unobserve(e.target);
        var b = e.target.querySelector("[data-ver-mapa]");
        if (b) b.click();
      });
    }, { rootMargin: "300px 0px" });
    d.querySelectorAll("[data-mapa]").forEach(function (m) { obsMapa.observe(m); });
  }

  /* Quiz "Descubra o tratamento ideal" */
  (function () {
    var quiz = d.querySelector("[data-quiz]");
    if (!quiz) return;
    var intro = quiz.querySelector("[data-quiz-intro]"), form = quiz.querySelector("[data-quiz-form]");
    var passos = Array.prototype.slice.call(quiz.querySelectorAll(".quiz__passo")), barra = quiz.querySelector("[data-quiz-barra]");
    var resultados = quiz.querySelectorAll("[data-resultado]");
    var resp = {}, atual = 0;
    var entra = function (el, classe) { el.classList.remove(classe); void el.offsetWidth; el.classList.add(classe); };
    var mostra = function (k) {
      atual = k;
      passos.forEach(function (p, i) { p.hidden = i !== k; });
      entra(passos[k], "quiz__passo--entra");
      if (barra) barra.style.width = Math.round(k / passos.length * 100) + "%";
      var b = passos[k].querySelector(".quiz__opcao");
      if (b && b.focus) b.focus({ preventScroll: true });
    };
    var topo = function () { quiz.scrollIntoView({ behavior: reduzir ? "auto" : "smooth", block: "start" }); };
    quiz.addEventListener("click", function (e) {
      var alvo = e.target.closest ? e.target : null;
      if (!alvo) return;
      if (alvo.closest("[data-quiz-comecar]")) {
        intro.hidden = true; form.hidden = false; mostra(0); topo();
        sinal("quiz_inicio");
        return;
      }
      var op = alvo.closest(".quiz__opcao");
      if (op) {
        var passo = op.closest(".quiz__passo");
        passo.querySelectorAll(".quiz__opcao").forEach(function (x) { x.setAttribute("aria-pressed", String(x === op)); });
        resp[passo.getAttribute("data-id")] = { valor: op.getAttribute("data-valor"), texto: op.textContent.trim() };
        sinal("quiz_pergunta", { passo: atual + 1 });
        if (atual < passos.length - 1) { setTimeout(function () { mostra(atual + 1); }, 180); return; }
        setTimeout(function () {
          form.hidden = true;
          if (barra) barra.style.width = "100%";
          var r = quiz.querySelector('[data-resultado="' + resp.queixa.valor + '"]');
          if (!r) return;
          r.hidden = false; entra(r, "quiz__resultado--entra");
          var msg = "Olá! Fiz o teste no site. O que mais me incomoda: " + resp.queixa.texto.toLowerCase() +
            (resp.tempo ? ", há " + resp.tempo.valor : "") + (resp.antes ? "; " + resp.antes.valor : "") +
            (resp.quando ? "; quero começar: " + resp.quando.valor : "") + ". O resultado foi " + r.getAttribute("data-nome") + ". Quero agendar minha avaliação gratuita.";
          var cta = r.querySelector("a[data-agendar]");
          if (cta && cta.href.indexOf("https://wa.me/") === 0) cta.href = "https://wa.me/" + NUMERO + "?text=" + encodeURIComponent(msg);
          var h = r.querySelector("h2");
          if (h) h.focus({ preventScroll: true });
          topo();
          sinal("quiz_resultado");
          try { localStorage.setItem("eh_quiz_feito", "1"); } catch (err) {}
        }, 180);
        return;
      }
      if (alvo.closest("[data-quiz-voltar]") && atual > 0) { mostra(atual - 1); return; }
      if (alvo.closest("[data-quiz-refazer]")) {
        resp = {};
        resultados.forEach(function (r) { r.hidden = true; });
        quiz.querySelectorAll(".quiz__opcao").forEach(function (x) { x.removeAttribute("aria-pressed"); });
        form.hidden = false; mostra(0); topo();
      }
    });
  })();

  /* Pop-up de saída: convite para o quiz.
     Computador: mouse saindo pelo topo da janela. Celular: subida rápida depois de rolar bastante.
     Só depois de alguns segundos, no máximo 1 vez a cada 7 dias, e nunca para quem já fez o quiz ou já deixou o contato.
     Para testar: ?teste-saida no endereço. */
  (function () {
    var dlg = d.getElementById("saida");
    if (!dlg || typeof dlg.showModal !== "function") return;
    var teste = /[?&]teste-saida/.test(location.search);
    var CHAVE = "eh_saida", SETE_DIAS = 7 * 864e5;
    var ultima = 0;
    try { ultima = +(localStorage.getItem(CHAVE) || 0); } catch (e) {}
    if (!teste) {
      if (Date.now() - ultima < SETE_DIAS) return;
      if (lerJ(localStorage, "eh_contato")) return;
      try { if (localStorage.getItem("eh_quiz_feito")) return; } catch (e) {}
    }
    var celular = w.matchMedia && w.matchMedia("(hover: none), (pointer: coarse)").matches;
    var MINIMO = teste ? 1500 : (celular ? 15000 : 8000), inicio = Date.now(), mostrado = false;
    var pode = function () {
      return !mostrado && Date.now() - inicio >= MINIMO && !d.body.classList.contains("menu-aberto") &&
        !d.body.classList.contains("modal-aberto") && !d.body.classList.contains("cookies-abertos") && !(modal && modal.open);
    };
    var mostra = function (gatilho) {
      if (!pode()) return;
      mostrado = true;
      if (!teste) { try { localStorage.setItem(CHAVE, String(Date.now())); } catch (e) {} }
      dlg.showModal();
      d.body.classList.add("modal-aberto");
      sinal("saida_exibida", { gatilho: gatilho });
    };
    var fecha = function () { if (dlg.open) dlg.close(); };
    dlg.addEventListener("close", function () { d.body.classList.remove("modal-aberto"); });
    dlg.addEventListener("click", function (e) {
      if (e.target === dlg || (e.target.closest && e.target.closest("[data-saida-fechar]"))) { sinal("saida_fechada"); fecha(); }
      if (e.target.closest && e.target.closest("[data-saida-ir]")) sinal("saida_clique");
    });
    if (!celular) {
      d.addEventListener("mouseout", function (e) {
        if (!e.relatedTarget && e.clientY <= 0) mostra("mouse");
      });
    } else {
      var maxY = 0, ultY = w.scrollY, ultT = Date.now();
      w.addEventListener("scroll", function () {
        var y = w.scrollY, agora = Date.now(), dt = agora - ultT || 1, subida = (ultY - y) / dt;
        if (y > maxY) maxY = y;
        if (maxY > w.innerHeight * 1.5 && subida > 1.2 && y < maxY - w.innerHeight * 0.6) mostra("rolagem");
        ultY = y; ultT = agora;
      }, { passive: true });
    }
    if (teste) setTimeout(function () { mostra("teste"); }, MINIMO + 50);
  })();

  /* Revelar ao rolar: só o que está abaixo da primeira tela; sem JS ou com "reduzir movimento", nada some */
  if ("IntersectionObserver" in w && !reduzir) {
    var SELETOR = ".numeros-v2 li, .quiz-chamada__grade > *, .local-v2__duo, .secao .cabeca, .obj-v2 > li, .trat-v2-grade > li, .passos-v2 > li, .consulta-v2, .dra-v2__foto, .dra-v2__texto, .prova-v2__cabeca, .dep-v2 > li, .local-v2__mapa, .local-v2__texto, .perguntas details, .cards-post > li, .faixa-cta__grade > div, .cards-serv > li, .objetivos > li, .passos > li, .avaliacoes--grade > li";
    var limite = w.innerHeight * 0.9;
    var obsRevela = new IntersectionObserver(function (en) {
      en.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add("visivel");
        obsRevela.unobserve(e.target);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    d.querySelectorAll(SELETOR).forEach(function (el) {
      if (el.closest("[data-hero], .hero")) return;
      if (el.getBoundingClientRect().top <= limite) return;
      var irmaos = el.parentElement ? Array.prototype.indexOf.call(el.parentElement.children, el) : 0;
      el.style.setProperty("--i", String(Math.min(Math.max(irmaos, 0), 3)));
      el.classList.add("revelar");
      obsRevela.observe(el);
    });
  }
})();
