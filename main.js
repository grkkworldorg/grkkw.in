/* Holpen Academy · grkkw.in */
(function () {
  "use strict";

  /* ---- Settings ---------------------------------------------------- */
  // Google Apps Script web app that writes form requests to the Google Sheet
  // (same endpoint the old booking form used; action "booking").
  var FORM_API = "https://script.google.com/macros/s/AKfycbymDI50T5zCIYdEtwbAW3oaHLtmL-b_WIbdEqTvm_QH1tvbTLLxRcUaMxkLCcBXbFy1/exec";
  // Certificate verification API (placement portal). Leave empty until it exists.
  // Expected: GET VERIFY_API + "?id=CERT-ID" -> JSON
  //   { "valid": true, "id": "...", "name": "...", "programme": "...",
  //     "college": "...", "period": "...", "issued": "YYYY-MM-DD" }
  //   or { "valid": false }
  var VERIFY_API = "";
  var EMAIL = "training@grkkw.in";
  // Google Tag Manager container. Loads only after the visitor accepts.
  // Set to "" to switch analytics and the consent banner off.
  var GTM_ID = "GTM-TCXSSSND";
  /* ------------------------------------------------------------------ */

  function $(id) { return document.getElementById(id); }

  // ---- Analytics, with consent ----
  // Never on the certificate page: its URL holds a certificate ID.
  var CONSENT_KEY = "analytics-consent", canTrack = GTM_ID && !$("vf"), gtmOn = false;
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  function getConsent() { try { return localStorage.getItem(CONSENT_KEY); } catch (e) { return null; } }
  function setConsent(v) { try { localStorage.setItem(CONSENT_KEY, v); } catch (e) { /* storage blocked: ask again next time */ } }

  function loadGtm() {
    if (gtmOn || !canTrack) return;
    gtmOn = true;
    gtag("consent", "default", { analytics_storage: "granted", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" });
    window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
    var s = document.createElement("script");
    s.async = true; s.src = "https://www.googletagmanager.com/gtm.js?id=" + GTM_ID;
    document.head.appendChild(s);
  }

  // Never pass anything a visitor typed.
  function track(name, params) { if (gtmOn) gtag("event", name, params); }

  function clearAnalyticsCookies() {
    var host = location.hostname, parent = host.split(".").slice(-2).join(".");
    document.cookie.split(";").forEach(function (c) {
      var n = c.split("=")[0].trim();
      if (!/^_ga/.test(n)) return;
      ["", ";domain=" + host, ";domain=." + parent].forEach(function (d) {
        document.cookie = n + "=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/" + d;
      });
    });
  }

  function showBanner(focus) {
    var old = $("cookies"); if (old) old.remove();
    var el = document.createElement("section");
    el.id = "cookies"; el.className = "cookies"; el.tabIndex = -1;
    el.setAttribute("aria-label", "Cookie choice");
    el.innerHTML = "<p>May we use Google Analytics cookies to see how this site is used? No advertising cookies. <a href=\"/privacy.html\">Privacy notice</a></p>" +
      "<div><button class=\"btn line-d\" type=\"button\" data-c=\"no\">Decline</button><button class=\"btn line-d\" type=\"button\" data-c=\"yes\">Accept</button></div>";
    el.addEventListener("click", function (e) {
      var c = e.target.getAttribute("data-c"); if (!c) return;
      setConsent(c); el.remove();
      if (c === "yes") loadGtm();
      else { clearAnalyticsCookies(); if (gtmOn) location.reload(); }
    });
    document.body.appendChild(el);
    if (focus) el.focus();
  }

  if (canTrack) {
    if (getConsent() === "yes") loadGtm();
    else if (getConsent() !== "no") showBanner();
  }
  document.addEventListener("click", function (e) {
    if (e.target.closest(".cookie-set")) { showBanner(true); return; }
    var a = e.target.closest("a[href]"); if (!a) return;
    var m = /^mailto:/.test(a.href) ? "email" : /^tel:/.test(a.href) ? "phone" : a.hostname === "wa.me" ? "whatsapp" : "";
    if (m) track("contact_click", { method: m });
  });

  // Mobile menu
  var menu = document.querySelector(".menu"), links = document.querySelector(".links");
  if (menu && links) {
    menu.addEventListener("click", function () {
      var open = links.classList.toggle("open");
      menu.setAttribute("aria-expanded", open ? "true" : "false");
    });
    links.addEventListener("click", function (e) {
      if (e.target.tagName === "A") { links.classList.remove("open"); menu.setAttribute("aria-expanded", "false"); }
    });
  }

  // Footer year
  var y = $("yr"); if (y) y.textContent = new Date().getFullYear();

  // ---- Request form (colleges.html) ----
  var form = $("rf");
  if (form) {
    var q = new URLSearchParams(location.search).get("need");
    var pre = { mock: "Free diagnostic mock test", pilot: "Pilot programme", internship: "8-week training-cum-internship" }[q];
    if (pre) [].forEach.call(form.querySelectorAll("input[name=need]"), function (i) { if (i.value.indexOf(pre) === 0) i.checked = true; });

    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var b = $("send"), err = $("err"); err.textContent = "";
      var need = [].map.call(form.querySelectorAll("input[name=need]:checked"), function (i) { return i.value; });
      var v = function (id) { return ($(id).value || "").trim(); };
      var p = {
        college: v("college"), city: v("city"), contact: v("contact"), role: v("role"),
        email: v("email"), phone: v("phone"), need: need, students: v("students"),
        branches: v("branches"), month: v("month"), message: v("message"),
        website: $("website").value, source: "holpen-academy", page: location.pathname
      };
      var miss = [];
      if (!p.college) miss.push("college name");
      if (!p.city) miss.push("city");
      if (!p.contact) miss.push("your name");
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(p.email)) miss.push("a valid email");
      if (!need.length) miss.push("what you need");
      if (!$("consent").checked) miss.push("consent to store your details");
      if (miss.length) { err.textContent = "Please add: " + miss.join(", ") + "."; return; }

      b.disabled = true; b.textContent = "Sending…";
      fetch(FORM_API, {
        method: "POST", body: JSON.stringify({ action: "booking", p: p }),
        headers: { "Content-Type": "text/plain;charset=utf-8" }, credentials: "omit", redirect: "follow"
      })
        .then(function (r) { return r.json(); })
        .then(function (j) { if (j && j.err) throw new Error(j.err); track("generate_lead", { form: "college_request" }); form.classList.add("hide"); $("done").classList.remove("hide"); $("done").focus(); })
        .catch(function () { err.innerHTML = "Couldn't send right now. Please try again, or email <a href=\"mailto:" + EMAIL + "\">" + EMAIL + "</a>."; })
        .finally(function () { b.disabled = false; b.textContent = "Send request"; });
    });
  }

  // ---- Certificate verification (verify.html) ----
  var vf = $("vf");
  if (vf) {
    var out = $("vres"), inp = $("cid");
    var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
    var show = function (html, cls) { out.className = "result card " + (cls || ""); out.innerHTML = html; };
    var check = function (id) {
      id = id.trim().toUpperCase();
      if (!/^[A-Z0-9][A-Z0-9-]{3,39}$/.test(id)) { show("<p>Please enter the certificate ID exactly as printed on the certificate (letters, numbers and hyphens).</p>"); return; }
      history.replaceState(null, "", "?id=" + encodeURIComponent(id));
      if (!VERIFY_API) {
        show("<h3>Online verification is being set up</h3><p>To confirm certificate <b>" + esc(id) + "</b> now, email <a href=\"mailto:" + EMAIL +
          "?subject=" + encodeURIComponent("Certificate verification: " + id) + "\">" + EMAIL + "</a> with the ID and we will confirm by email.</p>");
        return;
      }
      show("<p>Checking…</p>");
      fetch(VERIFY_API + "?id=" + encodeURIComponent(id), { credentials: "omit" })
        .then(function (r) { return r.json(); })
        .then(function (d) {
          if (d && d.valid) {
            show("<span class=\"pill n2\">Verified</span><h3>" + esc(d.name) + "</h3><ul class=\"tick\">" +
              "<li>Programme: " + esc(d.programme) + "</li>" + (d.college ? "<li>College: " + esc(d.college) + "</li>" : "") +
              (d.period ? "<li>Period: " + esc(d.period) + "</li>" : "") + (d.issued ? "<li>Issued: " + esc(d.issued) + "</li>" : "") +
              "<li>Certificate ID: " + esc(d.id || id) + "</li></ul>");
          } else {
            show("<h3>No certificate found</h3><p>We couldn't find <b>" + esc(id) + "</b>. Check the ID, or email <a href=\"mailto:" + EMAIL + "\">" + EMAIL + "</a>.</p>");
          }
        })
        .catch(function () { show("<p>Verification is unavailable right now. Please try again later or email <a href=\"mailto:" + EMAIL + "\">" + EMAIL + "</a>.</p>"); });
    };
    vf.addEventListener("submit", function (e) { e.preventDefault(); check(inp.value); });
    var pid = new URLSearchParams(location.search).get("id");
    if (pid) { inp.value = pid; check(pid); }
  }
})();
