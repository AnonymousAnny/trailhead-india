/* Sign in / create account page logic. */

(function () {
  "use strict";

  const $ = (s) => document.querySelector(s);
  const nextUrl = new URLSearchParams(location.search).get("next");

  function status(kind, html) {
    const el = $("#auth-status");
    if (!el) return;
    el.innerHTML = html ? '<div class="status status--' + kind + '">' + html + "</div>" : "";
  }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  function goNext() {
    location.href = nextUrl && /^[\w.-]+\.html/.test(nextUrl) ? nextUrl : "bookings.html";
  }

  function activate(which) {
    const isIn = which === "in";
    $("#tab-in").setAttribute("aria-selected", String(isIn));
    $("#tab-up").setAttribute("aria-selected", String(!isIn));
    $("#panel-in").hidden = !isIn;
    $("#panel-up").hidden = isIn;
    status(null, "");
  }

  document.addEventListener("DOMContentLoaded", () => {
    // Not configured? Explain rather than showing a form that cannot work.
    const boot = () => {
      const st = window.THAuth && window.THAuth.state ? window.THAuth.state() : { configured: false };

      if (!st.configured) {
        $("#auth-tabs").hidden = true;
        $("#panel-in").hidden = true;
        $("#panel-up").hidden = true;
        $("#auth-title").textContent = "Accounts are not switched on yet.";
        $("#auth-sub").textContent =
          "Bookings work without an account, so nothing is blocked. When the site owner connects the account service, this page becomes a sign-in.";
        const n = $("#auth-notice");
        n.hidden = false;
        n.innerHTML =
          '<div class="status status--warn" style="margin-top:20px">' +
          "No account service is configured. You can still book — your reservations are kept in this browser." +
          "</div>";
        return;
      }

      // Already signed in? Send them on.
      if (st.signedIn) {
        $("#auth-title").textContent = "You are signed in.";
        $("#auth-sub").textContent = st.email || "";
        $("#auth-tabs").hidden = true;
        $("#panel-in").hidden = true;
        $("#panel-up").hidden = true;
        status("ok", 'Go to <a href="bookings.html" style="text-decoration:underline">your bookings</a>.');
      }
    };

    if (window.THAuth) window.THAuth.ready().then(boot);
    else boot();

    $("#tab-in").addEventListener("click", () => activate("in"));
    $("#tab-up").addEventListener("click", () => activate("up"));

    $("#panel-in").addEventListener("submit", async (e) => {
      e.preventDefault();
      const email = $("#in-email").value.trim();
      const password = $("#in-password").value;
      if (!email || !password) { status("err", "Enter your email and password."); return; }
      const btn = e.target.querySelector('button[type="submit"]');
      btn.disabled = true;
      status("busy", "Signing in…");
      try {
        await window.THAuth.signIn({ email, password });
        status("ok", "Signed in. Taking you to your bookings…");
        setTimeout(goNext, 500);
      } catch (err) {
        status("err", esc(err.message));
        btn.disabled = false;
      }
    });

    $("#panel-up").addEventListener("submit", async (e) => {
      e.preventDefault();
      const fullName = $("#up-name").value.trim();
      const email = $("#up-email").value.trim();
      const phone = $("#up-phone").value.trim();
      const password = $("#up-password").value;
      if (!fullName) { status("err", "Please enter your name."); return; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { status("err", "That email does not look right."); return; }
      if (password.length < 8) { status("err", "Use at least 8 characters for the password."); return; }

      const btn = e.target.querySelector('button[type="submit"]');
      btn.disabled = true;
      status("busy", "Creating your account…");
      try {
        const res = await window.THAuth.signUp({ email, password, fullName, phone });
        if (res.needsConfirm) {
          status("ok",
            "Almost there — check <b>" + esc(email) + "</b> for a confirmation link, then sign in. " +
            "If nothing arrives in a minute, look in spam.");
          btn.disabled = false;
          activate("in");
          $("#in-email").value = email;
        } else {
          status("ok", "Account created. Taking you to your bookings…");
          setTimeout(goNext, 600);
        }
      } catch (err) {
        status("err", esc(err.message));
        btn.disabled = false;
      }
    });

    $("#link-reset").addEventListener("click", async (e) => {
      e.preventDefault();
      const email = $("#in-email").value.trim();
      if (!email) { status("err", "Type your email above first, then press the link again."); return; }
      try {
        const { error } = await window.THAuth.client.auth.resetPasswordForEmail(email, {
          redirectTo: location.origin + location.pathname.replace(/login\.html$/, "login.html"),
        });
        if (error) throw new Error(error.message);
        status("ok", "Password reset link sent to <b>" + esc(email) + "</b>.");
      } catch (err) {
        status("err", esc(err.message));
      }
    });
  });
})();
