/* ==========================================================
   app.js — بيحط الكلام من data.js جوه الصفحة ويشغّل الحركة
   ----------------------------------------------------------
   عادةً مش محتاجة تعدّلي الملف ده. كل حاجة بتتغير في data.js
   ========================================================== */

(function () {
  "use strict";

  /* ---------- (1) أدوات صغيرة ---------- */

  // بنجيب عنصر من الصفحة بالـ data attribute
  function pick(name) {
    return document.querySelector("[data-" + name + "]");
  }

  // بنكتب نص في عنصر (لو العنصر موجود)
  function setText(name, value) {
    var el = pick(name);
    if (el && value) el.textContent = value;
  }

  // بنحوّل نص زي "2026-01-01" لتاريخ من غير مشاكل التوقيت
  function parseDate(value) {
    if (!value || typeof value !== "string") return null;
    var parts = value.split("-");
    if (parts.length !== 3) return null;
    var y = Number(parts[0]);
    var m = Number(parts[1]);
    var d = Number(parts[2]);
    if (!y || !m || !d) return null;
    var date = new Date(y, m - 1, d);
    if (isNaN(date.getTime())) return null;
    return date;
  }

  // تاريخ بالعربي بأرقام عادية: 14 يونيو 2025
  var dateFormat = new Intl.DateTimeFormat("ar-EG-u-nu-latn", {
    day: "numeric",
    month: "long",
    year: "numeric"
  });

  function formatDate(value) {
    var date = parseDate(value);
    if (!date) return "";
    return dateFormat.format(date);
  }

  // عدد الأيام من تاريخ معيّن لحد النهاردة
  function daysSince(value) {
    var start = parseDate(value);
    if (!start) return null;
    var today = new Date();
    var midnight = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    var diff = midnight.getTime() - start.getTime();
    var days = Math.floor(diff / 86400000);
    return days < 0 ? 0 : days;
  }

  // أرقام عادية (1,234) بدل الأرقام العربية
  function formatNumber(value) {
    return new Intl.NumberFormat("ar-EG-u-nu-latn").format(value);
  }

  // أيقونات بسيطة
  var ICON_CAMERA =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.2a2 2 0 0 0 1.7-1l.4-.7a1.4 1.4 0 0 1 1.2-.7h2a1.4 1.4 0 0 1 1.2.7l.4.7a2 2 0 0 0 1.7 1h1.2A2.5 2.5 0 0 1 20 8.5v8A2.5 2.5 0 0 1 17.5 19h-11A2.5 2.5 0 0 1 4 16.5v-8Z"/>' +
    '<circle cx="12" cy="12.4" r="3.1"/></svg>';

  /* ---------- (2) الغلاف ---------- */

  function renderCover() {
    setText("eyebrow", STORY.eyebrow);
    setText("her", STORY.her);
    setText("him", STORY.him);
    setText("subtitle", STORY.subtitle);

    var coverDate = pick("cover-date");
    if (coverDate && STORY.startDate) {
      coverDate.textContent = formatDate(STORY.startDate);
    }

    var cover = document.getElementById("cover");
    var bg = pick("cover-bg");
    if (cover && bg && STORY.coverPhoto) {
      // بنحمّل الصورة الأول، ولو نزلت بنظهرها
      var preload = new Image();
      preload.onload = function () {
        bg.style.backgroundImage = 'url("' + STORY.coverPhoto + '")';
        cover.classList.add("has-photo");
      };
      preload.src = STORY.coverPhoto;
    }

    // نقط ناعمة عايمة
    if (cover && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      for (var i = 0; i < 7; i++) {
        var dot = document.createElement("span");
        dot.className = "spark";
        dot.style.insetInlineStart = 6 + Math.random() * 88 + "%";
        dot.style.insetBlockEnd = 8 + Math.random() * 55 + "%";
        dot.style.animationDelay = (Math.random() * 12).toFixed(1) + "s";
        dot.style.animationDuration = (12 + Math.random() * 8).toFixed(1) + "s";
        cover.appendChild(dot);
      }
    }
  }

  /* ---------- (3) عداد الأيام ---------- */

  function renderCounter() {
    setText("counter-label", STORY.counterLabel);
    setText("counter-note", STORY.counterNote);

    var dateEl = pick("start-date");
    var daysEl = pick("days");
    var unitEl = pick("counter-unit");
    var numberEl = document.querySelector(".counter-number");
    var total = daysSince(STORY.startDate);

    if (total === null) {
      // مفيش تاريخ بداية صالح
      if (dateEl) dateEl.textContent = "اكتبي تاريخ أول يوم في data.js";
      if (numberEl) numberEl.style.display = "none";
      return;
    }

    if (dateEl) dateEl.textContent = formatDate(STORY.startDate);
    if (daysEl) daysEl.textContent = formatNumber(total);
    if (unitEl) unitEl.textContent = total === 1 ? "يوم" : "يوم";

    // العدد بيطلع من صفر لحد الرقم الحقيقي أول ما القسم يبان
    if (!daysEl) return;

    var started = false;
    var target = total;

    function countUp() {
      if (started) return;
      started = true;

      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || target < 2) {
        daysEl.textContent = formatNumber(target);
        return;
      }

      var duration = 1400;
      var from = Math.max(0, target - Math.min(target, 90));
      var begin = null;

      function step(now) {
        if (begin === null) begin = now;
        var progress = Math.min((now - begin) / duration, 1);
        var eased = 1 - Math.pow(1 - progress, 3);
        var value = Math.round(from + (target - from) * eased);
        daysEl.textContent = formatNumber(value);
        if (progress < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    }

    var counter = document.getElementById("counter");
    if (counter && "IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            countUp();
            io.disconnect();
          }
        });
      }, { threshold: 0.35 });
      io.observe(counter);
    } else {
      countUp();
    }
  }

  /* ---------- (4) الخط الزمني ---------- */

  function renderTimeline() {
    setText("timeline-title", STORY.timelineTitle);
    setText("timeline-sub", STORY.timelineSub);

    var list = pick("timeline");
    if (!list) return;
    list.innerHTML = "";

    var moments = Array.isArray(STORY.memories) ? STORY.memories : [];

    moments.forEach(function (moment) {
      var item = document.createElement("li");
      item.className = "moment reveal";

      var card = document.createElement("div");
      card.className = "moment-card";

      var dateText = formatDate(moment.date);
      if (dateText) {
        var dateEl = document.createElement("span");
        dateEl.className = "moment-date";
        dateEl.textContent = dateText;
        card.appendChild(dateEl);
      }

      if (moment.title) {
        var titleEl = document.createElement("h3");
        titleEl.className = "moment-title";
        titleEl.textContent = moment.title;
        card.appendChild(titleEl);
      }

      if (moment.text) {
        var textEl = document.createElement("p");
        textEl.className = "moment-text";
        textEl.textContent = moment.text;
        card.appendChild(textEl);
      }

      if (moment.photo) {
        var figure = document.createElement("figure");
        figure.className = "moment-photo";
        var img = document.createElement("img");
        img.src = moment.photo;
        img.alt = moment.title || "صورة من حكايتنا";
        img.loading = "lazy";
        figure.appendChild(img);
        card.appendChild(figure);
      }

      item.appendChild(card);
      list.appendChild(item);
    });
  }

  /* ---------- (5) الصور ---------- */

  function renderGallery() {
    setText("gallery-title", STORY.galleryTitle);
    setText("gallery-sub", STORY.gallerySub);

    var grid = pick("gallery");
    if (!grid) return;
    grid.innerHTML = "";

    var photos = Array.isArray(STORY.photos) ? STORY.photos : [];

    photos.forEach(function (photo) {
      var figure = document.createElement("figure");
      figure.className = "shot reveal";

      if (photo && photo.src) {
        var img = document.createElement("img");
        img.src = photo.src;
        img.alt = (photo && photo.caption) || "صورة من حكايتنا";
        img.loading = "lazy";
        figure.appendChild(img);

        if (photo.caption) {
          var caption = document.createElement("figcaption");
          caption.className = "shot-caption";
          caption.textContent = photo.caption;
          figure.appendChild(caption);
        }
      } else {
        // مكان فاضي شيك لحد ما تحطي صورة
        var empty = document.createElement("div");
        empty.className = "shot-empty";
        empty.innerHTML = ICON_CAMERA;
        var label = document.createElement("span");
        label.textContent = (photo && photo.caption) || "صورتكم هنا";
        empty.appendChild(label);
        figure.appendChild(empty);
      }

      grid.appendChild(figure);
    });
  }

  /* ---------- (6) الختام ---------- */

  function renderClosing() {
    setText("closing-text", STORY.closing);
    setText("closing-note", STORY.closingNote);
    setText("footer", STORY.footer);
  }

  /* ---------- (7) الحركة عند النزول ---------- */

  function setupReveal() {
    var items = document.querySelectorAll(".reveal");

    if (!("IntersectionObserver" in window)) {
      items.forEach(function (item) { item.classList.add("is-in"); });
      return;
    }

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-in");
        io.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });

    items.forEach(function (item, index) {
      // تأخير بسيط بين العناصر اللي بتظهر مع بعض
      item.style.transitionDelay = (index % 3) * 90 + "ms";
      io.observe(item);
    });
  }

  /* ---------- (8) شريط التقدم + حركة الغلاف ---------- */

  function setupScroll() {
    var bar = document.createElement("div");
    bar.className = "progress";
    document.body.appendChild(bar);

    var bg = pick("cover-bg");
    var cover = document.getElementById("cover");
    var still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var ticking = false;

    function onScroll() {
      if (ticking) return;
      ticking = true;

      requestAnimationFrame(function () {
        var scrollTop = window.pageYOffset || document.documentElement.scrollTop;
        var height = document.documentElement.scrollHeight - window.innerHeight;
        bar.style.transform = "scaleX(" + (height > 0 ? Math.min(scrollTop / height, 1) : 0) + ")";

        // الصورة بتتحرك أبطأ من الصفحة
        if (bg && cover && !still) {
          var offset = Math.min(scrollTop, window.innerHeight);
          bg.style.transform = "translateY(" + offset * 0.18 + "px) scale(1.04)";
        }

        ticking = false;
      });
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  /* ---------- (9) التشغيل ---------- */

  function start() {
    if (typeof STORY === "undefined") {
      console.warn("data.js مش موجود أو فيه غلط");
      return;
    }

    document.title = (STORY.her && STORY.him ? STORY.her + " و" + STORY.him + " — " : "") + "حكايتنا";

    renderCover();
    renderCounter();
    renderTimeline();
    renderGallery();
    renderClosing();
    setupReveal();
    setupScroll();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
