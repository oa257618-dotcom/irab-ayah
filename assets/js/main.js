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
      var video = document.createElement('video');
      video.src = src;
      video.controls = true;
      video.autoplay = true;
      video.playsInline = true;
      video.preload = 'metadata';
      video.setAttribute('aria-label', btn.getAttribute('aria-label') || 'الحلقة');
      btn.appendChild(video);
      btn.classList.add('is-loaded');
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

})();
