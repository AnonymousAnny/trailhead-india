/* =========================================================================
   Trailhead India — admin panel
   -------------------------------------------------------------------------
   Runs entirely in the browser. It reads assets/js/data.js, lets you edit it
   (by hand or by drafting with an AI), and commits the regenerated file
   straight back to your GitHub repo using the Contents API.

   No server. No build. Keys live in this browser's localStorage only and are
   never written into the repository or sent anywhere except the APIs you
   configure.
   ========================================================================= */

(function () {
  "use strict";

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const val = (s) => { const el = $(s); return el ? el.value : ""; };
  const set = (s, v) => { const el = $(s); if (el) el.value = v == null ? "" : v; };
  const deep = (x) => JSON.parse(JSON.stringify(x));

  const LS = { draft: "th_admin_draft", gh: "th_admin_gh", ai: "th_admin_ai" };

  const PROVIDERS = {
    groq: { endpoint: "https://api.groq.com/openai/v1/chat/completions", model: "gpt-oss-120b" },
    gemini: { endpoint: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions", model: "gemini-2.5-flash" },
    openrouter: { endpoint: "https://openrouter.ai/api/v1/chat/completions", model: "meta-llama/llama-3.3-70b-instruct:free" },
    zai: { endpoint: "https://api.z.ai/api/paas/v4/chat/completions", model: "glm-4-flash" },
    custom: { endpoint: "", model: "" },
  };

  const DEFAULTS_GH = {
    owner: "AnonymousAnny",
    repo: "trailhead-india",
    branch: "main",
    path: "assets/js/data.js",
    token: "",
  };

  let MODEL = null;      // { site, treks, testimonials, faqs }
  let BASELINE = null;   // what is currently published
  let current = null;    // { kind: "trek", index } | { kind: "new" } | { kind: "site" } | …
  let dirty = false;

  const store = {
    get(k, fb) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : fb; } catch (e) { return fb; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
    del(k) { try { localStorage.removeItem(k); } catch (e) {} },
  };

  // Merge saved settings over the defaults, ignoring any blank values so a stray
  // empty field can never wipe the repository the panel is pointed at.
  let gh = Object.assign({}, DEFAULTS_GH);
  (function () {
    const saved = store.get(LS.gh, {}) || {};
    Object.keys(DEFAULTS_GH).forEach((k) => { if (saved[k]) gh[k] = saved[k]; });
  })();
  let ai = Object.assign({ provider: "groq", ...PROVIDERS.groq, key: "" }, store.get(LS.ai, {}));

  /* ---------------- bits of UI ---------------- */
  function toast(msg, ms = 2600) {
    const el = $("#toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("is-on");
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove("is-on"), ms);
  }

  function status(where, kind, html) {
    const el = typeof where === "string" ? $(where) : where;
    if (!el) return;
    el.innerHTML = html ? '<div class="status status--' + kind + '">' + html + "</div>" : "";
  }

  function errors(where, list) {
    const el = typeof where === "string" ? $(where) : where;
    if (!el) return;
    el.innerHTML = list && list.length
      ? '<ul class="errors">' + list.map((m) => "<li>" + escapeHtml(m) + "</li>").join("") + "</ul>"
      : "";
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  // short alias used by the gate copy
  const esc = escapeHtml;

  function markDirty(on) {
    dirty = on;
    const flag = $("#dirty-flag");
    if (flag) flag.hidden = !on;
  }

  function persistDraft() {
    if (!MODEL) return;
    store.set(LS.draft, { savedAt: Date.now(), data: MODEL });
  }

  /* ---------------- boot ---------------- */
  async function bootEditor() {
    try {
      const res = await fetch("assets/js/data.js?t=" + Date.now(), { cache: "no-store" });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const src = await res.text();
      // data.js declares plain consts — evaluate it in a function scope to read them.
      const read = new Function(
        src + "\n;return { SITE: SITE, TREKS: TREKS, TESTIMONIALS: TESTIMONIALS, FAQS: FAQS };"
      );
      const raw = read();
      // data.js declares capitals (SITE, TREKS); the editor model is lowercase.
      BASELINE = deep({
        site: raw.SITE,
        treks: raw.TREKS,
        testimonials: raw.TESTIMONIALS || [],
        faqs: raw.FAQS || [],
      });
      if (!BASELINE.site || !Array.isArray(BASELINE.treks)) {
        throw new Error("data.js loaded, but SITE or TREKS was not found. Keep both declarations in the file.");
      }

      const draft = store.get(LS.draft, null);
      MODEL = draft && draft.data && Array.isArray(draft.data.treks) ? draft.data : deep(BASELINE);

      const paneBoot = $("#boot");
      if (paneBoot) paneBoot.hidden = true;

      renderRail();
      fillSettingsForms();
      if (draft && draft.data) toast("Restored your unpublished edits");

      const first = MODEL.treks.length ? 0 : null;
      if (first !== null) openTrek(first);
      else showView("site");
    } catch (e) {
      $("#boot").innerHTML =
        '<div class="card"><h2 style="font-size:1rem;margin-bottom:8px">Could not load data.js</h2>' +
        '<p class="tiny">' + escapeHtml(e.message) + "</p>" +
        '<p class="tiny">Open this page from the site root over http:// (for example <code>python -m http.server</code>), not from the file system.</p></div>';
    }
  }

  /* ---------------- rail ---------------- */
  function renderRail() {
    const list = $("#trek-list");
    list.innerHTML = MODEL.treks
      .map(
        (t, i) =>
          '<li><button class="rail__item" type="button" data-trek="' + i + '"' +
          (current && current.kind === "trek" && current.index === i ? ' aria-current="true"' : "") + ">" +
          "<span>" + escapeHtml(t.name || "(untitled)") + "</span>" +
          '<span class="rail__meta">' + escapeHtml(t.state || "") + "</span></button></li>"
      )
      .join("");
  }

  function showView(name) {
    $$(".pane").forEach((p) => (p.hidden = true));
    const map = {
      trek: "#pane-trek",
      site: "#pane-site",
      content: "#pane-content",
      publish: "#pane-publish",
      publishrun: "#pane-publishrun",
    };
    const el = $(map[name] || "#pane-site");
    if (el) el.hidden = false;
    $$(".rail__item[data-view]").forEach((b) =>
      b.setAttribute("aria-current", String(b.dataset.view === name))
    );
    if (name !== "trek") {
      current = { kind: name };
      $$("[data-trek]").forEach((b) => b.removeAttribute("aria-current"));
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  /* ---------------- trek editor ---------------- */
  const F = {
    name: "#t-name", id: "#t-id", region: "#t-region", state: "#t-state",
    days: "#t-days", nights: "#t-nights", difficulty: "#t-difficulty",
    maxAltitude: "#t-altitude", price: "#t-price", seatsTotal: "#t-seatsTotal",
    seatsLeft: "#t-seatsLeft", image: "#t-image", tagline: "#t-tagline",
    summary: "#t-summary", batches: "#t-batches", bestMonths: "#t-months",
    highlights: "#t-highlights", itinerary: "#t-itinerary",
    includes: "#t-includes", excludes: "#t-excludes", fitness: "#t-fitness",
  };

  const num = (v, d = 0) => {
    const n = Number(String(v).trim().replace(/[^\d.-]/g, ""));
    return Number.isFinite(n) ? n : d;
  };
  const lines = (v) => String(v || "").split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
  const isIso = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(new Date(s + "T00:00:00Z").getTime());

  function slugify(s) {
    return String(s || "")
      .toLowerCase()
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60);
  }

  function parseItinerary(text) {
    return lines(text).map((line, i) => {
      const p = line.split("|").map((s) => s.trim());
      if (p.length >= 3) return { day: num(p[0], i + 1), title: p[1], detail: p.slice(2).join(" | ") };
      if (p.length === 2) return { day: i + 1, title: p[0], detail: p[1] };
      return { day: i + 1, title: p[0], detail: "" };
    });
  }

  function readTrekForm() {
    return {
      id: slugify(val(F.id) || val(F.name)),
      name: val(F.name).trim(),
      region: val(F.region).trim(),
      state: val(F.state).trim(),
      days: num(val(F.days), 1),
      nights: num(val(F.nights), 0),
      difficulty: val(F.difficulty),
      maxAltitude: num(val(F.maxAltitude)),
      price: num(val(F.price)),
      seatsTotal: num(val(F.seatsTotal), 10),
      seatsLeft: num(val(F.seatsLeft), 0),
      bestMonths: val(F.bestMonths).split(",").map((s) => s.trim()).filter(Boolean),
      batches: lines(val(F.batches)).filter(isIso).sort(),
      image: val(F.image).trim(),
      tagline: val(F.tagline).trim(),
      summary: val(F.summary).trim(),
      highlights: lines(val(F.highlights)),
      itinerary: parseItinerary(val(F.itinerary)),
      includes: lines(val(F.includes)),
      excludes: lines(val(F.excludes)),
      fitness: val(F.fitness).trim(),
    };
  }

  function fillTrekForm(t) {
    set(F.name, t.name); set(F.id, t.id); set(F.region, t.region); set(F.state, t.state);
    set(F.days, t.days); set(F.nights, t.nights); set(F.difficulty, t.difficulty || "Moderate");
    set(F.maxAltitude, t.maxAltitude); set(F.price, t.price);
    set(F.seatsTotal, t.seatsTotal); set(F.seatsLeft, t.seatsLeft);
    set(F.image, t.image); set(F.tagline, t.tagline); set(F.summary, t.summary);
    set(F.batches, (t.batches || []).join("\n"));
    set(F.bestMonths, (t.bestMonths || []).join(", "));
    set(F.highlights, (t.highlights || []).join("\n"));
    set(F.itinerary, (t.itinerary || []).map((d) => [d.day, d.title, d.detail].join(" | ")).join("\n"));
    set(F.includes, (t.includes || []).join("\n"));
    set(F.excludes, (t.excludes || []).join("\n"));
    set(F.fitness, t.fitness);
  }

  function openTrek(index) {
    current = { kind: "trek", index };
    const t = MODEL.treks[index];
    fillTrekForm(t);
    $("#trek-title").textContent = t.name || "Untitled trek";
    errors("#trek-errors", []);
    status("#ai-status", null, "");
    showView("trek");
    $$("[data-trek]").forEach((b) => b.removeAttribute("aria-current"));
    const btn = $('[data-trek="' + index + '"]');
    if (btn) btn.setAttribute("aria-current", "true");
  }

  function newTrek() {
    current = { kind: "new" };
    fillTrekForm({
      id: "", name: "", region: "", state: "", days: 4, nights: 3, difficulty: "Moderate",
      maxAltitude: 3000, price: 10000, seatsTotal: 12, seatsLeft: 12, bestMonths: [],
      batches: [], image: "assets/img/hero.jpg", tagline: "", summary: "", highlights: [],
      itinerary: [], includes: [], excludes: [], fitness: "",
    });
    $("#trek-title").textContent = "New trek";
    errors("#trek-errors", []);
    status("#ai-status", null, "");
    showView("trek");
    $$("[data-trek]").forEach((b) => b.removeAttribute("aria-current"));
    $("#t-name").focus();
  }

  function validateTrek(t, index) {
    const out = [];
    if (!t.name) out.push("Name is required.");
    if (!t.id) out.push("URL id is required (it fills in from the name when you save).");
    if (t.days < 1) out.push("Days must be at least 1.");
    if (t.price <= 0) out.push("Set a price greater than zero.");
    if (t.seatsLeft > t.seatsTotal) out.push("Open seats cannot exceed total seats.");
    if (!t.itinerary.length) out.push("Add at least one itinerary day.");
    if (!t.image) out.push("Photo path is empty — the card will show a blank image.");
    const clash = MODEL.treks.some((x, i) => i !== index && x.id === t.id);
    if (clash) out.push('Another trek already uses the id "' + t.id + '". Change it.');
    const bad = lines(val(F.batches)).filter((l) => !isIso(l));
    if (bad.length) out.push("These departure dates are not YYYY-MM-DD: " + bad.join(", "));
    return out;
  }

  function saveTrek() {
    const t = readTrekForm();
    const index = current.kind === "trek" ? current.index : -1;
    const probs = validateTrek(t, index);
    if (probs.length) {
      errors("#trek-errors", probs);
      toast("Fix the highlighted problems first");
      return false;
    }
    errors("#trek-errors", []);
    if (index >= 0) MODEL.treks[index] = t;
    else MODEL.treks.push(t);

    const newIndex = index >= 0 ? index : MODEL.treks.length - 1;
    current = { kind: "trek", index: newIndex };
    $("#trek-title").textContent = t.name;
    renderRail();
    markDirty(true);
    persistDraft();
    toast("Saved to this browser. Publish to make it live.");
    return true;
  }

  function deleteTrek() {
    if (current.kind !== "trek") return;
    const t = MODEL.treks[current.index];
    if (!confirm('Delete "' + (t.name || "this trek") + '"? This removes it from the site on publish.')) return;
    MODEL.treks.splice(current.index, 1);
    renderRail();
    markDirty(true);
    persistDraft();
    if (MODEL.treks.length) openTrek(Math.max(0, current.index - 1));
    else showView("site");
    toast("Deleted. Publish to remove it from the live site.");
  }

  /* ---------------- site details ---------------- */
  const S = {
    brand: "#s-brand", suffix: "#s-suffix", phone: "#s-phone", phoneDisplay: "#s-phoneDisplay",
    email: "#s-email", instagram: "#s-instagram", base: "#s-base", gst: "#s-gst",
    leadName: "#s-leadName", leadRole: "#s-leadRole", leadLine: "#s-leadLine",
    formspreeEndpoint: "#s-formspree", paymentNote: "#s-payment",
    authUrl: "#s-authUrl", authKey: "#s-authKey",
  };

  function fillSiteForm() {
    const s = MODEL.site;
    set(S.brand, s.brand); set(S.suffix, s.brandSuffix);
    set(S.phone, s.phone); set(S.phoneDisplay, s.phoneDisplay);
    set(S.email, s.email); set(S.instagram, s.instagram);
    set(S.base, s.base); set(S.gst, s.gst);
    set(S.leadName, s.lead && s.lead.name); set(S.leadRole, s.lead && s.lead.role);
    set(S.leadLine, s.lead && s.lead.line);
    set(S.formspreeEndpoint, s.formspreeEndpoint); set(S.paymentNote, s.paymentNote);
    set(S.authUrl, s.auth && s.auth.url); set(S.authKey, s.auth && s.auth.anonKey);
  }

  function readSiteForm() {
    const s = MODEL.site;
    return Object.assign({}, s, {
      brand: val(S.brand).trim(),
      brandSuffix: val(S.suffix).trim(),
      phone: val(S.phone).replace(/\D/g, ""),
      phoneDisplay: val(S.phoneDisplay).trim(),
      email: val(S.email).trim(),
      instagram: val(S.instagram).trim(),
      base: val(S.base).trim(),
      gst: val(S.gst).trim(),
      lead: Object.assign({}, s.lead, {
        name: val(S.leadName).trim(),
        role: val(S.leadRole).trim(),
        line: val(S.leadLine).trim(),
      }),
      formspreeEndpoint: val(S.formspreeEndpoint).trim(),
      paymentNote: val(S.paymentNote).trim(),
      auth: {
        url: val(S.authUrl).trim().replace(/\/+$/, ""),
        anonKey: val(S.authKey).trim(),
      },
    });
  }

  function saveSite() {
    const s = readSiteForm();
    const probs = [];
    if (!s.phone || s.phone.length < 10) probs.push("WhatsApp number must be at least 10 digits, with country code and no +.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.email)) probs.push("Email does not look valid.");
    if (!s.lead.name) probs.push("Lead name is required — it appears throughout the site.");
    if (probs.length) { toast(probs[0]); return; }
    MODEL.site = s;
    fillSiteForm();
    markDirty(true);
    persistDraft();
    toast("Details saved. Publish to make them live.");
  }

  function readContentForm() {
    const probs = [];
    let testimonials = MODEL.testimonials;
    let faqs = MODEL.faqs;
    try {
      const t = JSON.parse(val("#c-testimonials"));
      if (!Array.isArray(t)) throw new Error("Reviews must be a JSON array.");
      testimonials = t;
    } catch (e) { probs.push("Reviews: " + e.message); }
    try {
      const f = JSON.parse(val("#c-faqs"));
      if (!Array.isArray(f)) throw new Error("FAQ must be a JSON array.");
      faqs = f;
    } catch (e) { probs.push("FAQ: " + e.message); }
    return { probs, testimonials, faqs };
  }

  function saveContent() {
    const r = readContentForm();
    if (r.probs.length) { errors("#content-errors", r.probs); toast("Check the JSON"); return; }
    errors("#content-errors", []);
    MODEL.testimonials = r.testimonials;
    MODEL.faqs = r.faqs;
    markDirty(true);
    persistDraft();
    toast("Saved. Publish to make it live.");
  }

  /* ---------------- settings forms ---------------- */
  function fillSettingsForms() {
    fillSiteForm();
    set("#c-testimonials", JSON.stringify(MODEL.testimonials, null, 2));
    set("#c-faqs", JSON.stringify(MODEL.faqs, null, 2));

    set("#p-owner", gh.owner); set("#p-repo", gh.repo);
    set("#p-branch", gh.branch); set("#p-path", gh.path); set("#p-token", gh.token);

    set("#ai-provider", ai.provider); set("#ai-model", ai.model);
    set("#ai-endpoint", ai.endpoint); set("#ai-key", ai.key);
    $("#ai-hint").textContent = ai.key
      ? "Key set. Drafting will use " + ai.model + "."
      : "Needs a free API key — set one under “GitHub & AI keys”, or use “Copy prompt”.";
  }

  function readGhForm() {
    gh = {
      owner: val("#p-owner").trim() || DEFAULTS_GH.owner,
      repo: val("#p-repo").trim() || DEFAULTS_GH.repo,
      branch: val("#p-branch").trim() || DEFAULTS_GH.branch,
      path: val("#p-path").trim() || DEFAULTS_GH.path,
      token: val("#p-token").trim(),
    };
    set("#p-owner", gh.owner);
    set("#p-repo", gh.repo);
    store.set(LS.gh, gh);
  }

  function readAiForm() {
    ai = {
      provider: val("#ai-provider"),
      endpoint: val("#ai-endpoint").trim(),
      model: val("#ai-model").trim(),
      key: val("#ai-key").trim(),
    };
    store.set(LS.ai, ai);
    $("#ai-hint").textContent = ai.key ? "Key set. Drafting will use " + ai.model + "." : "No key set.";
  }

  /* ---------------- serialise ---------------- */
  function serialize() {
    const stamp = new Date().toISOString().slice(0, 10);
    const head =
"/* =========================================================================\n" +
"   TRAILHEAD INDIA — site configuration + trek catalogue\n" +
"   -------------------------------------------------------------------------\n" +
"   Written by admin.html on " + stamp + ".\n" +
"   Edit on the site (/admin.html) for the friendly editor, or by hand here —\n" +
"   both work. The admin panel reads this file back in, so keep the four\n" +
"   declarations at the bottom intact: SITE, TREKS, TESTIMONIALS, FAQS.\n" +
"   ========================================================================= */\n\n";
    return (
      head +
      "const SITE = " + JSON.stringify(MODEL.site, null, 2) + ";\n\n" +
      "const TREKS = " + JSON.stringify(MODEL.treks, null, 2) + ";\n\n" +
      "const TESTIMONIALS = " + JSON.stringify(MODEL.testimonials, null, 2) + ";\n\n" +
      "const FAQS = " + JSON.stringify(MODEL.faqs, null, 2) + ";\n"
    );
  }

  /* ---------------- publish ---------------- */
  function allProblems() {
    const out = [];
    MODEL.treks.forEach((t, i) => {
      if (!t.name) out.push("Trek " + (i + 1) + ": missing name.");
      if (!t.id) out.push("Trek " + (i + 1) + ": missing id.");
      if (!t.itinerary || !t.itinerary.length) out.push((t.name || "Trek " + (i + 1)) + ": no itinerary days.");
      if (!t.price) out.push((t.name || "Trek " + (i + 1)) + ": no price.");
      if (t.seatsLeft > t.seatsTotal) out.push((t.name || "Trek " + (i + 1)) + ": open seats exceed total.");
    });
    const ids = MODEL.treks.map((t) => t.id);
    const dupes = ids.filter((id, i) => ids.indexOf(id) !== i);
    if (dupes.length) out.push("Duplicate trek id: " + Array.from(new Set(dupes)).join(", "));
    if (!MODEL.site.phone || MODEL.site.phone.length < 10) out.push("Site: WhatsApp number is missing.");
    if (MODEL.site.phone === "919876543210") out.push("Site: the WhatsApp number is still the placeholder 919876543210.");
    return out;
  }

  function openPublishRun() {
    const probs = allProblems();
    const departures = MODEL.treks.reduce((n, t) => n + (t.batches || []).length, 0);
    $("#publish-summary").innerHTML =
      '<div class="summary__row"><span>Treks</span><span>' + MODEL.treks.length + "</span></div>" +
      '<div class="summary__row"><span>Departure dates</span><span>' + departures + "</span></div>" +
      '<div class="summary__row"><span>Reviews</span><span>' + MODEL.testimonials.length + "</span></div>" +
      '<div class="summary__row"><span>FAQ entries</span><span>' + MODEL.faqs.length + "</span></div>" +
      '<div class="summary__row"><span>Contact</span><span>' + escapeHtml(MODEL.site.phoneDisplay || "—") + "</span></div>" +
      '<div class="summary__row"><span>Destination</span><span>' + escapeHtml(gh.owner + "/" + gh.repo + " · " + gh.path) + "</span></div>";

    status("#publish-status", probs.length ? "err" : "ok",
      probs.length
        ? "<b>Fix these before publishing:</b><br>" + probs.map(escapeHtml).join("<br>")
        : "Looks good. Press Commit to GitHub.");

    $("#file-preview").textContent = serialize();
    $("#btn-commit").disabled = probs.length > 0;
    showView("publishrun");
  }

  function toBase64(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = "";
    const CH = 0x8000;
    for (let i = 0; i < bytes.length; i += CH) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + CH));
    }
    return btoa(bin);
  }

  function ghUrl(path) {
    return "https://api.github.com/repos/" + gh.owner + "/" + gh.repo + "/contents/" +
      path.split("/").map(encodeURIComponent).join("/");
  }

  async function testConnection() {
    readGhForm();
    if (!gh.owner || !gh.repo) { status("#test-result", "err", "Fill in username and repository first."); return; }
    status("#test-result", "busy", "Reaching GitHub…");
    try {
      const res = await fetch(ghUrl(gh.path) + "?ref=" + encodeURIComponent(gh.branch), {
        headers: gh.token ? { Authorization: "Bearer " + gh.token, Accept: "application/vnd.github+json" } : { Accept: "application/vnd.github+json" },
      });
      if (res.status === 200) {
        const j = await res.json();
        status("#test-result", "ok", "Connected. Found <code>" + escapeHtml(j.path) + "</code> (" + j.size + " bytes, sha " + escapeHtml(String(j.sha).slice(0, 7)) + ")." + (gh.token ? " Publishing will update this file." : " That is read-only — add a token to allow publishing."));
      } else if (res.status === 401) {
        status("#test-result", "err", "GitHub is reachable, but the token was rejected. Check it is a <b>fine-grained</b> token with <b>Contents: Read and write</b> on this repo.");
      } else if (res.status === 404) {
        status("#test-result", "err", "Token is fine but the file was not found at <code>" + escapeHtml(gh.path) + "</code> on branch <code>" + escapeHtml(gh.branch) + "</code>. Check the path and branch.");
      } else if (res.status === 403) {
        status("#test-result", "err", "GitHub refused the request (403). Usually the token lacks Contents write permission, or you hit a rate limit.");
      } else {
        status("#test-result", "err", "Unexpected response: HTTP " + res.status + ".");
      }
    } catch (e) {
      status("#test-result", "err", "Could not reach api.github.com from this page (" + escapeHtml(e.message) + "). If you opened this file with file://, serve it over http:// instead.");
    }
  }

  async function commit() {
    readGhForm();
    const probs = allProblems();
    if (probs.length) { status("#publish-status", "err", probs.map(escapeHtml).join("<br>")); return; }
    if (!gh.token) { status("#publish-status", "err", "Add a fine-grained access token under <b>GitHub &amp; AI keys</b> first."); return; }

    const btn = $("#btn-commit");
    btn.disabled = true;
    status("#publish-status", "busy", "Committing…");

    const body = serialize();
    try {
      // 1. find the current sha (required to replace an existing file)
      let sha;
      const head = await fetch(ghUrl(gh.path) + "?ref=" + encodeURIComponent(gh.branch), {
        headers: { Authorization: "Bearer " + gh.token, Accept: "application/vnd.github+json" },
        cache: "no-store",
      });
      if (head.status === 200) sha = (await head.json()).sha;
      else if (head.status === 401) throw new Error("Token rejected. Check the token and its Contents permission.");
      else if (head.status !== 404) throw new Error("Could not read the existing file (HTTP " + head.status + ").");

      // 2. put the new content
      const payload = {
        message: "Update content from admin panel\n\n" +
          MODEL.treks.length + " treks, " +
          MODEL.treks.reduce((n, t) => n + (t.batches || []).length, 0) + " departures.",
        content: toBase64(body),
        branch: gh.branch,
      };
      if (sha) payload.sha = sha;

      const put = await fetch(ghUrl(gh.path), {
        method: "PUT",
        headers: {
          Authorization: "Bearer " + gh.token,
          Accept: "application/vnd.github+json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (!put.ok) {
        let detail = "";
        try { detail = (await put.json()).message || ""; } catch (e) {}
        throw new Error("GitHub said " + put.status + (detail ? ": " + detail : "") + ". If it mentions a conflict, reload this page and publish again.");
      }

      const out = await put.json();
      const html = "https://" + gh.owner.toLowerCase() + ".github.io/" + gh.repo + "/";
      status("#publish-status", "ok",
        "<b>Committed.</b> GitHub Pages usually rebuilds within a minute.<br>" +
        "Commit <code>" + escapeHtml(String(out.commit && out.commit.sha).slice(0, 7)) + "</code> · " +
        '<a href="' + html + '" target="_blank" rel="noopener" style="text-decoration:underline">' + escapeHtml(html) + "</a>");

      // published: this becomes the new baseline
      BASELINE = deep(MODEL);
      store.del(LS.draft);
      markDirty(false);
      toast("Published. Live in about a minute.");
    } catch (e) {
      status("#publish-status", "err", escapeHtml(e.message));
      toast("Publish failed");
    } finally {
      btn.disabled = false;
    }
  }

  /* ---------------- AI drafting ---------------- */
  const DIFFICULTIES = ["Easy – Moderate", "Moderate", "Difficult"];

  const SCHEMA_EXAMPLE = {
    id: "chandratal",
    name: "Chandratal Weekend",
    region: "Lahaul",
    state: "Himachal Pradesh",
    days: 4,
    nights: 3,
    difficulty: "Easy – Moderate",
    maxAltitude: 4300,
    price: 14000,
    seatsTotal: 12,
    seatsLeft: 12,
    bestMonths: ["June", "September"],
    batches: ["2027-06-12", "2027-09-18"],
    image: "assets/img/hampta.jpg",
    tagline: "One line that makes someone want to go.",
    summary: "Two or three sentences: what the route is, who it suits, what makes it worth the money.",
    highlights: ["Four to six specific things, not marketing lines."],
    itinerary: [{ day: 1, title: "Manali to Chatru", detail: "One or two sentences with driving times, altitudes and walking distance." }],
    includes: ["Six to ten items: meals, tents, permits, transfers, staff, gear on loan."],
    excludes: ["Three to five items: travel to base town, insurance, personal gear."],
    fitness: "One sentence on what fitness is needed.",
  };

  function buildPrompt(notes) {
    const ids = MODEL.treks.map((t) => t.id).filter(Boolean);
    const todayIso = new Date().toISOString().slice(0, 10);
    return [
      "You write website content for an independent Himalayan trekking operator in India.",
      "Convert the notes below into ONE trek object as strict JSON.",
      "",
      "Rules:",
      "- Return ONLY the JSON object. No markdown fences, no commentary.",
      '- "id": lowercase kebab-case slug of the name. Must not be any of: ' + (ids.join(", ") || "(none)"),
      '- "difficulty": exactly one of ' + JSON.stringify(DIFFICULTIES) + " — note the en dash in the first one.",
      '- "batches": ISO YYYY-MM-DD strings, ascending, all later than ' + todayIso + ".",
      '- "itinerary": one object per day, "day" numbers running 1..days with no gaps.',
      "- money as whole rupees without symbols or commas.",
      "- Voice: a knowledgeable trek leader. Specific, calm, plain. No superlatives, no exclamation marks, no emoji.",
      "- 4-6 highlights, 6-10 includes, 3-5 excludes.",
      "- British/Indian spelling (metres, programme, colour).",
      "- Where a detail is missing, infer something plausible and internally consistent rather than inventing a claim.",
      "",
      "Shape to match exactly:",
      JSON.stringify(SCHEMA_EXAMPLE, null, 2),
      "",
      "Notes from the operator:",
      "---",
      notes.trim(),
      "---",
    ].join("\n");
  }

  function stripFences(s) {
    let t = String(s).trim();
    t = t.replace(/^```(?:json)?\s*/i, "").replace(/```$/i, "").trim();
    const first = t.indexOf("{");
    const last = t.lastIndexOf("}");
    if (first > -1 && last > first) t = t.slice(first, last + 1);
    return t;
  }

  function applyAiTrek(obj) {
    // tolerate { trek: {...} } or { data: {...} }
    if (obj && !obj.name && (obj.trek || obj.data)) obj = obj.trek || obj.data;
    if (!obj || typeof obj !== "object") throw new Error("The response was not a JSON object.");

    const map = {
      name: "#t-name", id: "#t-id", region: "#t-region", state: "#t-state",
      days: "#t-days", nights: "#t-nights", difficulty: "#t-difficulty",
      maxAltitude: "#t-altitude", price: "#t-price", seatsTotal: "#t-seatsTotal",
      seatsLeft: "#t-seatsLeft", image: "#t-image", tagline: "#t-tagline",
      summary: "#t-summary", fitness: "#t-fitness",
    };
    Object.keys(map).forEach((k) => {
      if (obj[k] !== undefined && obj[k] !== null) set(map[k], obj[k]);
    });
    if (obj.difficulty && DIFFICULTIES.indexOf(obj.difficulty) === -1) {
      const near = DIFFICULTIES.find((d) => d.toLowerCase().replace(/[^a-z]/g, "") ===
        String(obj.difficulty).toLowerCase().replace(/[^a-z]/g, ""));
      set("#t-difficulty", near || "Moderate");
    }
    if (Array.isArray(obj.batches)) set(F.batches, obj.batches.filter(isIso).sort().join("\n"));
    if (Array.isArray(obj.bestMonths)) set(F.bestMonths, obj.bestMonths.join(", "));
    if (Array.isArray(obj.highlights)) set(F.highlights, obj.highlights.join("\n"));
    if (Array.isArray(obj.includes)) set(F.includes, obj.includes.join("\n"));
    if (Array.isArray(obj.excludes)) set(F.excludes, obj.excludes.join("\n"));
    if (Array.isArray(obj.itinerary)) {
      set(F.itinerary, obj.itinerary.map((d, i) => [d.day || i + 1, d.title || "", d.detail || ""].join(" | ")).join("\n"));
    }
    if (!val(F.id)) set(F.id, slugify(val(F.name)));
    markDirty(true);
    $("#trek-title").textContent = val(F.name) || "New trek";
  }

  async function draftWithAI() {
    const notes = val("#ai-notes");
    if (!notes.trim()) { status("#ai-status", "err", "Paste some notes first."); return; }
    readAiForm();
    if (!ai.key) {
      status("#ai-status", "err",
        "No AI key set. Either add a free key under <b>GitHub &amp; AI keys</b>, or press " +
        "<b>Copy prompt</b> and paste it into any AI chat you already use, then use <b>Paste JSON instead</b>.");
      return;
    }
    if (!ai.endpoint) { status("#ai-status", "err", "Set an endpoint under GitHub &amp; AI keys."); return; }

    const runBtn = $("#ai-run");
    runBtn.disabled = true;
    status("#ai-status", "busy", "Drafting with " + escapeHtml(ai.model || "the model") + "…");

    try {
      const res = await fetch(ai.endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + ai.key },
        body: JSON.stringify({
          model: ai.model,
          temperature: 0.4,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: "You output only valid JSON. Never wrap it in markdown." },
            { role: "user", content: buildPrompt(notes) },
          ],
        }),
      });

      if (!res.ok) {
        let detail = "";
        try { detail = (await res.text()).slice(0, 300); } catch (e) {}
        if (res.status === 401 || res.status === 403) throw new Error("The AI key was rejected. Check it and try again.");
        if (res.status === 429) throw new Error("Rate limited by the AI provider. Wait a moment, or switch model.");
        throw new Error("AI request failed (" + res.status + "). " + detail);
      }

      const data = await res.json();
      const content = data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
      if (!content) throw new Error("The model returned nothing usable.");

      const obj = JSON.parse(stripFences(content));
      applyAiTrek(obj);
      status("#ai-status", "ok", "Draft written into the form. Read it, fix anything wrong, then press <b>Save trek</b>.");
      toast("Draft ready — check it over");
    } catch (e) {
      const msg = /Failed to fetch|NetworkError|Load failed/i.test(e.message)
        ? "Could not reach the AI endpoint from this page. The provider may not allow browser calls, or you are offline. Try <b>Copy prompt</b> with any AI chat instead."
        : e.message;
      status("#ai-status", "err", escapeHtml(msg));
    } finally {
      runBtn.disabled = false;
    }
  }

  async function copyPrompt() {
    const notes = val("#ai-notes");
    const text = buildPrompt(notes || "(Operator notes: describe the trek here.)");
    try {
      await navigator.clipboard.writeText(text);
      status("#ai-status", "ok", "Prompt copied. Paste it into ChatGPT, Gemini, Claude or any chat. Then copy the JSON it returns and press <b>Paste JSON instead</b>.");
    } catch (e) {
      // clipboard blocked — show it for manual copy
      $("#ai-paste-wrap").hidden = false;
      set("#ai-json", text);
      status("#ai-status", "ok", "Clipboard was blocked, so the prompt is in the box below. Copy it from there.");
    }
  }

  function applyPasted() {
    const raw = val("#ai-json");
    if (!raw.trim()) { status("#ai-status", "err", "Paste the JSON first."); return; }
    try {
      applyAiTrek(JSON.parse(stripFences(raw)));
      status("#ai-status", "ok", "Applied. Check the fields, then press <b>Save trek</b>.");
    } catch (e) {
      status("#ai-status", "err", "That is not valid JSON: " + escapeHtml(e.message));
    }
  }

  /* ---------------- access gate ---------------- */
  const GATE_KEY = "th_admin_unlocked";
  let gateResolve = null;

  function unlocked() {
    try { return sessionStorage.getItem(GATE_KEY) === "1"; } catch (e) { return false; }
  }

  function unlock() {
    try { sessionStorage.setItem(GATE_KEY, "1"); } catch (e) {}
    const g = $("#gate"); if (g) g.hidden = true;
    const shell = $("#admin-shell"); if (shell) shell.hidden = false;
  }

  function showGate(title, sub, body) {
    const g = $("#gate"); if (!g) return;
    $("#gate-title").textContent = title;
    $("#gate-sub").innerHTML = sub || "";
    $("#gate-body").innerHTML = body || "";
    status("#gate-status", null, "");
    g.hidden = false;
    const shell = $("#admin-shell"); if (shell) shell.hidden = true;
  }

  async function verifyWriteToken(owner, repo, token) {
    const res = await fetch("https://api.github.com/repos/" + owner + "/" + repo, {
      headers: { Authorization: "Bearer " + token, Accept: "application/vnd.github+json" },
      cache: "no-store",
    });
    if (res.status === 401) throw new Error("GitHub rejected that token.");
    if (res.status === 404) throw new Error("That repository is not visible to this token.");
    if (!res.ok) throw new Error("GitHub returned HTTP " + res.status + ".");
    const j = await res.json();
    if (!(j.permissions && (j.permissions.push || j.permissions.admin))) {
      throw new Error("That token can read the repo but not write to it. Set Contents → Read and write.");
    }
    return j;
  }

  function tokenGate(note) {
    showGate(
      "Admin access only",
      (note ? esc(note) + " " : "") +
        "Enter your fine-grained GitHub token. The panel checks it can actually write to the repository before letting you in.",
      '<div class="field" style="margin-bottom:14px"><label for="g-owner">GitHub username</label>' +
        '<input id="g-owner" type="text" value="' + esc(gh.owner) + '"></div>' +
      '<div class="field" style="margin-bottom:14px"><label for="g-repo">Repository</label>' +
        '<input id="g-repo" type="text" value="' + esc(gh.repo) + '"></div>' +
      '<div class="field"><label for="g-token">Access token</label>' +
        '<input id="g-token" type="password" autocomplete="off" placeholder="github_pat_…">' +
        '<span class="help">Settings → Developer settings → Fine-grained tokens → Contents: Read and write.</span></div>' +
      '<button class="btn btn--block" type="button" id="g-unlock" style="margin-top:18px">Unlock the panel</button>'
    );

    $("#g-unlock").addEventListener("click", async () => {
      const owner = val("#g-owner").trim();
      const repo = val("#g-repo").trim();
      const token = val("#g-token").trim();
      if (!owner || !repo || !token) { status("#gate-status", "err", "Fill in all three fields."); return; }
      status("#gate-status", "busy", "Checking the token with GitHub…");
      try {
        await verifyWriteToken(owner, repo, token);
        gh = { owner: owner, repo: repo, branch: gh.branch, path: gh.path, token: token };
        store.set(LS.gh, gh);
        unlock();
        if (gateResolve) gateResolve(true);
      } catch (e) {
        status("#gate-status", "err", esc(e.message));
      }
    });
  }

  function gate() {
    return new Promise((resolve) => {
      gateResolve = resolve;
      if (unlocked()) { unlock(); resolve(true); return; }

      const configured = !!(window.THAuth && window.THAuth.configured());
      if (!configured) { tokenGate(); return; }

      THAuth.ready().then((s) => {
        if (!s.signedIn) {
          showGate(
            "Sign in required",
            "This panel only opens for the site owner's admin account. Sign in, or unlock with the repository token.",
            '<a class="btn btn--block" href="login.html?next=admin.html">Sign in</a>' +
            '<button class="btn btn--ghost btn--block" type="button" id="g-alt" style="margin-top:10px">Unlock with the GitHub token</button>'
          );
          $("#g-alt").addEventListener("click", () => tokenGate());
          return;
        }
        if (s.isAdmin) { unlock(); resolve(true); return; }

        showGate(
          "Not an admin account",
          "You are signed in as <b>" + esc(s.email) + "</b>, but this account is not an admin in the database.",
          '<p class="tiny" style="margin-bottom:12px">If this is your site, run this once in the Supabase SQL editor:</p>' +
          '<pre class="file-preview" style="max-height:none;white-space:pre-wrap">update public.profiles\n   set role = \'admin\'\n where id = (select id from auth.users where email = \'' + esc(s.email) + '\');</pre>' +
          '<button class="btn btn--ghost btn--block" type="button" id="g-alt" style="margin-top:14px">Unlock with the GitHub token instead</button>' +
          '<p class="tiny" style="margin-top:12px">A token that can write to the repository always opens the panel, so you cannot lock yourself out.</p>'
        );
        $("#g-alt").addEventListener("click", () => tokenGate());
      });
    });
  }

  /* ---------------- wiring ---------------- */
  function wire() {
    $("#btn-new-trek").addEventListener("click", newTrek);
    $("#btn-save-trek").addEventListener("click", saveTrek);
    $("#btn-delete-trek").addEventListener("click", deleteTrek);
    $("#btn-save-site").addEventListener("click", saveSite);
    $("#btn-save-content").addEventListener("click", saveContent);

    $("#trek-list").addEventListener("click", (e) => {
      const b = e.target.closest("[data-trek]");
      if (b) openTrek(Number(b.dataset.trek));
    });
    $$(".rail__item[data-view]").forEach((b) =>
      b.addEventListener("click", () => { if (b.dataset.view === "publish") { showView("publish"); } else showView(b.dataset.view); })
    );

    $("#btn-publish").addEventListener("click", openPublishRun);
    $("#btn-back").addEventListener("click", () => (current && current.kind === "trek" ? showView("trek") : showView("site")));
    $("#btn-commit").addEventListener("click", commit);
    $("#btn-test").addEventListener("click", testConnection);

    $("#btn-forget-token").addEventListener("click", () => {
      gh.token = "";
      store.del(LS.gh);
      set("#p-token", "");
      store.set(LS.gh, gh);
      status("#test-result", "ok", "Token removed from this browser.");
    });
    $("#btn-forget-ai").addEventListener("click", () => {
      ai.key = "";
      store.del(LS.ai);
      set("#ai-key", "");
      store.set(LS.ai, ai);
      $("#ai-hint").textContent = "No key set.";
      toast("AI key removed from this browser");
    });
    $("#btn-save-ai").addEventListener("click", () => { readAiForm(); store.set(LS.ai, ai); toast("AI settings saved"); });

    $("#ai-provider").addEventListener("change", (e) => {
      const p = PROVIDERS[e.target.value] || PROVIDERS.custom;
      set("#ai-endpoint", p.endpoint);
      set("#ai-model", p.model);
    });

    $("#ai-run").addEventListener("click", draftWithAI);
    $("#ai-copy").addEventListener("click", copyPrompt);
    $("#ai-apply").addEventListener("click", applyPasted);
    $("#ai-paste-toggle").addEventListener("click", () => {
      const w = $("#ai-paste-wrap");
      w.hidden = !w.hidden;
    });

    $("#btn-download").addEventListener("click", () => {
      const blob = new Blob([serialize()], { type: "text/javascript" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "data.js";
      a.click();
      URL.revokeObjectURL(a.href);
      toast("data.js downloaded — drop it into assets/js/ and commit");
    });

    // autosave: existing trek form and site form write through to the draft
    let t = null;
    document.addEventListener("input", () => {
      markDirty(true);
      clearTimeout(t);
      t = setTimeout(() => {
        if (current && current.kind === "trek") {
          const lean = readTrekForm();
          if (lean.name) {
            MODEL.treks[current.index] = lean;
            $("#trek-title").textContent = lean.name;
            renderRail();
          }
        } else if (current && current.kind === "site") {
          MODEL.site = readSiteForm();
        }
        persistDraft();
      }, 700);
    });

    window.addEventListener("beforeunload", (e) => {
      if (dirty) { e.preventDefault(); e.returnValue = ""; }
    });
  }

  document.addEventListener("DOMContentLoaded", async () => {
    wire();
    const allowed = await gate();
    if (allowed) bootEditor();
  });
})();
