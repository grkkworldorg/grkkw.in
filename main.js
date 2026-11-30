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
  /* ------------------------------------------------------------------ */

  function $(id) { return document.getElementById(id); }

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
        .then(function (j) { if (j && j.err) throw new Error(j.err); form.classList.add("hide"); $("done").classList.remove("hide"); $("done").focus(); })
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
