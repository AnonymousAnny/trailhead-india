/* =========================================================================
   Trailhead India — accounts
   -------------------------------------------------------------------------
   A thin wrapper around Supabase Auth + Postgres. Loaded after data.js and
   before app.js. Everything degrades gracefully: if SITE.auth is empty, the
   site behaves exactly as it did before — guest bookings still work and the
   admin panel falls back to the GitHub token.

   The Supabase SDK itself is fetched only when accounts are configured, so
   visitors never download 220 KB they cannot use.

   The key in SITE.auth.anonKey is the publishable/anon key. It is safe in a
   browser because every table it can reach is protected by Row Level Security
   (see supabase/schema.sql). Never put a secret/service_role key here.
   ========================================================================= */

window.THAuth = (function () {
  "use strict";

  const SDK_URL = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";

  const cfg = () => {
    try { return (typeof SITE !== "undefined" && SITE.auth) || {}; } catch (e) { return {}; }
  };

  let client = null;
  let session = null;
  let profile = null;
  let initDone = false;
  const subs = [];

  let readyResolve;
  const readyPromise = new Promise((r) => (readyResolve = r));
  function settle() { try { readyResolve(state()); } catch (e) { readyResolve(null); } }

  function configured() {
    const c = cfg();
    return !!(c && c.url && c.anonKey);
  }

  function emit() {
    subs.forEach((fn) => { try { fn(state()); } catch (e) { /* a broken listener must not break auth */ } });
  }

  function state() {
    return {
      configured: configured(),
      signedIn: !!session,
      user: session ? session.user : null,
      profile: profile,
      isAdmin: !!(profile && profile.role === "admin"),
      email: session ? session.user.email : "",
      name:
        (profile && profile.full_name) ||
        (session && session.user.user_metadata && session.user.user_metadata.full_name) ||
        "",
    };
  }

  function loadSdk() {
    return new Promise((resolve, reject) => {
      if (typeof supabase !== "undefined" && supabase.createClient) return resolve();
      const s = document.createElement("script");
      s.src = SDK_URL;
      s.async = true;
      s.onload = () => resolve();
      s.onerror = () => reject(new Error("Could not load the accounts library"));
      document.head.appendChild(s);
    });
  }

  async function refreshProfile() {
    if (!client || !session) { profile = null; emit(); settle(); return; }
    try {
      const { data, error } = await client
        .from("profiles")
        .select("id,full_name,phone,role")
        .eq("id", session.user.id)
        .maybeSingle();
      if (error && error.code !== "PGRST116") throw error;
      profile = data || {
        id: session.user.id,
        role: "customer",
        full_name: (session.user.user_metadata && session.user.user_metadata.full_name) || "",
      };
    } catch (e) {
      // profiles table may not exist yet — treat as a plain customer
      profile = { id: session.user.id, role: "customer", full_name: "" };
    }
    emit();
    settle();
  }

  async function init() {
    if (initDone) return;
    initDone = true;

    if (!configured()) { emit(); settle(); return; }

    try { await loadSdk(); }
    catch (e) {
      console.warn("[Trailhead] " + e.message + " — accounts are unavailable, the site still works.");
      emit(); settle(); return;
    }

    try {
      client = supabase.createClient(cfg().url, cfg().anonKey, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
      });
    } catch (e) {
      console.warn("[Trailhead] Could not start Supabase:", e.message);
      emit(); settle(); return;
    }

    client.auth.onAuthStateChange((_event, s) => {
      session = s;
      if (!s) { profile = null; emit(); settle(); }
      else refreshProfile();
    });

    client.auth.getSession().then(({ data }) => {
      session = data.session || null;
      refreshProfile();
    }).catch(() => { emit(); settle(); });
  }

  /* ---------------- public API ---------------- */
  async function signUp({ email, password, fullName, phone }) {
    if (!client) throw new Error("Accounts are not switched on yet.");
    const { data, error } = await client.auth.signUp({
      email: String(email || "").trim(),
      password: password,
      options: { data: { full_name: String(fullName || "").trim(), phone: String(phone || "").trim() } },
    });
    if (error) throw new Error(error.message);
    if (data.session) await refreshProfile();
    return { needsConfirm: !data.session };
  }

  async function signIn({ email, password }) {
    if (!client) throw new Error("Accounts are not switched on yet.");
    const { data, error } = await client.auth.signInWithPassword({
      email: String(email || "").trim(),
      password: password,
    });
    if (error) throw new Error(error.message);
    session = data.session;
    await refreshProfile();
    return state();
  }

  async function signOut() {
    if (!client) return;
    await client.auth.signOut();
    session = null; profile = null;
    emit();
  }

  async function saveBooking(booking) {
    if (!client || !session) return { saved: false, reason: "signed-out" };
    const row = Object.assign({}, booking, { user_id: session.user.id, email: session.user.email });
    delete row.id;
    delete row.name;
    const { data, error } = await client.from("bookings").insert(row).select("id, reference").maybeSingle();
    if (error) return { saved: false, reason: error.message };
    return { saved: true, data: data };
  }

  async function listBookings() {
    if (!client || !session) return [];
    const { data, error } = await client
      .from("bookings")
      .select("reference, trek_id, trek_name, departure, travellers, total, status, created_at")
      .order("created_at", { ascending: false })
      .limit(50);
    if (error) { console.warn("[Trailhead] Could not load bookings:", error.message); return []; }
    return data || [];
  }

  async function updateProfile({ fullName, phone }) {
    if (!client || !session) throw new Error("Sign in first.");
    const { error } = await client
      .from("profiles")
      .update({ full_name: String(fullName || "").trim(), phone: String(phone || "").trim() })
      .eq("id", session.user.id);
    if (error) throw new Error(error.message);
    await refreshProfile();
  }

  function onChange(fn) {
    subs.push(fn);
    if (initDone) fn(state());
    return () => { const i = subs.indexOf(fn); if (i > -1) subs.splice(i, 1); };
  }

  function ready() {
    // Never leave a caller hanging if the network stalls.
    return Promise.race([
      readyPromise,
      new Promise((r) => setTimeout(() => r(state()), 4000)),
    ]);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  return {
    configured, init, onChange, ready, state,
    signUp, signIn, signOut, saveBooking, listBookings, updateProfile,
    get client() { return client; },
  };
})();
