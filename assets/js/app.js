/* =========================================================================
   Trailhead India — page logic
   Plain browser JS. No build step, no dependencies.
   Reads SITE + TREKS from data.js.
   ========================================================================= */

(function () {
  "use strict";

  /* ---------------- helpers ---------------- */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const esc = (s) =>
    String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    }[c]));

  const money = (n) => SITE.currency + Number(n).toLocaleString("en-IN");

  const parseDate = (iso) => {
    const [y, m, d] = iso.split("-").map(Number);
    return new Date(Date.UTC(y, m - 1, d));
  };

  const fmtDate = (iso) =>
    parseDate(iso).toLocaleDateString("en-IN", {
      day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
    });

  const fmtShort = (iso) =>
    parseDate(iso).toLocaleDateString("en-IN", {
      day: "numeric", month: "short", timeZone: "UTC",
    });

  const monthName = (iso) =>
    parseDate(iso).toLocaleDateString("en-IN", { month: "long", timeZone: "UTC" });

  const getParam = (k) => new URLSearchParams(location.search).get(k);

  const trekById = (id) => TREKS.find((t) => t.id === id) || null;

  const today = () => {
    const n = new Date();
    return Date.UTC(n.getFullYear(), n.getMonth(), n.getDate());
  };

  const upcoming = (t) => t.batches.filter((b) => parseDate(b).getTime() >= today());

  const safeStore = {
    get(key, fallback) {
      try {
        const v = localStorage.getItem(key);
        return v ? JSON.parse(v) : fallback;
      } catch (e) { return fallback; }
    },
    set(key, val) {
      try { localStorage.setItem(key, JSON.stringify(val)); return true; }
      catch (e) { return false; }
    },
  };

  function toast(msg) {
    let el = $(".toast");
    if (!el) {
      el = document.createElement("div");
      el.className = "toast";
      el.setAttribute("role", "status");
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add("is-on");
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove("is-on"), 2600);
  }

  /* ---------------- icons ---------------- */
  const ico = {
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    peak: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="m3 19 6-11 4 6 3-4 5 9z"/></svg>',
    gauge: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M4 17a8 8 0 1 1 16 0"/><path d="m12 17 4-5"/></svg>',
    pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s7-5.6 7-11a7 7 0 1 0-14 0c0 5.4 7 11 7 11Z"/><circle cx="12" cy="10" r="2.4"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m4 12.5 5 5L20 6"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h13m0 0-5-5m5 5-5 5"/></svg>',
    info: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01" stroke-linecap="round"/></svg>',
  };

  const logoMark =
    '<svg class="brand__mark" viewBox="0 0 32 32" fill="none" aria-hidden="true">' +
    '<path d="M2 24.5 11 8l5.4 9.6L20 12l10 12.5z" fill="currentColor" opacity=".9"/>' +
    '<path d="m19.6 26 4.7-8.6 5.7 8.6z" fill="currentColor" opacity=".45"/>' +
    '<circle cx="24.5" cy="6.5" r="2.4" fill="currentColor" opacity=".55"/></svg>';

  /* ---------------- shared chrome ---------------- */
  const NAV = [
    ["index.html", "Home"],
    ["treks.html", "Treks"],
    ["about.html", "About"],
    ["b2b.html", "Corporate & groups"],
    ["bookings.html", "My bookings"],
  ];

  function mountChrome() {
    const header = $("[data-header]");
    if (header) {
      const here = location.pathname.split("/").pop() || "index.html";
      header.innerHTML =
        '<div class="wrap site-header__inner">' +
          '<a class="brand" href="index.html" aria-label="' + esc(SITE.brand + " " + SITE.brandSuffix) + ' home">' +
            logoMark +
            "<span>" + esc(SITE.brand) + "</span>" +
            '<span class="brand__suffix">' + esc(SITE.brandSuffix) + "</span>" +
          "</a>" +
          '<nav class="nav" id="site-nav" aria-label="Main">' +
            NAV.map(([href, label]) =>
              '<a href="' + href + '"' + (href === here ? ' aria-current="page"' : "") + ">" + esc(label) + "</a>"
            ).join("") +
          "</nav>" +
          '<div class="header-actions">' +
            '<a class="btn btn--ghost btn--sm" href="login.html" id="nav-account">Sign in</a>' +
            '<a class="btn btn--sm" href="treks.html">Book a trek</a>' +
            '<button class="nav-toggle" type="button" aria-expanded="false" aria-controls="site-nav" aria-label="Menu"><span></span></button>' +
          "</div>" +
        "</div>";

      const toggle = $(".nav-toggle", header);
      const nav = $("#site-nav", header);
      toggle.addEventListener("click", () => {
        const open = toggle.getAttribute("aria-expanded") === "true";
        toggle.setAttribute("aria-expanded", String(!open));
        nav.dataset.open = String(!open);
      });
      nav.addEventListener("click", (e) => {
        if (e.target.closest("a")) {
          nav.dataset.open = "false";
          toggle.setAttribute("aria-expanded", "false");
        }
      });

      // Reflect account state in the header, and expose the admin panel only
      // to accounts the database says are admins.
      if (window.THAuth && THAuth.onChange) {
        THAuth.onChange((s) => {
          const acct = $("#nav-account");
          if (acct) {
            acct.href = s.signedIn || !s.configured ? "bookings.html" : "login.html";
            acct.textContent = s.signedIn
              ? (s.name ? s.name.split(" ")[0] : "My account")
              : (s.configured ? "Sign in" : "My bookings");
          }
          let adminLink = $("#nav-admin");
          if (s.isAdmin && !adminLink && nav) {
            adminLink = document.createElement("a");
            adminLink.id = "nav-admin";
            adminLink.href = "admin.html";
            adminLink.textContent = "Admin";
            nav.appendChild(adminLink);
          } else if (!s.isAdmin && adminLink) {
            adminLink.remove();
          }
        });
      }
    }

    const footer = $("[data-footer]");
    if (footer) {
      const year = new Date().getFullYear();
      footer.innerHTML =
        '<div class="wrap">' +
          '<div class="footer-grid">' +
            "<div>" +
              '<a class="brand" href="index.html">' + logoMark +
                "<span>" + esc(SITE.brand) + "</span>" +
                '<span class="brand__suffix">' + esc(SITE.brandSuffix) + "</span></a>" +
              "<p>" + esc(SITE.tagline) + " Small groups, certified leads, and itineraries that put the mountain before the summit.</p>" +
            "</div>" +
            '<div class="footer-col"><h4>Trek</h4><ul>' +
              '<li><a href="treks.html">All departures</a></li>' +
              '<li><a href="bookings.html">My bookings</a></li>' +
              '<li><a href="about.html#safety">Safety &amp; insurance</a></li>' +
              '<li><a href="index.html#faq">FAQ</a></li>' +
            "</ul></div>" +
            '<div class="footer-col"><h4>Business</h4><ul>' +
              '<li><a href="b2b.html">Corporate offsites</a></li>' +
              '<li><a href="b2b.html">College &amp; school groups</a></li>' +
              '<li><a href="b2b.html">Travel-agent partnerships</a></li>' +
              '<li><a href="b2b.html">Private departures</a></li>' +
            "</ul></div>" +
            '<div class="footer-col"><h4>Contact</h4><ul>' +
              '<li><a href="https://wa.me/' + esc(SITE.phone) + '" target="_blank" rel="noopener">WhatsApp</a></li>' +
              '<li><a href="tel:+' + esc(SITE.phone) + '">' + esc(SITE.phoneDisplay) + "</a></li>" +
              '<li><a href="mailto:' + esc(SITE.email) + '">' + esc(SITE.email) + "</a></li>" +
              "<li>" + esc(SITE.base) + "</li>" +
            "</ul></div>" +
          "</div>" +
          '<div class="footer-bottom">' +
            "<span>© " + year + " " + esc(SITE.brand + " " + SITE.brandSuffix) + ". All rights reserved.</span>" +
            "<span>" + esc(SITE.gst || "") + "</span>" +
            "<span>Prices in INR per person. Himachal &amp; Uttarakhand registered operator.</span>" +
          "</div>" +
        "</div>";
    }
  }

  /* ---------------- reveal on scroll ---------------- */
  function initReveal() {
    const els = $$(".reveal");
    if (!els.length) return;
    if (!("IntersectionObserver" in window)) {
      els.forEach((el) => el.classList.add("is-in"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add("is-in");
            io.unobserve(en.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.05 }
    );
    els.forEach((el, i) => {
      el.style.transitionDelay = Math.min(i % 3, 2) * 70 + "ms";
      io.observe(el);
    });
  }

  /* ---------------- trek card ---------------- */
  function seatsBadge(t) {
    const left = t.seatsLeft;
    const cls = left <= 4 ? "trek-card__badge trek-card__badge--warn" : "trek-card__badge";
    const label = left === 0 ? "Sold out" : left <= 4 ? left + " seats left" : "Filling fast";
    return '<span class="' + cls + '">' + esc(label) + "</span>";
  }

  function trekCard(t) {
    const next = upcoming(t)[0];
    return (
      '<article class="trek-card reveal">' +
        '<a class="trek-card__media" href="trek.html?id=' + esc(t.id) + '" aria-label="' + esc(t.name) + '">' +
          '<img src="' + esc(t.image) + '" alt="' + esc(t.name + " — " + t.state) + '" loading="lazy" width="1248" height="832">' +
          seatsBadge(t) +
        "</a>" +
        '<div class="trek-card__body">' +
          '<span class="trek-card__region">' + esc(t.region + " · " + t.state) + "</span>" +
          '<h3><a href="trek.html?id=' + esc(t.id) + '">' + esc(t.name) + "</a></h3>" +
          '<p class="trek-card__tagline">' + esc(t.tagline) + "</p>" +
          '<div class="meta">' +
            "<span>" + ico.clock + esc(t.days + " days") + "</span>" +
            "<span>" + ico.gauge + esc(t.difficulty) + "</span>" +
            "<span>" + ico.peak + esc(t.maxAltitude.toLocaleString("en-IN") + " m") + "</span>" +
          "</div>" +
          '<div class="trek-card__foot">' +
            '<div class="price">' + money(t.price) + "<small>per person</small></div>" +
            (next
              ? '<a class="btn btn--ghost btn--sm" href="trek.html?id=' + esc(t.id) + '">Next ' + esc(fmtShort(next)) + "</a>"
              : '<span class="seats-pill">Dates on request</span>') +
          "</div>" +
        "</div>" +
      "</article>"
    );
  }

  /* ---------------- home page ---------------- */
  function initHome() {
    const featured = $("#featured-treks");
    if (featured) {
      const list = TREKS.slice()
        .sort((a, b) => {
          const an = upcoming(a)[0] || "9999";
          const bn = upcoming(b)[0] || "9999";
          return an < bn ? -1 : an > bn ? 1 : 0;
        })
        .slice(0, 3);
      featured.innerHTML = list.map(trekCard).join("");
    }

    const quotes = $("#testimonials");
    if (quotes) {
      quotes.innerHTML = TESTIMONIALS.map(
        (q) =>
          '<figure class="quote reveal"><p>“' + esc(q.quote) + '”</p>' +
          "<footer><b>" + esc(q.name) + "</b>" + esc(q.detail) + "</footer></figure>"
      ).join("");
    }

    const faq = $("#faq-list");
    if (faq) {
      faq.innerHTML = FAQS.map(
        (f, i) =>
          '<div class="faq__item">' +
            '<button class="faq__btn" type="button" aria-expanded="' + (i === 0 ? "true" : "false") +
              '" aria-controls="faq-p' + i + '"><span>' + esc(f.q) + '</span><span class="faq__icon"></span></button>' +
            '<div class="faq__panel" id="faq-p' + i + '"><div><p>' + esc(f.a) + "</p></div></div>" +
          "</div>"
      ).join("");
      initAccordions(faq, ".faq__btn");
    }

    const statTreks = $("#stat-treks");
    if (statTreks) statTreks.textContent = String(TREKS.length);
    const statSeats = $("#stat-seats");
    if (statSeats) {
      statSeats.textContent = String(TREKS.reduce((n, t) => n + t.seatsTotal, 0));
    }
    const statAlts = $("#stat-alt");
    if (statAlts) {
      statAlts.textContent = Math.max(...TREKS.map((t) => t.maxAltitude)).toLocaleString("en-IN") + " m";
    }
    const statBatches = $("#stat-batches");
    if (statBatches) {
      statBatches.textContent = String(TREKS.reduce((n, t) => n + t.batches.length, 0));
    }
  }

  /* ---------------- accordions ---------------- */
  function initAccordions(root, btnSel) {
    $$(btnSel, root).forEach((btn) => {
      btn.addEventListener("click", () => {
        const open = btn.getAttribute("aria-expanded") === "true";
        btn.setAttribute("aria-expanded", String(!open));
      });
    });
  }

  /* ---------------- treks listing ---------------- */
  function initTreksPage() {
    const grid = $("#trek-grid");
    if (!grid) return;

    const state = { region: "All", difficulty: "All", duration: "All", sort: "soonest" };

    const regions = ["All"].concat(Array.from(new Set(TREKS.map((t) => t.state))));
    const difficulties = ["All", "Easy – Moderate", "Moderate", "Difficult"];
    const durations = [
      ["All", "Any length"],
      ["short", "5–6 days"],
      ["long", "7+ days"],
    ];

    const chipRow = (label, name, values) =>
      '<div class="filter-group"><span class="filter-label">' + esc(label) + "</span>" +
      values
        .map((v) => {
          const val = Array.isArray(v) ? v[0] : v;
          const text = Array.isArray(v) ? v[1] : v;
          return '<button class="chip" type="button" data-filter="' + name + '" data-value="' + esc(val) +
            '" aria-pressed="' + (state[name] === val) + '">' + esc(text) + "</button>";
        })
        .join("") +
      "</div>";

    $("#filters").innerHTML =
      chipRow("State", "region", regions) +
      chipRow("Difficulty", "difficulty", difficulties) +
      chipRow("Length", "duration", durations);

    const sortWrap = document.createElement("div");
    sortWrap.className = "filter-group";
    sortWrap.style.marginLeft = "auto";
    sortWrap.innerHTML =
      '<label class="filter-label" for="sort">Sort</label>' +
      '<select id="sort" class="chip" style="padding-right:26px">' +
        '<option value="soonest">Departing soonest</option>' +
        '<option value="price-asc">Price: low to high</option>' +
        '<option value="price-desc">Price: high to low</option>' +
        '<option value="days">Shortest first</option>' +
      "</select>";
    $("#filters").appendChild(sortWrap);

    function apply() {
      let list = TREKS.filter((t) => {
        if (state.region !== "All" && t.state !== state.region) return false;
        if (state.difficulty !== "All" && t.difficulty !== state.difficulty) return false;
        if (state.duration === "short" && t.days > 6) return false;
        if (state.duration === "long" && t.days < 7) return false;
        return true;
      });

      if (state.sort === "price-asc") list.sort((a, b) => a.price - b.price);
      else if (state.sort === "price-desc") list.sort((a, b) => b.price - a.price);
      else if (state.sort === "days") list.sort((a, b) => a.days - b.days);
      else {
        list.sort((a, b) => {
          const an = upcoming(a)[0] || "9999";
          const bn = upcoming(b)[0] || "9999";
          return an < bn ? -1 : an > bn ? 1 : 0;
        });
      }

      grid.innerHTML = list.length
        ? list.map(trekCard).join("")
        : '<div class="empty" style="grid-column:1/-1"><b>No treks match that combination</b>' +
          "Loosen a filter, or ask for a private departure — we run those year round." +
          '<p style="margin-top:14px"><a class="link-arrow" href="b2b.html">Request a private departure ' + ico.arrow + "</a></p></div>";

      const count = $("#result-count");
      if (count) count.textContent = list.length + (list.length === 1 ? " trek" : " treks");

      initReveal();
    }

    $("#filters").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-filter]");
      if (!btn) return;
      const name = btn.dataset.filter;
      state[name] = btn.dataset.value;
      $$('[data-filter="' + name + '"]').forEach((b) =>
        b.setAttribute("aria-pressed", String(b === btn))
      );
      apply();
    });

    $("#filters").addEventListener("change", (e) => {
      if (e.target.id === "sort") {
        state.sort = e.target.value;
        apply();
      }
    });

    apply();
  }

  /* ---------------- trek detail ---------------- */
  function initTrekDetail() {
    const root = $("#trek-detail");
    if (!root) return;

    const t = trekById(getParam("id"));
    if (!t) {
      root.innerHTML =
        '<div class="wrap" style="padding-block:80px"><div class="empty">' +
        "<b>That trek is not on the calendar</b>" +
        'It may have been renamed. <a class="link-arrow" href="treks.html">See all treks</a></div></div>';
      return;
    }

    document.title = t.name + " — " + SITE.brand + " " + SITE.brandSuffix;

    const dates = upcoming(t);
    const lowSeats = t.seatsLeft <= 4;

    const head =
      '<header class="detail-hero">' +
        '<img src="' + esc(t.image) + '" alt="' + esc(t.name + ", " + t.state) + '" width="1248" height="832">' +
        '<div class="wrap detail-hero__inner">' +
          '<nav class="crumbs" aria-label="Breadcrumb"><a href="index.html">Home</a><span>/</span>' +
            '<a href="treks.html">Treks</a><span>/</span><span>' + esc(t.name) + "</span></nav>" +
          "<h1>" + esc(t.name) + "</h1>" +
          '<p class="detail-hero__tagline">' + esc(t.tagline) + "</p>" +
          '<div class="meta">' +
            "<span>" + ico.pin + esc(t.region + ", " + t.state) + "</span>" +
            "<span>" + ico.clock + esc(t.days + " days / " + t.nights + " nights") + "</span>" +
            "<span>" + ico.gauge + esc(t.difficulty) + "</span>" +
            "<span>" + ico.peak + esc(t.maxAltitude.toLocaleString("en-IN") + " m") + "</span>" +
          "</div>" +
        "</div>" +
      "</header>";

    const main =
      '<div class="detail-layout">' +
        "<div>" +
          '<section class="detail-section">' +
            "<h2>The trek</h2>" +
            '<div class="prose"><p>' + esc(t.summary) + "</p></div>" +
            "<dl class=\"rule-grid\">" +
              "<div><dt>Duration</dt><dd>" + t.days + " days</dd></div>" +
              "<div><dt>Max altitude</dt><dd>" + t.maxAltitude.toLocaleString("en-IN") + " m</dd></div>" +
              "<div><dt>Difficulty</dt><dd>" + esc(t.difficulty) + "</dd></div>" +
              "<div><dt>Group size</dt><dd>" + (t.seatsLeft < t.seatsTotal ? t.seatsLeft + " of " + t.seatsTotal + " left" : "Max " + t.seatsTotal) + "</dd></div>" +
              "<div><dt>Best months</dt><dd style=\"font-size:.98rem\">" + esc(t.bestMonths.join(", ")) + "</dd></div>" +
            "</dl>" +
          "</section>" +

          '<section class="detail-section">' +
            "<h2>What makes it good</h2>" +
            '<ul class="tick-list">' + t.highlights.map((h) => "<li>" + esc(h) + "</li>").join("") + "</ul>" +
          "</section>" +

          '<section class="detail-section">' +
            "<h2>Day by day</h2>" +
            '<div class="itin">' +
              t.itinerary.map((d, i) =>
                '<div class="itin__row">' +
                  '<button class="itin__btn" type="button" aria-expanded="' + (i === 0 ? "true" : "false") +
                    '" aria-controls="day' + i + '">' +
                    '<span class="itin__day">Day ' + d.day + "</span>" +
                    '<span class="itin__title">' + esc(d.title) + "</span>" +
                    '<span class="itin__icon" aria-hidden="true"></span>' +
                  "</button>" +
                  '<div class="itin__panel" id="day' + i + '"><div><p>' + esc(d.detail) + "</p></div></div>" +
                "</div>"
              ).join("") +
            "</div>" +
          "</section>" +

          '<section class="detail-section">' +
            "<h2>What is included</h2>" +
            '<div class="two-col">' +
              "<div><p class=\"subhead\">Included</p><ul class=\"tick-list\">" +
                t.includes.map((x) => "<li>" + esc(x) + "</li>").join("") + "</ul></div>" +
              "<div><p class=\"subhead\">Not included</p><ul class=\"cross-list\">" +
                t.excludes.map((x) => "<li>" + esc(x) + "</li>").join("") + "</ul></div>" +
            "</div>" +
          "</section>" +

          '<section class="detail-section">' +
            "<h2>Fitness</h2>" +
            '<div class="prose"><p>' + esc(t.fitness) + "</p></div>" +
            '<div class="notice" style="margin-top:20px">' + ico.info +
              "<div><b>Acclimatisation is not negotiable.</b> We check oxygen saturation every morning and evening above 3,000 m, and every itinerary has a buffer day. If the pass is unsafe we take the alternative route — no exceptions, and no charge for that decision.</div>" +
            "</div>" +
          "</section>" +

          '<section class="detail-section">' +
            "<h2>Departures</h2>" +
            (dates.length
              ? '<div class="batch-list">' + dates.map((b) =>
                  '<div class="batch" style="cursor:default"><span class="batch__date">' + esc(fmtDate(b)) +
                    "</span><span class=\"batch__seats\">" +
                    (t.seatsLeft <= 0 ? "Sold out" : t.seatsLeft + " of " + t.seatsTotal + " seats open") +
                  "</span></div>"
                ).join("") + "</div>"
              : '<p class="prose">No open departures right now. Ask for a private date and we will build one around your group.</p>') +
            '<p class="small muted" style="margin-top:14px">Dates not working? <a class="link-arrow" href="b2b.html">Request a private departure</a></p>' +
          "</section>" +
        "</div>" +

        '<aside class="book-card">' +
          '<div class="book-card__price"><div class="price">' + money(t.price) +
            "<small>per person, twin share</small></div></div>" +
          "<p class=\"legend\" style=\"margin-bottom:8px\">Choose a departure</p>" +
          (dates.length
            ? '<div class="batch-list">' + dates.slice(0, 6).map((b) =>
                '<button class="batch" type="button" data-batch="' + esc(b) + '">' +
                  '<span class="batch__date">' + esc(fmtDate(b)) + "</span>" +
                  '<span class="batch__seats">' + esc(monthName(b)) + "</span>" +
                "</button>"
              ).join("") + "</div>"
            : '<p class="small muted" style="margin-bottom:16px">Dates on request.</p>') +
          '<a class="btn btn--block" id="book-cta" href="book.html?trek=' + esc(t.id) + '">Reserve a seat</a>' +
          '<p class="book-card__note">' +
            (lowSeats ? "<b style=\"color:var(--clay-2)\">Only " + t.seatsLeft + " seats left.</b> " : "") +
            "25% advance to confirm · free cancellation for 7 days" +
          "</p>" +
          '<div style="margin-top:18px;padding-top:16px;border-top:1px solid var(--line-soft);display:grid;gap:10px">' +
            '<a class="btn btn--ghost btn--block btn--sm" href="https://wa.me/' + esc(SITE.phone) +
              "?text=" + encodeURIComponent("Hi " + SITE.lead.name + ", I have a question about the " + t.name + " trek.") +
              '" target="_blank" rel="noopener">Ask a question on WhatsApp</a>' +
            '<p class="small muted" style="text-align:center">Or call ' + esc(SITE.phoneDisplay) + "</p>" +
          "</div>" +
        "</aside>" +
      "</div>";

    root.innerHTML = head + '<div class="wrap">' + main + "</div>";

    initAccordions(root, ".itin__btn");

    // batch selection on the sticky card keeps the CTA in sync
    const cta = $("#book-cta", root);
    $$("[data-batch]", root).forEach((btn) => {
      btn.addEventListener("click", () => {
        const already = btn.getAttribute("aria-pressed") === "true";
        $$("[data-batch]", root).forEach((b) => b.setAttribute("aria-pressed", "false"));
        btn.setAttribute("aria-pressed", String(!already));
        cta.href =
          "book.html?trek=" + encodeURIComponent(t.id) +
          (already ? "" : "&batch=" + encodeURIComponent(btn.dataset.batch));
      });
    });

    initReveal();
  }

  /* ---------------- booking page ---------------- */
  function initBooking() {
    const root = $("#booking");
    if (!root) return;

    const trek = trekById(getParam("trek")) || TREKS[0];
    const dates = upcoming(trek);
    let step = 1;
    let batch = dates.includes(getParam("batch")) ? getParam("batch") : dates[0] || "";
    let qty = 1;

    const form = $("#booking-form");
    $("#trek-sub", root).textContent = trek.state + " · " + trek.days + " days · " + trek.difficulty;

    $("#trek-switch", root).innerHTML = TREKS.map(
      (x) => '<option value="' + esc(x.id) + '"' + (x.id === trek.id ? " selected" : "") + ">" + esc(x.name) + "</option>"
    ).join("");

    /* --- step 1 --- */
    const batchField = $("#batch-options");
    function renderBatches() {
      batchField.innerHTML = dates.length
        ? dates.map((b) =>
            '<button class="batch" type="button" data-batch="' + esc(b) + '" aria-pressed="' + (b === batch) + '">' +
              '<span class="batch__date">' + esc(fmtDate(b)) + "</span>" +
              '<span class="batch__seats">' + esc(trek.seatsLeft) + " seats open</span>" +
            "</button>"
          ).join("")
        : '<div class="notice notice--warn">' + ico.info + "<div>No fixed departures right now. Pick “private date” and we will build one for your group.</div></div>";
    }
    renderBatches();

    batchField.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-batch]");
      if (!btn) return;
      batch = btn.dataset.batch;
      $$("[data-batch]", batchField).forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
      updateSummary();
    });

    const qtyOut = $("#qty");
    const minus = $("#qty-minus");
    const plus = $("#qty-plus");
    function setQty(n) {
      qty = Math.min(Math.max(1, n), Math.max(1, Math.min(trek.seatsLeft || 1, 10)));
      qtyOut.textContent = qty;
      minus.disabled = qty <= 1;
      plus.disabled = qty >= Math.min(trek.seatsLeft || 10, 10);
      updateSummary();
    }
    minus.addEventListener("click", () => setQty(qty - 1));
    plus.addEventListener("click", () => setQty(qty + 1));
    setQty(1);

    function updateSummary() {
      const total = trek.price * qty;
      const advance = Math.round(total * 0.25);
      const put = (sel, text) => {
        const el = $(sel, root);
        if (el) el.textContent = text;
      };
      put("#trek-name", trek.name);
      put("#sum-batch", batch ? fmtDate(batch) : "Private date (TBC)");
      put("#sum-qty", qty + (qty === 1 ? " traveller" : " travellers"));
      put("#sum-each", money(trek.price));
      put("#sum-total", money(total));
      put("#sum-advance", money(advance));
    }
    updateSummary();

    /* --- steps --- */
    const panels = $$(".panel", root);
    const stepEls = $$(".step", root);
    function showStep(n) {
      step = n;
      panels.forEach((p, i) => p.dataset.active = String(i + 1 === n));
      stepEls.forEach((s, i) => {
        const idx = i + 1;
        s.dataset.state = idx === n ? "active" : idx < n ? "done" : "idle";
      });
      root.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    /* --- validation --- */
    function markInvalid(field, invalid) {
      if (field) field.dataset.invalid = String(invalid);
    }

    function validateStep1() {
      if (!batch && dates.length) { toast("Choose a departure date"); return false; }
      return true;
    }

    function validateStep2() {
      let ok = true;
      const checks = [
        ["#f-name", (v) => v.trim().length >= 2],
        ["#f-email", (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim())],
        ["#f-phone", (v) => v.replace(/\D/g, "").length >= 10],
        ["#f-city", (v) => v.trim().length >= 2],
        ["#f-emergency", (v) => v.replace(/\D/g, "").length >= 10],
      ];
      checks.forEach(([sel, test]) => {
        const input = $(sel, root);
        const field = input.closest(".field");
        const good = test(input.value);
        markInvalid(field, !good);
        if (!good) ok = false;
      });
      if (!$("#f-terms", root).checked) {
        toast("Please accept the booking terms");
        ok = false;
      }
      if (!ok && $("#f-name", root).value.trim().length < 2) {
        $("#f-name", root).focus();
      }
      if (!ok) toast("Please check the highlighted fields");
      return ok;
    }

    $$("input, select, textarea", form).forEach((el) => {
      el.addEventListener("input", () => {
        const field = el.closest(".field");
        if (field && field.dataset.invalid === "true") {
          const f = field.querySelector("input, select, textarea");
          if (f && f.value.trim()) markInvalid(field, false);
        }
      });
    });

    $("#to-step-2", root).addEventListener("click", () => {
      if (validateStep1()) showStep(2);
    });
    $("#to-step-1", root).addEventListener("click", () => showStep(1));
    $("#to-step-3", root).addEventListener("click", () => {
      if (!validateStep2()) return;
      const name = $("#f-name", root).value.trim();
      $("#review-name").textContent = name;
      $("#review-email").textContent = $("#f-email", root).value.trim();
      $("#review-phone").textContent = $("#f-phone", root).value.trim();
      $("#review-city").textContent = $("#f-city", root).value.trim();
      $("#review-exp").textContent = $("#f-exp", root).value;
      $("#review-notes").textContent = $("#f-notes", root).value.trim() || "—";
      showStep(3);
    });

    /* --- submit --- */
    function makeRef() {
      const d = new Date();
      const stamp =
        String(d.getFullYear()).slice(2) +
        String(d.getMonth() + 1).padStart(2, "0") +
        String(d.getDate()).padStart(2, "0");
      const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
      return "TRH-" + stamp + "-" + rand;
    }

    function bookingMessage(ref) {
      return [
        "NEW BOOKING — " + ref,
        "",
        "Trek: " + trek.name + " (" + trek.days + " days, " + trek.state + ")",
        "Departure: " + (batch ? fmtDate(batch) : "Private date (to be confirmed)"),
        "Travellers: " + qty,
        "Total: " + money(trek.price * qty) + "  |  Advance: " + money(Math.round(trek.price * qty * 0.25)),
        "",
        "Name: " + $("#f-name", root).value.trim(),
        "Email: " + $("#f-email", root).value.trim(),
        "Phone: " + $("#f-phone", root).value.trim(),
        "City: " + $("#f-city", root).value.trim(),
        "Experience: " + $("#f-exp", root).value,
        "Emergency contact: " + $("#f-emergency", root).value.trim(),
        $("#f-notes", root).value.trim() ? "Notes: " + $("#f-notes", root).value.trim() : "",
        "",
        "Sent from " + SITE.brand + " " + SITE.brandSuffix + " website.",
      ].filter(Boolean).join("\n");
    }

    function sendToFormspree(payload) {
      if (!SITE.formspreeEndpoint) return Promise.resolve(null);
      return fetch(SITE.formspreeEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload),
      })
        .then((r) => (r.ok ? "sent" : "failed"))
        .catch(() => "failed");
    }

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!validateStep2()) { showStep(2); return; }

      const ref = makeRef();
      const msg = bookingMessage(ref);
      const payload = {
        _subject: "Booking " + ref + " — " + trek.name,
        reference: ref,
        type: "booking",
        trek: trek.name,
        trekId: trek.id,
        departure: batch || "private",
        travellers: qty,
        total: trek.price * qty,
        advance: Math.round(trek.price * qty * 0.25),
        name: $("#f-name", root).value.trim(),
        email: $("#f-email", root).value.trim(),
        phone: $("#f-phone", root).value.trim(),
        city: $("#f-city", root).value.trim(),
        experience: $("#f-exp", root).value,
        emergency: $("#f-emergency", root).value.trim(),
        notes: $("#f-notes", root).value.trim(),
      };

      const bookings = safeStore.get("th_bookings", []);
      bookings.unshift({
        ref, trek: trek.name, trekId: trek.id, departure: batch || "private",
        travellers: qty, total: trek.price * qty, name: payload.name,
        email: payload.email, created: new Date().toISOString(),
      });
      safeStore.set("th_bookings", bookings.slice(0, 25));

      // Signed in? Put the booking on their account too, so it follows them
      // to another device. Guests still get the WhatsApp hand-off below.
      if (window.THAuth && THAuth.state().signedIn) {
        THAuth.saveBooking({
          reference: ref,
          trek_id: trek.id,
          trek_name: trek.name,
          departure: batch || null,
          travellers: qty,
          total: trek.price * qty,
          advance: Math.round(trek.price * qty * 0.25),
          full_name: payload.name,
          phone: payload.phone,
          city: payload.city,
          experience: payload.experience,
          emergency: payload.emergency,
          notes: payload.notes,
          status: "requested",
        }).then((r) => {
          if (!r.saved) console.warn("[Trailhead] Booking not saved to your account:", r.reason);
        });
      }

      const wa = "https://wa.me/" + SITE.phone + "?text=" + encodeURIComponent(msg);
      const mail =
        "mailto:" + SITE.email +
        "?subject=" + encodeURIComponent("Booking " + ref + " — " + trek.name) +
        "&body=" + encodeURIComponent(msg);

      showStep(4);
      $("#success-ref").textContent = ref;
      $("#wa-send").href = wa;
      $("#mail-send").href = mail;
      $("#success-summary").innerHTML =
        "<div class=\"summary__row\"><span>Trek</span><span>" + esc(trek.name) + "</span></div>" +
        "<div class=\"summary__row\"><span>Departure</span><span>" + esc(batch ? fmtDate(batch) : "Private date") + "</span></div>" +
        "<div class=\"summary__row\"><span>Travellers</span><span>" + qty + "</span></div>" +
        "<div class=\"summary__row\"><span>Total</span><span>" + money(trek.price * qty) + "</span></div>" +
        "<div class=\"summary__row\"><span>Advance due</span><span>" + money(Math.round(trek.price * qty * 0.25)) + "</span></div>";

      const statusEl = $("#send-status");
      statusEl.innerHTML = '<span class="muted small">Opening WhatsApp so your seat reaches ' +
        esc(SITE.lead.name) + " right away…</span>";

      sendToFormspree(payload).then((res) => {
        if (res === "sent") {
          statusEl.innerHTML = '<div class="notice notice--ok">' + ico.check +
            "<div>Sent. A copy of this booking is with us — expect a confirmation call within 24 hours.</div></div>";
        } else if (res === "failed") {
          statusEl.innerHTML = '<div class="notice notice--warn">' + ico.info +
            "<div>We could not reach the server. Use the WhatsApp button below — it carries the same booking details.</div></div>";
        } else {
          statusEl.innerHTML = "";
        }
      });

      // hand the booking straight to WhatsApp — the click that got us here counts as a gesture
      window.open(wa, "_blank", "noopener");
    });

    /* trek switcher */
    $("#trek-switch", root).addEventListener("change", (e) => {
      location.href = "book.html?trek=" + encodeURIComponent(e.target.value);
    });

    if (getParam("step") === "1") showStep(1);
  }

  /* ---------------- my bookings ---------------- */
  function initBookingsPage() {
    const list = $("#device-list");
    if (!list) return;
    const bookings = safeStore.get("th_bookings", []);
    if (!bookings.length) {
      list.innerHTML =
        '<div class="empty"><b>No bookings on this device yet</b>' +
        "Bookings you make here are saved in this browser so you can pull them up again. " +
        'Your actual reservation lives with us — <a class="link-arrow" href="treks.html">find a trek</a></div>';
      return;
    }
    list.innerHTML = bookings.map(
      (b) =>
        '<article class="trek-card" style="padding:22px;gap:14px">' +
          '<div style="display:flex;justify-content:space-between;gap:14px;flex-wrap:wrap;align-items:baseline">' +
            '<div><span class="trek-card__region">' + esc(b.ref) + "</span>" +
              '<h3 style="font-size:1.3rem;margin-top:4px">' + esc(b.trek) + "</h3></div>" +
            '<div class="price">' + money(b.total) + "<small>" + b.travellers + " traveller(s)</small></div>" +
          "</div>" +
          '<div class="meta">' +
            "<span>" + ico.clock + esc(b.departure === "private" ? "Private date" : fmtDate(b.departure)) + "</span>" +
            "<span>" + ico.pin + esc(b.name) + "</span>" +
          "</div>" +
          '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:6px">' +
            '<a class="btn btn--ghost btn--sm" href="trek.html?id=' + esc(b.trekId) + '">View trek</a>' +
            '<a class="btn btn--sm" href="https://wa.me/' + esc(SITE.phone) + "?text=" +
              encodeURIComponent("Hi, following up on booking " + b.ref + " for " + b.trek + ".") +
              '" target="_blank" rel="noopener">Follow up</a>' +
          "</div>" +
        "</article>"
    ).join("");
  }

  /* ---------------- B2B enquiry ---------------- */
  function initB2B() {
    const form = $("#b2b-form");
    if (!form) return;

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      let ok = true;
      [["#b-company", (v) => v.trim().length >= 2], ["#b-name", (v) => v.trim().length >= 2],
       ["#b-email", (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim())],
       ["#b-phone", (v) => v.replace(/\D/g, "").length >= 10],
       ["#b-size", (v) => Number(v) > 0]
      ].forEach(([sel, test]) => {
        const input = $(sel);
        const field = input.closest(".field");
        const good = test(input.value);
        field.dataset.invalid = String(!good);
        if (!good) ok = false;
      });
      if (!ok) { toast("Please check the highlighted fields"); return; }

      const ref = "B2B-" + new Date().getFullYear() + "-" + Math.random().toString(36).slice(2, 5).toUpperCase();
      const msg = [
        "B2B ENQUIRY — " + ref,
        "",
        "Organisation: " + $("#b-company").value.trim(),
        "Contact: " + $("#b-name").value.trim() + " (" + ($("#b-role").value.trim() || "—") + ")",
        "Email: " + $("#b-email").value.trim(),
        "Phone: " + $("#b-phone").value.trim(),
        "Group size: " + $("#b-size").value,
        "Trip type: " + $("#b-type").value,
        "Preferred month: " + ($("#b-month").value || "flexible"),
        "Budget per head: " + ($("#b-budget").value || "open"),
        "",
        "Brief:",
        $("#b-brief").value.trim() || "—",
        "",
        "Sent from " + SITE.brand + " " + SITE.brandSuffix + " website.",
      ].join("\n");

      const payload = {
        _subject: "B2B enquiry " + ref + " — " + $("#b-company").value.trim(),
        reference: ref,
        type: "b2b",
        company: $("#b-company").value.trim(),
        name: $("#b-name").value.trim(),
        role: $("#b-role").value.trim(),
        email: $("#b-email").value.trim(),
        phone: $("#b-phone").value.trim(),
        size: $("#b-size").value,
        tripType: $("#b-type").value,
        month: $("#b-month").value,
        budget: $("#b-budget").value,
        brief: $("#b-brief").value.trim(),
      };

      const wa = "https://wa.me/" + SITE.phone + "?text=" + encodeURIComponent(msg);
      const mail =
        "mailto:" + SITE.email +
        "?subject=" + encodeURIComponent("B2B enquiry " + ref + " — " + $("#b-company").value.trim()) +
        "&body=" + encodeURIComponent(msg);

      const result = $("#b2b-result");
      result.hidden = false;
      result.innerHTML =
        '<div class="success" style="text-align:left">' +
          '<div class="eyebrow" style="margin-bottom:10px">Enquiry ready · ' + esc(ref) + "</div>" +
          "<h2 style=\"font-size:1.5rem\">One last tap to send it.</h2>" +
          "<p style=\"margin:12px 0 20px;max-width:none\">Your brief is written up. Send it on WhatsApp for the fastest reply, or by email if you need it on record.</p>" +
          '<div class="success__actions" style="justify-content:flex-start">' +
            '<a class="btn" href="' + wa + '" target="_blank" rel="noopener">Send on WhatsApp</a>' +
            '<a class="btn btn--ghost" href="' + mail + '">Send by email</a>' +
          "</div>" +
          '<p class="small muted" style="margin-top:18px">Costed proposal within 48 working hours. GST invoice, safety plan and insurance options included.</p>' +
        "</div>";

      if (SITE.formspreeEndpoint) {
        sendB2B(payload);
      }
      result.scrollIntoView({ behavior: "smooth", block: "center" });
      window.open(wa, "_blank", "noopener");
    });

    function sendB2B(payload) {
      fetch(SITE.formspreeEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload),
      }).catch(() => {});
    }
  }

  /* ---------------- about page lead block ---------------- */
  function initAbout() {
    const el = $("#lead-name");
    if (el) el.textContent = SITE.lead.name;
    $$("[data-lead-name]").forEach((n) => (n.textContent = SITE.lead.name));
    const role = $("#lead-role");
    if (role) role.textContent = SITE.lead.role;
    const line = $("#lead-line");
    if (line) line.textContent = SITE.lead.line;
  }

  /* ---------------- account ---------------- */
  function initAccount() {
    const panel = $("#account-panel");
    const cta = $("#account-cta");
    const list = $("#bookings-list");
    const heading = $("#saved-heading");
    if (!panel || !list) return;

    function bookingCard(b) {
      const dep = b.departure ? fmtDate(b.departure) : "Private date";
      const badge =
        b.status && b.status !== "requested"
          ? '<span class="seats-pill">' + esc(b.status) + "</span>"
          : '<span class="seats-pill"><i></i>requested</span>';
      return (
        '<article class="trek-card" style="padding:22px;gap:14px">' +
          '<div style="display:flex;justify-content:space-between;gap:14px;flex-wrap:wrap;align-items:baseline">' +
            '<div><span class="trek-card__region">' + esc(b.reference) + "</span>" +
              '<h3 style="font-size:1.3rem;margin-top:4px">' + esc(b.trek_name) + "</h3></div>" +
            '<div class="price">' + money(b.total) + "<small>" + (b.travellers || 1) + " traveller(s)</small></div>" +
          "</div>" +
          '<div class="meta"><span>' + ico.clock + esc(dep) + "</span>" + badge + "</div>" +
          '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:6px">' +
            '<a class="btn btn--ghost btn--sm" href="trek.html?id=' + esc(b.trek_id) + '">View trek</a>' +
            '<a class="btn btn--sm" href="https://wa.me/' + esc(SITE.phone) + "?text=" +
              encodeURIComponent("Hi, following up on booking " + b.reference + " for " + b.trek_name + ".") +
              '" target="_blank" rel="noopener">Follow up</a>' +
          "</div>" +
        "</article>"
      );
    }

    if (!window.THAuth) { if (cta) cta.hidden = true; return; }

    THAuth.ready().then(async (s) => {
      if (!s.configured) {
        if (cta) {
          cta.hidden = false;
          cta.innerHTML =
            '<div class="notice">' + ico.info +
            "<div><b>Accounts are not switched on yet.</b> Bookings made here are saved in this browser, shown below. " +
            "Once the account service is connected they will follow you across devices.</div></div>";
        }
        return;
      }

      if (!s.signedIn) {
        if (cta) {
          cta.hidden = false;
          cta.innerHTML =
            '<div class="account-cta"><div><b>Sign in to keep these with you.</b>' +
            '<p class="small muted">Book on your phone, find it on your laptop, and get departure changes by email.</p></div>' +
            '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
            '<a class="btn btn--sm" href="login.html?next=bookings.html">Sign in</a>' +
            '<a class="btn btn--ghost btn--sm" href="login.html?next=bookings.html">Create account</a></div></div>';
        }
        return;
      }

      if (cta) cta.hidden = true;
      panel.hidden = false;
      if (heading) heading.hidden = false;
      const nm = $("#acct-name");
      const em = $("#acct-email");
      if (nm) nm.textContent = s.name || "Traveller";
      if (em) em.textContent = s.email || "";

      const rows = await THAuth.listBookings();
      list.innerHTML = rows.length
        ? rows.map(bookingCard).join("")
        : '<div class="empty" style="grid-column:1/-1"><b>No bookings on this account yet</b>' +
          'Anything you reserve while signed in shows up here. <a class="link-arrow" href="treks.html">Find a trek</a></div>';

      const out = $("#acct-signout");
      if (out) {
        out.addEventListener("click", async () => {
          await THAuth.signOut();
          location.href = "index.html";
        });
      }
    });
  }

  /* ---------------- boot ---------------- */
  document.addEventListener("DOMContentLoaded", () => {
    mountChrome();
    initHome();
    initTreksPage();
    initTrekDetail();
    initBooking();
    initBookingsPage();
    initAccount();
    initB2B();
    initAbout();
    initReveal();

    if (SITE.phone === "919876543210") {
      console.warn(
        "[Trailhead] Placeholder contact details are still in assets/js/data.js. " +
        "Replace SITE.phone, SITE.email and SITE.lead before you share this site."
      );
    }
  });
})();
