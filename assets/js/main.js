/* ==========================================================================
   إعراب آية — سكربت بسيط
   1) تشغيل الحلقة جوه الكارت (فيديو من استضافة الموقع نفسه)
   2) ظل الهيدر عند التمرير
   ========================================================================== */

(function () {
  'use strict';

  /* مستوى ظهور الزخرفة من اللينك: ?orn=8 / 14 / 22 (نسبة مئوية) */
  var m = /[?&]orn=(\d{1,2})/.exec(location.search);
  if (m) {
    var v = (parseInt(m[1], 10) / 100).toString();
    document.documentElement.style.setProperty('--orn', v);
    document.documentElement.style.setProperty('--orn-mobile', v);
  }

  /* ---------------------------------------------------------------------
     تشغيل الفيديو:
     كل كارت حلقة فيه زر .ep-thumb وعليه data-video-src.
     - لو data-video-src فاضي → الكارت بيفضل على شكل "الفيديو لسه مش مرفوع".
     - لو فيه مسار/لينك لملف فيديو (mp4) → بيتشغّل جوه الكارت نفسه.

     طريقة الإضافة: في index.html دوّر على data-video-src="" وحطّ بين
     علامتي التنصيص لينك ملف الحلقة على استضافة الموقع.
     مثال: data-video-src="assets/video/ep-01.mp4"
     --------------------------------------------------------------------- */
  var thumbs = document.querySelectorAll('.ep-thumb');

  Array.prototype.forEach.call(thumbs, function (btn) {
    var src = (btn.getAttribute('data-video-src') || '').trim();
    if (!src) {
      // لسه مفيش فيديو: الزرار ميبقاش قابل للضغط
      btn.setAttribute('aria-disabled', 'true');
      btn.tabIndex = -1;
      return;
    }

    btn.addEventListener('click', function () {
      if (btn.classList.contains('is-loaded')) return;
      btn.classList.add('is-loading');
      var video = document.createElement('video');
      video.src = src;
      video.controls = true;
      video.autoplay = true;
      video.playsInline = true;
      video.preload = 'metadata';
      video.setAttribute('aria-label', btn.getAttribute('aria-label') || 'الحلقة');
      btn.appendChild(video);
      btn.classList.add('is-loaded');
      video.addEventListener('playing', function () { btn.classList.remove('is-loading'); });
      video.addEventListener('error', function () { btn.classList.remove('is-loading'); });

      /* بعد ما الحلقة تخلص: تنبيه اشتراك صغير تحت الفيديو */
      video.addEventListener('ended', function () {
        if (document.querySelector('.sub-nudge')) return;
        var d = document.createElement('div');
        d.className = 'sub-nudge';
        d.innerHTML = '<span>عجبك؟ اشترك يوصلك كل حلقة جديدة</span><button type="button" class="sub-nudge-btn">اشترك</button>';
        d.querySelector('button').addEventListener('click', function () {
          var b = document.querySelector('.nav-sub');
          if (b) b.click();
        });
        if (btn.parentNode) btn.parentNode.insertBefore(d, btn.nextSibling);
      });

      /* عدّاد المشاهدات: بيزيد مرة واحدة في الزيارة */
      var card = btn.closest ? btn.closest('.ep-card') : null;
      var vkey = (card && card.id) ? card.id : '';
      if (vkey && !storeGet(VIEWED_FLAG + vkey)) {
        storeSet(VIEWED_FLAG + vkey, '1');
        fetch(LIKE_API + '/hit/' + LIKE_NS + '/' + VIEW_PREFIX + vkey, { cache: 'no-store' })
          .then(function (r) { return r.ok ? r.json() : null; })
          .then(function (d) {
            if (!d) return;
            var el = document.querySelector('[data-views-for="' + vkey + '"]');
            if (el) paintViews(el, d.value);
          })
          .catch(function () {});
      }
    });
  });

  /* ظل خفيف للهيدر لما تنزل بالصفحة */
  var header = document.querySelector('.site-header');
  if (header) {
    var onScroll = function () {
      header.classList.toggle('is-scrolled', window.scrollY > 8);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* ---------------------------------------------------------------------
     تفاعل الحلقة: زر مشاركة + زرار لايك بعدّاد حقيقي
     - المشاركة: Web Share API لو متاحة، وإلا قائمة واتساب/تليجرام/فيسبوك
       + نسخ اللينك.
     - اللايك: عدّاد على abacus.jasoncameron.dev، namespace = دومين الموقع،
       ومفتاح لكل حلقة. علامة «عمل لايك» بتتحفظ في localStorage على الجهاز
       عشان ميكررش. لو الخدمة وقعت الزرار بيفضل شغال محليًا من غير ما
       يبوّظ الصفحة، والرقم بيظهر بس لما الخدمة ترجّع قيمة.
     --------------------------------------------------------------------- */
  var LIKE_API = 'https://abacus.jasoncameron.dev';
  var VIEW_PREFIX = 'views-';          /* مفتاح عدّاد المشاهدات لكل حلقة */
  var VIEWED_FLAG = 'irab-viewed:';    /* عشان المشاهدة تتعد مرة واحدة في الزيارة */
  var LIKE_NS = 'oa257618-dotcom.github.io';
  var LIKED_PREFIX = 'irab-liked:';

  var canonicalLink = document.querySelector('link[rel="canonical"]');
  var SITE_URL = ((canonicalLink && canonicalLink.href) || (location.origin + location.pathname)).replace(/[?#].*$/, '');

  function arNum(n) {
    return String(n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.charAt(+d); });
  }

  function epUrl(key) {
    return SITE_URL + (key ? '#' + key : '');
  }

  function storeGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function storeSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  function paintCount(btn, value) {
    var el = btn.querySelector('[data-like-count]');
    if (!el || typeof value !== 'number' || !isFinite(value)) return;
    if (value < 1) { el.hidden = true; return; }   /* من غير ولا لايك: منعرضش صفر */
    el.textContent = arNum(value);
    el.hidden = false;
    btn.setAttribute('data-likes', String(value));
  }

  function markLiked(btn) {
    btn.classList.add('is-liked');
    btn.setAttribute('aria-pressed', 'true');
    var label = btn.querySelector('[data-like-label]');
    if (label) label.textContent = 'أعجبك';
  }

  Array.prototype.forEach.call(document.querySelectorAll('.ep-like'), function (btn) {
    var key = (btn.getAttribute('data-ep') || '').trim();
    if (!key) return;

    if (storeGet(LIKED_PREFIX + key)) markLiked(btn);

    /* الرقم الحالي: بيظهر بس لما الخدمة ترجّع قيمة */
    fetch(LIKE_API + '/get/' + LIKE_NS + '/' + key, { cache: 'no-store' })
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (data) { if (data) paintCount(btn, data.value); })
      .catch(function () {});

    btn.addEventListener('click', function () {
      if (btn.getAttribute('aria-pressed') === 'true') return;  /* اتعمل لايك على الجهاز ده قبل كده */
      if (btn.getAttribute('data-busy') === '1') return;
      btn.setAttribute('data-busy', '1');

      storeSet(LIKED_PREFIX + key, '1');
      markLiked(btn);

      fetch(LIKE_API + '/hit/' + LIKE_NS + '/' + key, { cache: 'no-store' })
        .then(function (res) { return res.ok ? res.json() : null; })
        .then(function (data) { if (data) paintCount(btn, data.value); })
        .catch(function () {})   /* الشبكة وقعت: اللايك محفوظ على الجهاز، والرقم مش هيظهر */
        .then(function () { btn.removeAttribute('data-busy'); });
    });
  });

  /* عدد المشاهدات: بيظهر على الكارت لما الخدمة ترجّع قيمة */
  function paintViews(el, value) {
    var out = el.querySelector('[data-views]');
    if (!out || typeof value !== 'number' || !isFinite(value)) return;
    out.textContent = arNum(value);
    el.hidden = false;
  }

  Array.prototype.forEach.call(document.querySelectorAll('[data-views-for]'), function (el) {
    var key = (el.getAttribute('data-views-for') || '').trim();
    if (!key) return;
    fetch(LIKE_API + '/get/' + LIKE_NS + '/' + VIEW_PREFIX + key, { cache: 'no-store' })
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (data) { if (data) paintViews(el, data.value); })
      .catch(function () {});
  });

  /* ---------- نافذة المشاركة ---------- */
  var shareLayer = null;
  var lastShareBtn = null;

  function legacyCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-1000px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(ta);
  }

  function copyText(text, done) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { legacyCopy(text); done(); });
      return;
    }
    legacyCopy(text);
    done();
  }

  function buildShareLayer() {
    if (shareLayer) return shareLayer;
    var layer = document.createElement('div');
    layer.className = 'share-layer';
    layer.id = 'share-layer';
    layer.hidden = true;
    layer.innerHTML =
      '<div class="share-panel" role="dialog" aria-modal="true" aria-labelledby="share-head">'
      + '<p class="share-head" id="share-head">شارك الحلقة</p>'
      + '<p class="share-sub" data-share-url></p>'
      + '<div class="share-opts">'
      + '<a class="share-opt" data-share="wa" target="_blank" rel="noopener">'
      + '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.04 2C6.6 2 2.2 6.4 2.2 11.84c0 1.9.53 3.68 1.45 5.2L2 22l5.1-1.6a9.9 9.9 0 0 0 4.94 1.31c5.44 0 9.84-4.4 9.84-9.84S17.48 2 12.04 2Zm0 17.9c-1.6 0-3.1-.45-4.4-1.28l-.32-.2-3.02.95.95-2.94-.2-.33a8.02 8.02 0 0 1-1.26-4.3c0-4.44 3.6-8.05 8.05-8.05 4.44 0 8.04 3.6 8.04 8.05 0 4.44-3.6 8.05-8.04 8.05Zm4.5-6.02c-.24-.12-1.44-.71-1.66-.79-.22-.08-.38-.12-.54.12-.16.24-.62.79-.76.95-.14.16-.28.18-.52.06-.24-.12-1.03-.38-1.96-1.21-.72-.65-1.21-1.45-1.35-1.69-.14-.24-.02-.37.1-.49.11-.11.24-.28.36-.42.12-.14.16-.24.24-.4.08-.16.04-.3-.02-.42-.06-.12-.54-1.31-.74-1.79-.19-.46-.39-.4-.54-.4h-.46c-.16 0-.42.06-.64.3-.22.24-.84.82-.84 2s.86 2.32.98 2.48c.12.16 1.69 2.58 4.1 3.62.57.25 1.02.4 1.37.51.58.18 1.1.16 1.52.1.46-.07 1.44-.59 1.64-1.16.2-.57.2-1.06.14-1.16-.06-.1-.22-.16-.46-.28Z"/></svg>'
      + '<span>واتساب</span></a>'
      + '<a class="share-opt" data-share="tg" target="_blank" rel="noopener">'
      + '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 1.9A10.1 10.1 0 1 0 22.1 12 10.1 10.1 0 0 0 12 1.9Zm4.7 6.9-1.6 7.6c-.12.54-.44.67-.9.42l-2.5-1.84-1.2 1.16c-.14.14-.25.25-.51.25l.18-2.56 4.66-4.2c.2-.18-.05-.28-.31-.1l-5.76 3.62-2.48-.77c-.54-.17-.55-.54.11-.8l9.68-3.73c.45-.16.84.1.69.79Z"/></svg>'
      + '<span>تليجرام</span></a>'
      + '<a class="share-opt" data-share="fb" target="_blank" rel="noopener">'
      + '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M22 12.06C22 6.5 17.52 2 12 2S2 6.5 2 12.06c0 5.02 3.66 9.18 8.44 9.94v-7.03H7.9v-2.91h2.54V9.85c0-2.52 1.49-3.91 3.77-3.91 1.09 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.78-1.63 1.57v1.89h2.78l-.45 2.91h-2.33V22c4.78-.76 8.44-4.92 8.44-9.94Z"/></svg>'
      + '<span>فيسبوك</span></a>'
      + '<button class="share-opt" type="button" data-share="copy">'
      + '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2.4"/><path d="M15 5.6A2.6 2.6 0 0 0 12.4 3H6.6A2.6 2.6 0 0 0 4 5.6v5.8A2.6 2.6 0 0 0 6.6 14"/></svg>'
      + '<span>نسخ اللينك</span></button>'
      + '</div>'
      + '<button class="share-close" type="button" data-share-close>إلغاء</button>'
      + '</div>';

    layer.addEventListener('click', function (ev) {
      var t = ev.target;
      if (t === layer) { closeShare(); return; }
      if (!t.closest) return;
      if (t.closest('[data-share-close]')) { closeShare(); return; }
      var copyBtn = t.closest('[data-share="copy"]');
      if (copyBtn) {
        copyText(copyBtn.getAttribute('data-url') || '', function () {
          copyBtn.classList.add('is-done');
          var span = copyBtn.querySelector('span');
          if (span) span.textContent = 'اتنسخ ✓';
        });
        return;
      }
      if (t.closest('[data-share]')) setTimeout(closeShare, 140);
    });

    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && shareLayer && !shareLayer.hidden) closeShare();
    });

    document.body.appendChild(layer);
    shareLayer = layer;
    return layer;
  }

  function openShare(btn) {
    var layer = buildShareLayer();
    var key = (btn.getAttribute('data-ep') || '').trim();
    var label = btn.getAttribute('data-ep-label') || '';
    var url = epUrl(key);
    var text = 'إعراب آية — ' + label;

    layer.querySelector('[data-share-url]').textContent = url;
    layer.querySelector('[data-share="wa"]').href = 'https://wa.me/?text=' + encodeURIComponent(text + '\n' + url);
    layer.querySelector('[data-share="tg"]').href = 'https://t.me/share/url?url=' + encodeURIComponent(url) + '&text=' + encodeURIComponent(text);
    layer.querySelector('[data-share="fb"]').href = 'https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(url);

    var copyBtn = layer.querySelector('[data-share="copy"]');
    copyBtn.classList.remove('is-done');
    var copySpan = copyBtn.querySelector('span');
    if (copySpan) copySpan.textContent = 'نسخ اللينك';
    copyBtn.setAttribute('data-url', url);

    if (lastShareBtn && lastShareBtn !== btn) lastShareBtn.setAttribute('aria-expanded', 'false');
    lastShareBtn = btn;
    btn.setAttribute('aria-expanded', 'true');

    layer.hidden = false;
    void layer.offsetWidth;           /* عشان الانتقال يشتغل */
    layer.classList.add('is-open');
    layer.setAttribute('aria-hidden', 'false');

    setTimeout(function () {
      var first = layer.querySelector('[data-share="wa"]');
      if (first) first.focus();
    }, 60);
  }

  function closeShare() {
    if (!shareLayer || shareLayer.hidden) return;
    shareLayer.classList.remove('is-open');
    shareLayer.setAttribute('aria-hidden', 'true');
    setTimeout(function () {
      if (shareLayer && !shareLayer.classList.contains('is-open')) shareLayer.hidden = true;
    }, 190);
    if (lastShareBtn) {
      lastShareBtn.setAttribute('aria-expanded', 'false');
      lastShareBtn.focus();
      lastShareBtn = null;
    }
  }

  Array.prototype.forEach.call(document.querySelectorAll('.ep-share'), function (btn) {
    btn.addEventListener('click', function () {
      var key = (btn.getAttribute('data-ep') || '').trim();
      var label = btn.getAttribute('data-ep-label') || '';
      var url = epUrl(key);
      var payload = { title: 'إعراب آية — ' + label, text: 'إعراب آية — ' + label, url: url };

      if (navigator.share) {
        var p;
        try { p = navigator.share(payload); } catch (e) { openShare(btn); return; }
        Promise.resolve(p).then(function () {}, function (err) {
          if (err && err.name === 'AbortError') return;   /* المستخدم قفل نافذة المشاركة بنفسه */
          openShare(btn);
        });
        return;
      }
      openShare(btn);
    });
  });

  /* ---------------------------------------------------------------------
     زر «اشترك»: تثبيت الموقع على شاشة الجهاز، من غير أي خدمة خارجية
     - لو المتصفح بعت beforeinstallprompt بنستخدمه للتثبيت بضغطة
     - ولو مش متاح بنعرض خطوات مختصرة للآيفون والأندرويد
     - ومعاهم لينك RSS (feed.xml) لمتابعة الحلقات من غير تثبيت
     --------------------------------------------------------------------- */
  var deferredPrompt = null;
  var subLayer = null;
  var lastSubBtn = null;

  window.addEventListener('beforeinstallprompt', function (e) {
    if (e && e.preventDefault) e.preventDefault();
    deferredPrompt = e;
  });
  window.addEventListener('appinstalled', function () { deferredPrompt = null; });

  function buildSubLayer() {
    if (subLayer) return subLayer;
    var layer = document.createElement('div');
    layer.className = 'share-layer';
    layer.id = 'sub-layer';
    layer.hidden = true;
    layer.innerHTML =
      '<div class="share-panel sub-panel" role="dialog" aria-modal="true" aria-labelledby="sub-head">'
      + '<p class="share-head" id="sub-head">اشترك في «إعراب آية»</p>'
      + '<p class="sub-intro">ثبّت الموقع على شاشة جهازك، وأول ما تنزل حلقة جديدة تلاقيها هنا.</p>'
      + '<p class="sub-count" data-sub-count hidden></p>'
      + '<p class="sub-note" data-sub-note></p>'
      + '<button class="sub-install" type="button" data-sub-install hidden>'
      + '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.6v10.2"/><path d="M8.1 10 12 13.9 15.9 10"/><path d="M4.8 16.2v2.1a2.1 2.1 0 0 0 2.1 2.1h10.2a2.1 2.1 0 0 0 2.1-2.1v-2.1"/></svg>'
      + '<span>ثبّت الموقع</span></button>'
      + '<div class="sub-steps" data-sub-steps>'
      + '<div class="sub-step"><span class="sub-os">آيفون · سفاري</span><span class="sub-how">دوس زرار المشاركة'
      + '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15.2V4.4"/><path d="M8.4 7.8 12 4.2l3.6 3.6"/><path d="M5.6 13.2v5.2a1.5 1.5 0 0 0 1.5 1.5h9.8a1.5 1.5 0 0 0 1.5-1.5v-5.2"/></svg>'
      + ' تحت، وبعدين «إضافة إلى الشاشة الرئيسية».</span></div>'
      + '<div class="sub-step"><span class="sub-os">أندرويد · كروم</span><span class="sub-how">دوس على ⋮ فوق على اليمين، وبعدين «إضافة إلى الشاشة الرئيسية».</span></div>'
      + '</div>'
      + '<p class="sub-rss">أو تابع الحلقات من غير تثبيت: <a href="feed.xml" target="_blank" rel="noopener">اشترك عبر RSS</a></p>'
      + '<button class="share-close" type="button" data-sub-close>إغلاق</button>'
      + '</div>';

    layer.addEventListener('click', function (ev) {
      var t = ev.target;
      if (t === layer) { closeSub(); return; }
      if (!t.closest) return;
      if (t.closest('[data-sub-close]')) { closeSub(); return; }
      if (t.closest('.sub-rss a')) recordSub(layer);   /* فتح RSS = متابعة حقيقية */
    });

    var installBtn = layer.querySelector('[data-sub-install]');
    installBtn.addEventListener('click', function () {
      if (!deferredPrompt) return;
      var p = deferredPrompt;
      deferredPrompt = null;
      try { p.prompt(); } catch (e) { return; }
      Promise.resolve(p.userChoice).then(function (choice) {
        var note = layer.querySelector('[data-sub-note]');
        if (choice && choice.outcome === 'accepted') {
          installBtn.hidden = true;
          if (note) note.textContent = 'تمام — الأيقونة بقت على شاشة جهازك.';
          recordSub(layer);
        } else if (note) {
          note.textContent = 'مفيش مشكلة، تقدر تثبّته في أي وقت من قائمة المتصفح.';
        }
      }, function () {});
    });

    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && subLayer && !subLayer.hidden) closeSub();
    });

    document.body.appendChild(layer);
    subLayer = layer;
    return layer;
  }

  /* عدّاد المتابعين: بيزيد بس لما حد يكمّل الاشتراك فعلاً —
     يقبل تثبيت الموقع، أو يفتح لينك RSS. مجرد فتح النافذة مش بيتحسب. */
  var SUB_KEY = 'subscribers';
  var SUBBED_FLAG = 'irab-subbed';

  function paintSubCount(layer, value) {
    var el = layer.querySelector('[data-sub-count]');
    if (!el || typeof value !== 'number' || !isFinite(value) || value < 1) return;
    el.textContent = arNum(value) + ' متابع للموقع';
    el.hidden = false;
  }

  function countSubscriber(layer) {
    fetch(LIKE_API + '/get/' + LIKE_NS + '/' + SUB_KEY, { cache: 'no-store' })
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (data) { if (data) paintSubCount(layer, data.value); })
      .catch(function () {});
  }

  function recordSub(layer) {
    if (storeGet(SUBBED_FLAG) === '1') return;   /* كل جهاز بيتحسب مرة واحدة */
    storeSet(SUBBED_FLAG, '1');
    fetch(LIKE_API + '/hit/' + LIKE_NS + '/' + SUB_KEY, { cache: 'no-store' })
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (data) { if (data) paintSubCount(layer, data.value); })
      .catch(function () {});
  }

  function openSub(btn) {
    var layer = buildSubLayer();
    var standalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
    var installBtn = layer.querySelector('[data-sub-install]');
    var steps = layer.querySelector('[data-sub-steps]');
    var note = layer.querySelector('[data-sub-note]');

    if (standalone) {
      installBtn.hidden = true;
      steps.hidden = true;
      note.textContent = 'الموقع متثبت على جهازك بالفعل — الحلقات الجديدة هتلاقيها هنا أول ما تنزل.';
    } else if (deferredPrompt) {
      installBtn.hidden = false;
      steps.hidden = true;
      note.textContent = 'دوس «ثبّت الموقع» وهتلاقي أيقونته على شاشة جهازك.';
    } else {
      installBtn.hidden = true;
      steps.hidden = false;
      note.textContent = 'التثبيت بيتم من متصفح جهازك، والخطوات دي أسرع طريقة:';
    }

    if (lastSubBtn && lastSubBtn !== btn) lastSubBtn.setAttribute('aria-expanded', 'false');
    lastSubBtn = btn;
    btn.setAttribute('aria-expanded', 'true');

    layer.hidden = false;
    void layer.offsetWidth;
    layer.classList.add('is-open');
    layer.setAttribute('aria-hidden', 'false');
    countSubscriber(layer);

    setTimeout(function () {
      var first = layer.querySelector('[data-sub-install]');
      if (!first || first.hidden) first = layer.querySelector('.sub-rss a');
      if (first) first.focus();
    }, 60);
  }

  function closeSub() {
    if (!subLayer || subLayer.hidden) return;
    subLayer.classList.remove('is-open');
    subLayer.setAttribute('aria-hidden', 'true');
    setTimeout(function () {
      if (subLayer && !subLayer.classList.contains('is-open')) subLayer.hidden = true;
    }, 190);
    if (lastSubBtn) {
      lastSubBtn.setAttribute('aria-expanded', 'false');
      lastSubBtn.focus();
      lastSubBtn = null;
    }
  }

  Array.prototype.forEach.call(document.querySelectorAll('[data-sub-open]'), function (btn) {
    btn.setAttribute('aria-haspopup', 'dialog');
    btn.setAttribute('aria-expanded', 'false');
    btn.addEventListener('click', function () { openSub(btn); });
  });

})();
