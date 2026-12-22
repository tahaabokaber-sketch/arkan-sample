/* أركان — site behaviour: header, mobile menu, reveal, form */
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

  function setMsg(kind, html) {
    if (!msgBox) return;
    msgBox.className = "form-msg is-show " + (kind === "ok" ? "is-ok" : "is-err");
    msgBox.innerHTML = html;
    var copyBtn = msgBox.querySelector("[data-copy]");
    if (copyBtn) copyBtn.addEventListener("click", function () { copyText(copyBtn.getAttribute("data-copy-text") || "", copyBtn); });
  }

  function clearMsg() {
    if (!msgBox) return;
    msgBox.className = "form-msg";
    msgBox.innerHTML = "";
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
      "طلب عرض سعر · " + (CFG.companyName || "أركان"),
      "الاسم: " + d.name,
      "الموبايل: " + d.phone,
      "الخدمة: " + d.service,
      "الباقة: " + d.plan,
      "المساحة: " + d.area,
      "المكان: " + d.city,
      "تفاصيل: " + d.notes
    ].join("\n");
  }

  function waLink(text) {
    var num = toLatinDigits(CFG.whatsapp || "").replace(/\D/g, "");
    return "https://wa.me/" + num + "?text=" + encodeURIComponent(text);
  }
  function mailLink(text) {
    return "mailto:" + (CFG.email || "") + "?subject=" + encodeURIComponent("طلب عرض سعر · " + (CFG.companyName || "أركان")) + "&body=" + encodeURIComponent(text);
  }

  function loading(on) {
    if (!submitBtn) return;
    submitBtn.disabled = on;
    submitBtn.style.opacity = on ? ".7" : "";
    submitBtn.firstChild.nodeValue = on ? " جاري تجهيز الطلب… " : " ابعت الطلب ";
  }

  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      clearMsg();

      if (form.elements.website && form.elements.website.value !== "") {
        setMsg("err", "تم رفض الطلب. لو انت شخص حقيقي، ابعتلنا على واتساب مباشرة.");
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

      if (CFG.formEndpoint) {
        loading(true);
        var body = {
          name: data.name, phone: data.phone, service: data.service, plan: data.plan,
          area: data.area, city: data.city, notes: data.notes,
          _subject: "طلب عرض سعر جديد · " + data.name
        };
        if (CFG.formAccessKey) body.access_key = CFG.formAccessKey;
        fetch(CFG.formEndpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify(body)
        }).then(function (r) {
          if (!r.ok) throw new Error("HTTP " + r.status);
          loading(false);
          setMsg("ok", "<strong>تم إرسال طلبك.</strong> هنكلمك على " + data.phone + " في نفس يوم العمل. لو حابب تسرّع، ابعت نفس الطلب على واتساب: <a href=\"" + waLink(text) + "\" target=\"_blank\" rel=\"noopener\">اضغط هنا</a>.");
          form.reset();
        }).catch(function (err) {
          loading(false);
          setMsg("err", "<strong>الإرسال فشل.</strong> السبب: " + (err && err.message ? err.message : "مشكلة في الاتصال") + ". مفيش حاجة اتسجلت. جرّب تبعته على واتساب: <a href=\"" + waLink(text) + "\" target=\"_blank\" rel=\"noopener\">اضغط هنا</a>.");
        });
        return;
      }

      /* no endpoint configured: hand the request to WhatsApp */
      var url = waLink(text);
      var win = null;
      try { win = window.open(url, "_blank"); } catch (err) { win = null; }

      if (!win) {
        setMsg("err", "<strong>المتصفح منع فتح واتساب.</strong> اضغط على الرابط ده لإرسال الطلب: <a href=\"" + url + "\" target=\"_blank\" rel=\"noopener\">افتح واتساب</a>.<div class=\"form-msg__actions\"><button type=\"button\" class=\"btn btn--ghost btn--sm\" data-copy data-copy-text=\"" + escapeAttr(text) + "\">انسخ الطلب</button><a class=\"btn btn--ghost btn--sm\" href=\"" + mailLink(text) + "\">ابعته على الإيميل</a></div>");
        return;
      }

      setMsg("ok", "<strong>تم تجهيز طلبك.</strong> كمّل الإرسال في واتساب من النافذة اللي فتحت، الرسالة مكتوبة وجاهزة، مش محتاج تكتب حاجة.<div class=\"form-msg__actions\"><a class=\"btn btn--ghost btn--sm\" href=\"" + url + "\" target=\"_blank\" rel=\"noopener\">افتح واتساب تاني</a><button type=\"button\" class=\"btn btn--ghost btn--sm\" data-copy data-copy-text=\"" + escapeAttr(text) + "\">انسخ الطلب</button><a class=\"btn btn--ghost btn--sm\" href=\"" + mailLink(text) + "\">ابعته على الإيميل</a></div>");
    });

    /* live clearing of errors */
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

  function escapeAttr(s) {
    return String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\n/g, "&#10;");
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

  /* preselect from URL (?service=..&plan=..) */
  (function () {
    if (!form) return;
    var params = new URLSearchParams(window.location.search);
    var service = params.get("service");
    var plan = params.get("plan");
    var matched = false;
    if (service) {
      $$("option", form.elements.service).forEach(function (o) {
        if (o.value === service) { form.elements.service.value = service; matched = true; }
      });
    }
    if (plan) {
      $$("option", form.elements.plan).forEach(function (o) {
        if (o.value === plan) { form.elements.plan.value = plan; matched = true; }
      });
    }
    if (matched) {
      var f = form.elements.service;
      var field = fieldOf(f);
      if (field) field.classList.remove("is-invalid");
    }
  })();
})();
