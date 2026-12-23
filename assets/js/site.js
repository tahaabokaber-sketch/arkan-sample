/* أركان — site behaviour: header, mobile menu, reveal, demo form preview */
(function () {
  "use strict";

  var CFG = window.SITE_CONFIG || {};
  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };

  /* ---------- sticky header ---------- */
  var header = $("#siteHeader");
  function onScroll() {
    if (!header) return;
    header.classList.toggle("is-stuck", window.scrollY > 6);
  }
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  /* ---------- mobile menu ---------- */
  var menu = $("#mobileMenu");
  var openBtn = $("#navToggle");
  var closeBtn = $("#navClose");

  function openMenu() {
    if (!menu) return;
    menu.hidden = false;
    menu.classList.add("is-open");
    document.body.style.overflow = "hidden";
    if (openBtn) openBtn.setAttribute("aria-expanded", "true");
    var first = menu.querySelector("a, button");
    if (first) first.focus();
  }
  function closeMenu() {
    if (!menu) return;
    menu.classList.remove("is-open");
    menu.hidden = true;
    document.body.style.overflow = "";
    if (openBtn) {
      openBtn.setAttribute("aria-expanded", "false");
      openBtn.focus();
    }
  }
  if (openBtn) openBtn.addEventListener("click", openMenu);
  if (closeBtn) closeBtn.addEventListener("click", closeMenu);
  if (menu) {
    $$("a", menu).forEach(function (a) { a.addEventListener("click", closeMenu); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && menu.classList.contains("is-open")) closeMenu();
    });
  }

  /* ---------- reveal on scroll ---------- */
  var revealables = $$(".reveal");
  if ("IntersectionObserver" in window && revealables.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-in");
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    revealables.forEach(function (el) { io.observe(el); });
  } else {
    revealables.forEach(function (el) { el.classList.add("is-in"); });
  }

  /* ---------- form ---------- */
  var form = $("#requestForm");
  var msgBox = $("#formMsg");
  var submitBtn = $("#submitBtn");

  function escapeHTML(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function copyText(text, btn) {
    function done() {
      if (!btn) return;
      var old = btn.textContent;
      btn.textContent = "تم النسخ";
      setTimeout(function () { btn.textContent = old; }, 1800);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { legacyCopy(text, done); });
    } else {
      legacyCopy(text, done);
    }
  }
  function legacyCopy(text, done) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "-1000px";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); done(); } catch (err) { /* nothing else to try */ }
    document.body.removeChild(ta);
  }

  function setMsg(kind, html) {
    if (!msgBox) return;
    msgBox.className = "form-msg is-show " + (kind === "ok" ? "is-ok" : "is-err");
    msgBox.innerHTML = html;
    var copyBtn = msgBox.querySelector("[data-copy]");
    if (copyBtn) {
      copyBtn.addEventListener("click", function () {
        copyText(copyBtn.getAttribute("data-copy-text") || "", copyBtn);
      });
    }
  }

  function clearMsg() {
    if (!msgBox) return;
    msgBox.className = "form-msg";
    msgBox.innerHTML = "";
  }

  function toLatinDigits(str) {
    return String(str).replace(/[\u0660-\u0669]/g, function (d) {
      return String(d.charCodeAt(0) - 0x0660);
    }).replace(/[\u06F0-\u06F9]/g, function (d) {
      return String(d.charCodeAt(0) - 0x06F0);
    });
  }

  function normalizePhone(raw) {
    var s = toLatinDigits(raw).replace(/[^\d+]/g, "").replace(/^\+/, "");
    if (s.indexOf("0020") === 0) s = "20" + s.slice(4);
    if (s.indexOf("20") === 0 && s.length >= 12) s = "0" + s.slice(2);
    return s;
  }

  function fieldOf(el) { return el ? el.closest(".field") : null; }
  function mark(el, valid) {
    var f = fieldOf(el);
    if (!f) return;
    f.classList.toggle("is-invalid", !valid);
    if (el) el.setAttribute("aria-invalid", valid ? "false" : "true");
  }

  function validate() {
    if (!form) return null;
    var name = form.elements.name;
    var phone = form.elements.phone;
    var service = form.elements.service;
    var city = form.elements.city;
    var area = form.elements.area;
    var errors = [];

    var nameOk = name.value.trim().length >= 3;
    mark(name, nameOk); if (!nameOk) errors.push(name);

    var phoneVal = normalizePhone(phone.value);
    var phoneOk = /^01[0125]\d{8}$/.test(phoneVal);
    mark(phone, phoneOk); if (!phoneOk) errors.push(phone);

    var serviceOk = !!service.value;
    mark(service, serviceOk); if (!serviceOk) errors.push(service);

    var cityOk = city.value.trim().length >= 2;
    mark(city, cityOk); if (!cityOk) errors.push(city);

    if (area.value.trim() !== "") {
      var a = Number(area.value);
      var areaOk = !isNaN(a) && a >= 10 && a <= 5000;
      mark(area, areaOk); if (!areaOk) errors.push(area);
    } else {
      mark(area, true);
    }

    return errors.length ? { errors: errors, phone: phoneVal } : { errors: [], phone: phoneVal };
  }

  function collect(phoneVal) {
    var f = form.elements;
    return {
      name: f.name.value.trim(),
      phone: phoneVal,
      service: f.service.value,
      plan: f.plan.value || "غير محددة",
      area: f.area.value.trim() ? f.area.value.trim() + " م²" : "غير مذكورة",
      city: f.city.value.trim(),
      notes: f.notes.value.trim() || "لا يوجد"
    };
  }

  function buildText(d) {
    return [
      "طلب عرض سعر — " + (CFG.companyName || "أركان"),
      "الاسم: " + d.name,
      "الموبايل: " + d.phone,
      "الخدمة: " + d.service,
      "الباقة: " + d.plan,
      "المساحة: " + d.area,
      "المكان: " + d.city,
      "تفاصيل: " + d.notes
    ].join("\n");
  }

  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      clearMsg();

      if (form.elements.website && form.elements.website.value !== "") {
        setMsg("err", "تم رفض الطلب. لو انت شخص حقيقي، جرّب تاني.");
        return;
      }

      var res = validate();
      if (!res || res.errors.length) {
        if (res && res.errors.length) res.errors[0].focus();
        setMsg("err", "في " + (res ? res.errors.length : 1) + " حقل محتاج تصحيح. راجع الحقول المعلّمة بالأحمر بالأعلى.");
        return;
      }

      var data = collect(res.phone);
      var text = buildText(data);

      setMsg("ok",
        "<strong>دي معاينة تجريبية للطلب، مفيش أي حاجة اتبعتت.</strong>" +
        "ده شكل الطلب اللي هيوصل الشركة بالبيانات اللي كتبتها:" +
        "<div class=\"preview\">" +
          "<div class=\"preview__head\">معاينة الطلب (نسخة تجريبية)</div>" +
          "<pre>" + escapeHTML(text) + "</pre>" +
          "<p class=\"preview__note\">النموذج هنا للعرض بس: البيانات مش بتتبعت لأي جهة، ومش بتتحفظ، ومش بتتفتح في أي تطبيق.</p>" +
        "</div>" +
        "<div class=\"form-msg__actions\">" +
          "<button type=\"button\" class=\"btn btn--ghost btn--sm\" data-copy data-copy-text=\"" +
            escapeHTML(text).replace(/\n/g, "&#10;") + "\">انسخ المعاينة</button>" +
        "</div>");
      if (msgBox) msgBox.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });

    ["name", "phone", "service", "city", "area"].forEach(function (n) {
      var el = form.elements[n];
      if (!el) return;
      var evt = el.tagName === "SELECT" ? "change" : "input";
      el.addEventListener(evt, function () {
        var f = fieldOf(el);
        if (f && f.classList.contains("is-invalid")) {
          f.classList.remove("is-invalid");
          el.setAttribute("aria-invalid", "false");
        }
      });
    });
  }

  /* ---------- service / plan preselect ---------- */
  function goToForm(service, plan) {
    var target = document.querySelector("#requestForm");
    if (!target) {
      var q = [];
      if (service) q.push("service=" + encodeURIComponent(service));
      if (plan) q.push("plan=" + encodeURIComponent(plan));
      window.location.href = "index.html" + (q.length ? "?" + q.join("&") : "") + "#request";
      return;
    }
    if (service && target.elements.service) target.elements.service.value = service;
    if (plan && target.elements.plan) target.elements.plan.value = plan;
    document.getElementById("request").scrollIntoView({ behavior: "smooth", block: "start" });
    setTimeout(function () { if (target.elements.name) target.elements.name.focus({ preventScroll: true }); }, 500);
  }

  $$("[data-service]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      goToForm(btn.getAttribute("data-service"), btn.getAttribute("data-plan"));
    });
  });

  (function () {
    if (!form) return;
    var params = new URLSearchParams(window.location.search);
    var service = params.get("service");
    var plan = params.get("plan");
    if (service) {
      $$("option", form.elements.service).forEach(function (o) {
        if (o.value === service) form.elements.service.value = service;
      });
    }
    if (plan) {
      $$("option", form.elements.plan).forEach(function (o) {
        if (o.value === plan) form.elements.plan.value = plan;
      });
    }
  })();
})();
