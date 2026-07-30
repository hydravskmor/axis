/* ============================================================
   aXis — interações da página institucional
   Vitrine + filtro por categoria + lista de orçamento.
   ============================================================ */
(function () {
  "use strict";

  /* -------- CONFIG: troque pelos dados reais da empresa -------- */
  var CONFIG = {
    whatsapp: "5541999999999",           // DDI+DDD+número, só dígitos
    email: "comercial@axisferragens.com.br",
    phone: "(41) 99999-9999",
    city: "Curitiba — PR",
  };

  if (!/^\d{12,13}$/.test(CONFIG.whatsapp)) {
    console.warn("[aXis] Configure CONFIG.whatsapp em script.js com DDI+DDD+número, só dígitos.");
  }

  var CATALOG = window.AXIS_CATALOG || [];
  var byCode = {};
  CATALOG.forEach(function (cat) {
    cat.products.forEach(function (p) { byCode[p.code] = p; });
  });

  var basket = [];   // códigos escolhidos para o orçamento
  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  /* ============================================================
     VITRINE
     ============================================================ */
  function cardHTML(p, catName) {
    var dim = p.specs && p.specs[0] ? p.specs[0].value : "";
    return '<article class="card reveal" data-cat="' + esc(p.cat) + '">' +
      '<div class="card__media">' +
        '<svg viewBox="0 0 200 140" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><use href="#gl-' + esc(p.art) + '"/></svg>' +
        '<span class="tag tag--dark card__tag">' + esc(p.tag) + '</span>' +
        '<span class="code card__code">' + esc(p.code) + '</span>' +
      '</div>' +
      '<div class="card__body">' +
        '<p class="card__cat">' + esc(catName) + '</p>' +
        '<h3 class="card__name">' + esc(p.name) + '</h3>' +
        '<p class="card__summary">' + esc(p.summary) + '</p>' +
        '<dl class="card__specs">' + p.specs.map(function (s) {
          return '<div><dt>' + esc(s.label) + '</dt><dd>' + esc(s.value) + '</dd></div>';
        }).join("") + '</dl>' +
        '<p class="card__app"><b>Aplicação:</b> ' + esc(p.application) + '</p>' +
        '<div class="card__foot">' +
          '<button type="button" class="btn btn--primary btn--sm" data-add="' + esc(p.code) + '">Adicionar ao orçamento</button>' +
        '</div>' +
      '</div>' +
    '</article>';
  }

  var grid = $("#products");
  var countEl = $("#productCount");

  function render(filter) {
    if (!grid) return;
    var html = "", n = 0;
    CATALOG.forEach(function (cat) {
      if (filter !== "todos" && filter !== cat.slug) return;
      cat.products.forEach(function (p) {
        p.cat = cat.slug;
        html += cardHTML(p, cat.name);
        n++;
      });
    });
    grid.innerHTML = html || '<p class="products__empty">Nenhum item nesta categoria.</p>';
    if (countEl) {
      countEl.textContent = n + (n === 1 ? " item" : " itens") +
        (filter === "todos" ? " no catálogo" : " nesta categoria");
    }
    observeReveals(grid);
    syncAddButtons();
  }

  $$("[data-filter]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      $$("[data-filter]").forEach(function (b) {
        b.classList.toggle("is-active", b === btn);
        b.setAttribute("aria-pressed", b === btn ? "true" : "false");
      });
      render(btn.getAttribute("data-filter"));
    });
  });

  /* atalho dos cards de categoria: filtra a vitrine e rola até ela */
  $$("[data-goto]").forEach(function (link) {
    link.addEventListener("click", function () {
      var slug = link.getAttribute("data-goto");
      var chip = $('[data-filter="' + slug + '"]');
      if (chip) chip.click();
    });
  });

  /* ============================================================
     LISTA DE ORÇAMENTO
     ============================================================ */
  var basketBox = $("#basketItems");
  var basketEmpty = $("#basketEmpty");

  function syncAddButtons() {
    $$("[data-add]").forEach(function (btn) {
      var inList = basket.indexOf(btn.getAttribute("data-add")) > -1;
      btn.textContent = inList ? "✓ No orçamento" : "Adicionar ao orçamento";
      btn.classList.toggle("btn--primary", !inList);
      btn.classList.toggle("btn--dark", inList);
    });
  }

  function renderBasket() {
    if (!basketBox) return;
    basketBox.innerHTML = basket.map(function (code) {
      var p = byCode[code];
      return '<span class="basket__item">' + esc(p ? p.name : code) +
        ' <span class="code">' + esc(code) + '</span>' +
        '<button type="button" data-remove="' + esc(code) + '" aria-label="Remover ' + esc(p ? p.name : code) + ' do orçamento">×</button></span>';
    }).join("");
    if (basketEmpty) basketEmpty.hidden = basket.length > 0;
    syncAddButtons();
  }

  document.addEventListener("click", function (ev) {
    var add = ev.target.closest("[data-add]");
    if (add) {
      var code = add.getAttribute("data-add");
      var i = basket.indexOf(code);
      if (i > -1) basket.splice(i, 1); else basket.push(code);
      renderBasket();
      return;
    }
    var rm = ev.target.closest("[data-remove]");
    if (rm) {
      var j = basket.indexOf(rm.getAttribute("data-remove"));
      if (j > -1) basket.splice(j, 1);
      renderBasket();
    }
  });

  /* ============================================================
     FORMULÁRIO → WhatsApp / e-mail
     ============================================================ */
  function buildMessage() {
    var form = $("#quoteForm");
    if (!form) return "";
    var get = function (name) {
      var el = form.elements[name];
      return el && el.value ? el.value.trim() : "";
    };
    var lines = ["Solicitação de orçamento — aXis", ""];
    lines.push("Nome: " + get("nome"));
    if (get("empresa")) lines.push("Empresa: " + get("empresa"));
    lines.push("Telefone: " + get("telefone"));
    if (get("email")) lines.push("E-mail: " + get("email"));
    if (get("cidade")) lines.push("Cidade/UF: " + get("cidade"));
    lines.push("Perfil: " + get("perfil"));
    if (basket.length) {
      lines.push("", "Itens de interesse:");
      basket.forEach(function (code) {
        var p = byCode[code];
        lines.push("• " + (p ? p.name : code) + " (" + code + ")");
      });
    }
    if (get("mensagem")) lines.push("", "Observações:", get("mensagem"));
    return lines.join("\n");
  }

  var form = $("#quoteForm");
  if (form) {
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      window.open("https://wa.me/" + CONFIG.whatsapp + "?text=" + encodeURIComponent(buildMessage()), "_blank", "noopener");
    });
    var mailBtn = $("#quoteMail");
    if (mailBtn) {
      mailBtn.addEventListener("click", function () {
        if (!form.reportValidity()) return;
        window.location.href = "mailto:" + CONFIG.email +
          "?subject=" + encodeURIComponent("Solicitação de orçamento — aXis") +
          "&body=" + encodeURIComponent(buildMessage());
      });
    }
  }

  /* links de contato montados a partir do CONFIG */
  $$("[data-wa]").forEach(function (el) {
    var msg = el.getAttribute("data-wa") || "Olá! Gostaria de falar com o time comercial da aXis.";
    el.href = "https://wa.me/" + CONFIG.whatsapp + "?text=" + encodeURIComponent(msg);
  });
  $$("[data-mailto]").forEach(function (el) {
    el.href = "mailto:" + CONFIG.email;
    (el.querySelector("[data-mailtext]") || el).textContent = CONFIG.email;
  });
  $$("[data-phone]").forEach(function (el) { el.textContent = CONFIG.phone; });
  $$("[data-city]").forEach(function (el) { el.textContent = CONFIG.city; });

  /* ============================================================
     NAV MOBILE
     ============================================================ */
  var burger = $("#burger");
  var navMobile = $("#navMobile");
  if (burger && navMobile) {
    burger.addEventListener("click", function () {
      var open = navMobile.classList.toggle("open");
      burger.setAttribute("aria-expanded", open ? "true" : "false");
      burger.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
    });
    navMobile.addEventListener("click", function (ev) {
      if (ev.target.tagName === "A") {
        navMobile.classList.remove("open");
        burger.setAttribute("aria-expanded", "false");
      }
    });
  }

  /* ============================================================
     SCROLLSPY + REVEAL
     ============================================================ */
  var navLinks = $$('.nav__links a[href^="#"], .nav__mobile a[href^="#"]');
  var sections = navLinks
    .map(function (a) { return document.getElementById(a.getAttribute("href").slice(1)); })
    .filter(Boolean);

  if (sections.length && "IntersectionObserver" in window) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        navLinks.forEach(function (a) {
          a.classList.toggle("active", a.getAttribute("href") === "#" + e.target.id);
        });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    sections.forEach(function (s) { spy.observe(s); });
  }

  var revealObserver = "IntersectionObserver" in window
    ? new IntersectionObserver(function (entries, obs) {
        entries.forEach(function (e) {
          if (!e.isIntersecting) return;
          e.target.classList.add("in");
          obs.unobserve(e.target);
        });
      }, { rootMargin: "0px 0px -8% 0px" })
    : null;

  function observeReveals(ctx) {
    var items = $$(".reveal:not(.in)", ctx || document);
    if (!revealObserver) { items.forEach(function (el) { el.classList.add("in"); }); return; }
    items.forEach(function (el) { revealObserver.observe(el); });
  }

  /* ============================================================
     BOOT
     ============================================================ */
  var year = $("#year");
  if (year) year.textContent = new Date().getFullYear();

  render("todos");
  renderBasket();
  observeReveals(document);
})();
