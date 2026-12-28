/* ==========================================================
   app.js — بيحط الكلام من data.js جوه الصفحة، وبيشغّل الحركة،
   وبيخزّن الصور اللي تضيفيها من الموبايل.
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

  var ICON_PREV =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="m9 6 6 6-6 6"/></svg>';

  var ICON_NEXT =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="m15 6-6 6 6 6"/></svg>';

  var ICON_TRASH =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M4 7h16"/><path d="M9 7V5h6v2"/><path d="M6 7l1 12h10l1-12"/></svg>';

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
    if (unitEl) unitEl.textContent = "يوم";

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

    // المحطات بتترتب بالتاريخ: اللي عليها تاريخ الأول (من الأقدم للأحدث)،
    // واللي من غير تاريخ بيفضل بعدهم بنفس الترتيب اللي مكتوب في data.js
    var moments = (Array.isArray(STORY.memories) ? STORY.memories : [])
      .map(function (moment, index) { return { moment: moment, index: index }; })
      .sort(function (a, b) {
        var dateA = parseDate(a.moment.date);
        var dateB = parseDate(b.moment.date);
        if (dateA && dateB) return dateA - dateB;
        if (dateA) return -1;
        if (dateB) return 1;
        return a.index - b.index;
      })
      .map(function (item) { return item.moment; });

    moments.forEach(function (moment, index) {
      var item = document.createElement("li");
      item.className = "moment reveal";

      var card = document.createElement("div");
      card.className = "moment-card";

      // المحطة ممكن يكون فيها أكتر من تاريخ (زي أول «بحبك» من كل واحد)
      var dates = Array.isArray(moment.dates) && moment.dates.length
        ? moment.dates
        : (moment.date ? [{ date: moment.date }] : []);

      if (dates.length) {
        var datesRow = document.createElement("div");
        datesRow.className = "moment-dates";

        dates.forEach(function (item) {
          var dateText = formatDate(item.date);
          if (!dateText) return;

          var dateEl = document.createElement("span");
          dateEl.className = "moment-date";
          dateEl.textContent = item.note ? dateText + " · " + item.note : dateText;
          datesRow.appendChild(dateEl);
        });

        if (datesRow.childNodes.length) card.appendChild(datesRow);
      }

      if (moment.title) {
        var titleEl = document.createElement("h3");
        titleEl.className = "moment-title";
        titleEl.textContent = moment.title;
        card.appendChild(titleEl);
      }

      // الكارت ممكن يكون فيه أكتر من جزء (لحظتين في نفس اليوم مثلاً)
      if (Array.isArray(moment.parts) && moment.parts.length) {
        var partsWrap = document.createElement("div");
        partsWrap.className = "moment-parts";

        moment.parts.forEach(function (part) {
          if (!part || (!part.text && !part.label)) return;

          var partEl = document.createElement("div");
          partEl.className = "moment-part";

          if (part.label) {
            var labelEl = document.createElement("p");
            labelEl.className = "moment-part-label";
            labelEl.textContent = part.label;
            partEl.appendChild(labelEl);
          }

          if (part.text) {
            var partText = document.createElement("p");
            partText.className = "moment-text";
            partText.textContent = part.text;
            partEl.appendChild(partText);
          }

          partsWrap.appendChild(partEl);
        });

        card.appendChild(partsWrap);
      } else if (moment.text) {
        var textEl = document.createElement("p");
        textEl.className = "moment-text";
        textEl.textContent = moment.text;
        card.appendChild(textEl);
      }

      if (moment.photo) {
        var figure = document.createElement("figure");
        figure.className = "moment-photo";
        figure.id = "photo-" + index;

        var img = document.createElement("img");
        img.alt = moment.title || "صورة من حكايتنا";
        img.loading = "lazy";

        // الصور الطولية بتاخد إطار وتقصّة مرتاحة، والعرضية بتاخد الكارت كله
        function framePhoto() {
          if (img.naturalHeight > img.naturalWidth * 1.05) {
            figure.classList.add("is-portrait");
          }
        }
        img.addEventListener("load", framePhoto);
        img.src = moment.photo;
        if (img.complete) framePhoto();

        figure.appendChild(img);

        // زرار يفتح الصورة ويقفلها (الصورة مخفية في الأول)
        var toggle = document.createElement("button");
        toggle.type = "button";
        toggle.className = "photo-toggle";
        toggle.setAttribute("aria-expanded", "false");
        toggle.setAttribute("aria-controls", figure.id);
        toggle.innerHTML = ICON_CAMERA + '<span>شوف الصورة</span>';

        var label = toggle.querySelector("span");

        toggle.addEventListener("click", function () {
          var open = figure.classList.toggle("is-open");
          toggle.setAttribute("aria-expanded", open ? "true" : "false");
          toggle.classList.toggle("is-open", open);
          if (label) label.textContent = open ? "اقفلي الصورة" : "شوف الصورة";
        });

        card.appendChild(toggle);
        card.appendChild(figure);
      }

      item.appendChild(card);
      list.appendChild(item);
    });
  }

  /* ---------- (5) مخزن الصور (IndexedDB) ----------
     الصور اللي بتضيفيها من الصفحة بتتخزن في المتصفح نفسه،
     عشان تفضل موجودة بعد ما تقفلي الصفحة وتفتحيها تاني.
     -------------------------------------------------- */

  var DB_NAME = "our-story";
  var STORE = "photos";
  var dbPromise = null;
  var memoryFallback = [];   // لو المتصفح رافض يخزّن
  var usingMemory = false;

  function openDB() {
    if (dbPromise) return dbPromise;

    dbPromise = new Promise(function (resolve, reject) {
      if (!("indexedDB" in window)) {
        reject(new Error("no-indexeddb"));
        return;
      }
      var request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = function () {
        var db = request.result;
        if (!db.objectStoreNames.contains(STORE)) {
          db.createObjectStore(STORE, { keyPath: "id", autoIncrement: true });
        }
      };
      request.onsuccess = function () { resolve(request.result); };
      request.onerror = function () { reject(request.error); };
    });

    return dbPromise;
  }

  function dbAll() {
    return openDB().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(STORE, "readonly");
        var request = tx.objectStore(STORE).getAll();
        request.onsuccess = function () { resolve(request.result || []); };
        request.onerror = function () { reject(request.error); };
      });
    });
  }

  function dbPut(record) {
    return openDB().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(STORE, "readwrite");
        var request = tx.objectStore(STORE).put(record);
        request.onsuccess = function () { resolve(request.result); };
        request.onerror = function () { reject(request.error); };
      });
    });
  }

  function dbDelete(id) {
    return openDB().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(STORE, "readwrite");
        var request = tx.objectStore(STORE).delete(id);
        request.onsuccess = function () { resolve(); };
        request.onerror = function () { reject(request.error); };
      });
    });
  }

  // بنقرا كل الصور المحفوظة مرتبة
  function loadPhotos() {
    return dbAll()
      .then(function (rows) {
        usingMemory = false;
        return rows.sort(function (a, b) { return a.order - b.order; });
      })
      .catch(function () {
        usingMemory = true;
        return memoryFallback.slice().sort(function (a, b) { return a.order - b.order; });
      });
  }

  // بنصغّر الصورة قبل الحفظ عشان التخزين ميتملّيش بسرعة
  function compressImage(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var image = new Image();

      image.onload = function () {
        var max = 1600;
        var width = image.naturalWidth;
        var height = image.naturalHeight;

        if (width > max || height > max) {
          var scale = Math.min(max / width, max / height);
          width = Math.round(width * scale);
          height = Math.round(height * scale);
        }

        var canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        canvas.getContext("2d").drawImage(image, 0, 0, width, height);
        URL.revokeObjectURL(url);

        canvas.toBlob(
          function (blob) { resolve(blob || file); },
          "image/jpeg",
          0.86
        );
      };

      image.onerror = function () {
        URL.revokeObjectURL(url);
        reject(new Error("image-error"));
      };

      image.src = url;
    });
  }

  /* ---------- (6) الصور ---------- */

  var localPhotos = [];      // الصور اللي على الجهاز
  var objectUrls = [];       // بنفضّيها كل مرة عشان الذاكرة

  function buildShot(imageUrl, caption, options) {
    var figure = document.createElement("figure");
    figure.className = "shot reveal is-in";

    var img = document.createElement("img");
    img.src = imageUrl;
    img.alt = caption || "صورة من حكايتنا";
    img.loading = "lazy";
    figure.appendChild(img);

    if (caption) {
      var captionEl = document.createElement("figcaption");
      captionEl.className = "shot-caption";
      captionEl.textContent = caption;
      figure.appendChild(captionEl);
    }

    // أدوات الترتيب والمسح (للصور اللي على الجهاز بس)
    if (options && options.editable) {
      var tools = document.createElement("div");
      tools.className = "shot-tools";

      var prevBtn = document.createElement("button");
      prevBtn.type = "button";
      prevBtn.className = "tool";
      prevBtn.innerHTML = ICON_PREV;
      prevBtn.setAttribute("aria-label", "قدّمي الصورة");
      prevBtn.disabled = options.index === 0;
      prevBtn.addEventListener("click", function () { movePhoto(options.index, -1); });

      var nextBtn = document.createElement("button");
      nextBtn.type = "button";
      nextBtn.className = "tool";
      nextBtn.innerHTML = ICON_NEXT;
      nextBtn.setAttribute("aria-label", "أخّري الصورة");
      nextBtn.disabled = options.index === localPhotos.length - 1;
      nextBtn.addEventListener("click", function () { movePhoto(options.index, 1); });

      var delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "tool tool-del";
      delBtn.innerHTML = ICON_TRASH;
      delBtn.setAttribute("aria-label", "امسحي الصورة");
      delBtn.addEventListener("click", function () { removePhoto(options.index); });

      tools.appendChild(prevBtn);
      tools.appendChild(nextBtn);
      tools.appendChild(delBtn);
      figure.appendChild(tools);
    }

    return figure;
  }

  function emptyShot(caption) {
    var figure = document.createElement("figure");
    figure.className = "shot reveal is-in";

    var empty = document.createElement("div");
    empty.className = "shot-empty";
    empty.innerHTML = ICON_CAMERA;

    var label = document.createElement("span");
    label.textContent = "صورتكم هنا";
    empty.appendChild(label);

    figure.appendChild(empty);
    return figure;
  }

  function renderGallery(animate) {
    setText("gallery-title", STORY.galleryTitle);
    setText("gallery-sub", STORY.gallerySub);

    var grid = pick("gallery");
    if (!grid) return;

    // بنفضّي الروابط القديمة
    objectUrls.forEach(function (url) { URL.revokeObjectURL(url); });
    objectUrls = [];
    grid.innerHTML = "";

    // (أ) الصور اللي على الجهاز
    localPhotos.forEach(function (photo, index) {
      var url = URL.createObjectURL(photo.blob);
      objectUrls.push(url);
      var shot = buildShot(url, "", { editable: true, index: index });
      if (!animate) shot.classList.add("is-in");
      grid.appendChild(shot);
    });

    // (ب) صور من data.js
    var fixed = (Array.isArray(STORY.photos) ? STORY.photos : []).filter(function (photo) {
      return photo && photo.src;
    });

    fixed.forEach(function (photo) {
      var shot = buildShot(photo.src, photo.caption, null);
      if (!animate) shot.classList.add("is-in");
      grid.appendChild(shot);
    });

    // (ج) أماكن فاضية لحد ما تضيفي صور
    if (localPhotos.length + fixed.length === 0) {
      var placeholders = Array.isArray(STORY.photos) && STORY.photos.length
        ? STORY.photos
        : [{ caption: "صورتكم هنا" }, { caption: "صورتكم هنا" }, { caption: "صورتكم هنا" },
           { caption: "صورتكم هنا" }, { caption: "صورتكم هنا" }, { caption: "صورتكم هنا" }];

      placeholders.forEach(function (photo) {
        var shot = emptyShot(photo && photo.caption);
        if (!animate) shot.classList.add("is-in");
        grid.appendChild(shot);
      });
    }

    // أول صورة بتاخد عرض أكبر لو العدد فردي، عشان ميسيبش فراغ في الشبكة
    var total = localPhotos.length + fixed.length;
    grid.classList.toggle("tidy-first", total % 2 === 1);
  }

  function nextOrder() {
    return localPhotos.length
      ? localPhotos[localPhotos.length - 1].order + 1
      : 1;
  }

  function addPhotos(files) {
    var list = Array.prototype.slice.call(files || []);
    if (!list.length) return Promise.resolve(0);

    var added = 0;

    // بنضيفهم واحد ورا التاني عشان الترتيب يبقى زي ما اختارتيهم
    var chain = Promise.resolve();

    list.forEach(function (file) {
      chain = chain.then(function () {
        if (!file.type || file.type.indexOf("image/") !== 0) return;
        return compressImage(file).then(function (blob) {
          var record = { order: nextOrder(), blob: blob, type: "image/jpeg" };

          if (usingMemory) {
            record.id = "m" + Date.now() + "-" + added;
            memoryFallback.push(record);
            localPhotos.push(record);
            added += 1;
            renderGallery(true);
            return;
          }

          return dbPut(record).then(function (id) {
            record.id = id;
            localPhotos.push(record);
            added += 1;
            renderGallery(true);
          });
        });
      });
    });

    return chain.then(function () { return added; });
  }

  function movePhoto(index, direction) {
    var target = index + direction;
    if (target < 0 || target >= localPhotos.length) return;

    var moved = localPhotos.splice(index, 1)[0];
    localPhotos.splice(target, 0, moved);

    // بنعيد ترقيم الكل ونحفظ
    localPhotos.forEach(function (photo, i) {
      photo.order = i + 1;
      if (!usingMemory && typeof photo.id === "number") {
        dbPut({ id: photo.id, order: photo.order, blob: photo.blob, type: photo.type });
      }
    });

    renderGallery(true);
  }

  function removePhoto(index) {
    var photo = localPhotos[index];
    if (!photo) return;

    var ok = window.confirm("تمسحي الصورة دي؟");
    if (!ok) return;

    localPhotos.splice(index, 1);

    if (usingMemory) {
      memoryFallback = localPhotos.slice();
    } else if (typeof photo.id === "number") {
      dbDelete(photo.id);
    }

    localPhotos.forEach(function (item, i) {
      item.order = i + 1;
      if (!usingMemory && typeof item.id === "number") {
        dbPut({ id: item.id, order: item.order, blob: item.blob, type: item.type });
      }
    });

    renderGallery(true);
  }

  function setupPhotoAdd() {
    var button = pick("add-photos");
    var input = pick("photo-input");
    var hint = pick("photo-hint");

    if (!button || !input) return;

    button.addEventListener("click", function () { input.click(); });

    input.addEventListener("change", function (event) {
      var files = event.target.files;
      if (!files || !files.length) return;

      button.disabled = true;
      var label = button.querySelector("span");
      var original = label ? label.textContent : "";
      if (label) label.textContent = "بنجهّز الصور…";

      addPhotos(files).then(function (count) {
        input.value = "";
        button.disabled = false;
        if (label) label.textContent = original;

        if (usingMemory && hint) {
          hint.textContent = "المتصفح رافض يخزّن الصور هنا (ممكن تكوني في وضع التصفح المتخفي)، فالصور هتختفي لما تقفلي الصفحة.";
        } else if (count === 0 && hint) {
          hint.textContent = "الملفات دي مش صور. اختاري صور من الاستوديو أو الكاميرا.";
        }
      }).catch(function () {
        button.disabled = false;
        if (label) label.textContent = original;
        if (hint) hint.textContent = "حصلت مشكلة في إضافة الصور. جرّبي تاني.";
      });
    });
  }

  /* ---------- (7) الختام ---------- */

  function renderClosing() {
    setText("nicknames", STORY.nicknames);
    setText("closing-text", STORY.closing);
    setText("closing-note", STORY.closingNote);
    setText("footer", STORY.footer);
  }

  /* ---------- (8) الحركة عند النزول ---------- */

  function setupReveal() {
    var items = document.querySelectorAll(".reveal:not(.is-in)");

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

  /* ---------- (9) شريط التقدم + حركة الغلاف ---------- */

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

  /* ---------- (10) التشغيل ---------- */

  function start() {
    if (typeof STORY === "undefined") {
      console.warn("data.js مش موجود أو فيه غلط");
      return;
    }

    document.title = (STORY.her && STORY.him ? STORY.her + " و" + STORY.him + " — " : "") + "حكايتنا";

    renderCover();
    renderCounter();
    renderTimeline();
    renderClosing();
    setupReveal();
    setupScroll();
    setupPhotoAdd();

    // الصور بتتحمّل بعدين لأنها من المخزن
    loadPhotos().then(function (photos) {
      localPhotos = photos;
      renderGallery(false);
    }).catch(function () {
      renderGallery(false);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
