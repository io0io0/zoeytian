/* zoeytian.com — small replacement for the WordPress/Elementor scripts.
   Runs the header, menu, animations, counters, Lottie, videos, accordion,
   project filter, image lightbox and contact form on the static site. */
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var S = function (el) { try { return JSON.parse(el.getAttribute('data-settings') || '{}'); } catch (e) { return {}; } };

  // body classes the original theme relied on
  document.body.classList.add('elementor-default', 'elementor-kit-4', 'elementor-page', 'hello-elementor-default', 'e--ua-blink');

  // 0. Elementor lazy-loads section background images; mark sections as loaded when near the screen
  var lazy = $$('.e-con.e-parent, .e-con-inner > .e-con, .elementor-section');
  if ('IntersectionObserver' in window) {
    var lio = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('e-lazyloaded'); lio.unobserve(e.target); } }); }, { rootMargin: '400px 0px' });
    lazy.forEach(function (el) { lio.observe(el); });
  } else lazy.forEach(function (el) { el.classList.add('e-lazyloaded'); });

  // 0b. background slideshows (e.g. the Projects page header)
  $$('[data-settings]').forEach(function (el) {
    var s = S(el); if (s.background_background !== 'slideshow' || !s.background_slideshow_gallery) return;
    var urls = s.background_slideshow_gallery.map(function (g) { return g.url; }).filter(Boolean); if (!urls.length) return;
    var box = document.createElement('div'); box.className = 'zt-bgshow';
    urls.forEach(function (u, i) { var d = document.createElement('div'); d.style.backgroundImage = 'url("' + u + '")'; if (i === 0) d.className = 'on'; box.appendChild(d); });
    var tr = +s.background_slideshow_transition_duration || 500; box.style.setProperty('--zt-fade', tr + 'ms');
    el.classList.add('zt-has-bgshow'); el.insertBefore(box, el.firstChild);
    if (urls.length > 1) { var i = 0, slides = box.children; setInterval(function () { slides[i].className = ''; i = (i + 1) % slides.length; slides[i].className = 'on'; }, +s.background_slideshow_slide_duration || 5000); }
  });

  // 0c. background videos (home page hero): load, autoplay muted, loop the chosen segment
  $$('[data-settings]').forEach(function (el) {
    var s = S(el); if (s.background_background !== 'video' || !s.background_video_link) return;
    var v = $('video.elementor-background-video-hosted', el); if (!v) return;
    if (window.matchMedia('(max-width: 767px)').matches && s.background_play_on_mobile !== 'yes') return;
    var start = +s.background_video_start || 0, end = +s.background_video_end || 0;
    v.muted = true; v.defaultMuted = true; v.playsInline = true; v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
    v.preload = 'auto';
    v.src = s.background_video_link + (start || end ? '#t=' + start + (end ? ',' + end : '') : '');
    v.addEventListener('loadedmetadata', function () { if (start) v.currentTime = start; });
    if (end) v.addEventListener('timeupdate', function () { if (v.currentTime >= end) { v.currentTime = start; v.play(); } });
    v.addEventListener('ended', function () { v.currentTime = start; v.play(); });
    v.addEventListener('playing', function () { v.style.opacity = 1; });
    var p = v.play(); if (p && p.catch) p.catch(function () {});
  });

  // 1. header to the very top, footer to the very bottom (full width, outside the Quartz column)
  var top = $('.zt-top'), bottom = $('.zt-bottom');
  if (top) document.body.insertBefore(top, document.body.firstChild);
  if (bottom) document.body.appendChild(bottom);

  // 1b. copyright year keeps itself current: "©2021" -> "©2021–<this year>"
  (function () {
    var y = new Date().getFullYear(), w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) { var n = w.currentNode; if (/\u00a9\s*2021(?![\u2013-]\d)/.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace(/(\u00a9\s*2021)/, y > 2021 ? '$1\u2013' + y : '$1'); }
  })();

  // 2. current page in the menu
  var path = location.pathname.replace(/\.html$/, '').replace(/\/$/, '') || '/';
  $$('.elementor-nav-menu a').forEach(function (a) {
    var h = (a.getAttribute('href') || '').replace(/\/$/, '') || '/';
    if (h === path) { a.classList.add('elementor-item-active'); if (a.parentNode) a.parentNode.classList.add('current-menu-item'); }
  });

  // 3. mobile menu toggle
  $$('.elementor-menu-toggle').forEach(function (t) {
    var w = t.closest('.elementor-widget-nav-menu');
    var stretch = function () {
      var dd = t.nextElementSibling; if (!dd || !w || !w.classList.contains('elementor-nav-menu--stretch')) return;
      dd.style.width = document.documentElement.clientWidth + 'px';
      var wr = w.getBoundingClientRect(), bar = t.closest('.elementor-location-header > .e-con, .elementor-location-header');
      dd.style.left = (-wr.left) + 'px';
      if (bar) dd.style.top = (bar.getBoundingClientRect().bottom - wr.top) + 'px';
      dd.style.setProperty('margin-top', '0', 'important');   // no gap between the bar and the menu
    };
    window.addEventListener('resize', stretch);
    var open = function () {
      stretch();
      var on = t.classList.toggle('elementor-active');
      t.setAttribute('aria-expanded', on);
      var dd = t.nextElementSibling; if (dd) dd.setAttribute('aria-hidden', !on);
    };
    t.addEventListener('click', open);
    t.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
  });

  // 4. sticky header + "shrink after scrolling" effect
  $$('[data-settings]').forEach(function (el) {
    var s = S(el); if (s.sticky !== 'top') return;
    el.classList.add('elementor-sticky', 'elementor-sticky--active');
    var off = +s.sticky_effects_offset || 0;
    var on = function () { el.classList.toggle('elementor-sticky--effects', window.scrollY > off); };
    window.addEventListener('scroll', on, { passive: true }); on();
  });

  // 5. entrance animations (fadeInDown etc.)
  var reveal = function (el) {
    var s = S(el), a = s._animation || s.animation, d = +(s._animation_delay || s.animation_delay || 0);
    setTimeout(function () { el.classList.remove('elementor-invisible'); if (a && a !== 'none') el.classList.add('animated', a); }, d);
  };
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { reveal(e.target); io.unobserve(e.target); } });
    }, { threshold: 0.01 });
    $$('.elementor-invisible').forEach(function (el) { io.observe(el); });
  } else $$('.elementor-invisible').forEach(reveal);

  // 6. counters (count up when scrolled into view)
  var count = function (el) {
    var from = +el.dataset.fromValue || 0, to = +el.dataset.toValue || 0, dur = +el.dataset.duration || 2000, delim = el.dataset.delimiter || '', t0 = null;
    var fmt = function (n) { n = Math.round(n).toString(); return delim ? n.replace(/\B(?=(\d{3})+(?!\d))/g, delim) : n; };
    var step = function (t) { if (!t0) t0 = t; var p = Math.min(1, (t - t0) / dur); el.textContent = fmt(from + (to - from) * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  };
  var cio = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { count(e.target); cio.unobserve(e.target); } });
  }, { threshold: 0.3 }) : null;
  $$('.elementor-counter-number').forEach(function (el) { cio ? cio.observe(el) : (el.textContent = el.dataset.toValue); });

  // 7. Lottie animations (the footer email icon)
  $$('.elementor-widget-lottie').forEach(function (w) {
    var s = S(w), box = $('.e-lottie__animation', w) || $('.elementor-widget-container', w);
    var url = (s.source_external_url && s.source_external_url.url) || (s.source_json && s.source_json.url) || '/static/wp/lottie-default.json';
    var go = function () {
      if (!window.lottie || !box) return;
      var an = window.lottie.loadAnimation({ container: box, renderer: s.renderer || 'svg', loop: s.loop === 'yes', autoplay: true, path: url });
      if (s.play_speed && s.play_speed.size) an.setSpeed(+s.play_speed.size);
    };
    if ('IntersectionObserver' in window) {
      var lo = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { go(); lo.disconnect(); } });
      lo.observe(w);
    } else go();
  });

  // 8. videos (YouTube / Vimeo / self-hosted)
  $$('.elementor-widget-video').forEach(function (w) {
    var s = S(w), box = $('.elementor-video', w) || $('.elementor-wrapper', w); if (!box) return;
    var m;
    if (s.youtube_url && (m = s.youtube_url.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{11})/)))
      box.innerHTML = '<iframe class="elementor-video" src="https://www.youtube-nocookie.com/embed/' + m[1] + '?rel=0' + (s.controls === 'yes' ? '' : '&controls=0') + '" title="Video" frameborder="0" allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>';
    else if (s.vimeo_url && (m = s.vimeo_url.match(/vimeo\.com\/(?:video\/)?(\d+)/)))
      box.innerHTML = '<iframe class="elementor-video-iframe" src="https://player.vimeo.com/video/' + m[1] + '" title="Video" frameborder="0" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe>';
    else if (s.hosted_url && s.hosted_url.url)
      box.outerHTML = '<video class="elementor-video" src="' + s.hosted_url.url + '" controls playsinline></video>';
  });

  // 9. accordion (Services page) — all items start closed on desktop and mobile
  $$('.elementor-accordion').forEach(function (acc) {
    var titles = $$('.elementor-tab-title', acc);
    var set = function (t, on) {
      t.classList.toggle('elementor-active', on); t.setAttribute('aria-expanded', on);
      var c = document.getElementById(t.getAttribute('aria-controls'));
      if (c) { c.classList.toggle('elementor-active', on); c.style.display = on ? 'block' : 'none'; }
    };
    titles.forEach(function (t, i) {
      set(t, false);
      t.addEventListener('click', function () { var on = !t.classList.contains('elementor-active'); titles.forEach(function (x) { set(x, false); }); set(t, on); });
    });
  });

  // 10. project grid: fixed tile ratio like the original, then the category filter
  $$('.elementor-portfolio').forEach(function (g) { g.classList.add('elementor-has-item-ratio'); });

  $$('.elementor-portfolio__filters').forEach(function (bar) {
    var wrap = bar.parentNode;
    $$('.elementor-portfolio__filter', bar).forEach(function (f) {
      var pick = function () {
        $$('.elementor-portfolio__filter', bar).forEach(function (x) { x.classList.toggle('elementor-active', x === f); });
        var id = f.getAttribute('data-filter');
        $$('.elementor-portfolio-item', wrap).forEach(function (it) {
          it.style.display = (id === '__all' || it.classList.contains('elementor-filter-' + id)) ? '' : 'none';
        });
      };
      f.addEventListener('click', pick);
      f.addEventListener('keydown', function (e) { if (e.key === 'Enter') pick(); });
    });
  });

  // 11. image lightbox (galleries)
  var links = $$('a[data-elementor-open-lightbox="yes"], .gallery-item a[href$=".jpg"], .gallery-item a[href$=".jpeg"], .gallery-item a[href$=".png"], .gallery-item a[href$=".webp"]');
  if (links.length) {
    var lb = document.createElement('div'); lb.className = 'zt-lightbox'; lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true');
    lb.innerHTML = '<button class="zt-lb-close" aria-label="Close">×</button><button class="zt-lb-prev" aria-label="Previous">‹</button><img alt=""><button class="zt-lb-next" aria-label="Next">›</button><div class="zt-lb-count"></div>';
    document.body.appendChild(lb);
    var group = [], idx = 0, img = $('img', lb);
    var show = function (i) { idx = (i + group.length) % group.length; img.src = group[idx].getAttribute('href'); $('.zt-lb-count', lb).textContent = (idx + 1) + ' / ' + group.length; };
    var close = function () { lb.classList.remove('open'); document.documentElement.style.overflow = ''; };
    links.forEach(function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        var g = a.getAttribute('data-elementor-lightbox-slideshow');
        group = g ? links.filter(function (x) { return x.getAttribute('data-elementor-lightbox-slideshow') === g; }) : [a];
        show(group.indexOf(a)); lb.classList.add('open'); lb.classList.toggle('single', group.length < 2); document.documentElement.style.overflow = 'hidden';
      });
    });
    $('.zt-lb-close', lb).onclick = close;
    $('.zt-lb-prev', lb).onclick = function () { show(idx - 1); };
    $('.zt-lb-next', lb).onclick = function () { show(idx + 1); };
    lb.addEventListener('click', function (e) { if (e.target === lb) close(); });
    document.addEventListener('keydown', function (e) {
      if (!lb.classList.contains('open')) return;
      if (e.key === 'Escape') close(); if (e.key === 'ArrowLeft') show(idx - 1); if (e.key === 'ArrowRight') show(idx + 1);
    });
  }

  // 12. contact form -> emailed to Zoey through FormSubmit (free, formsubmit.co)
  //     The very first submission triggers a one-time "activate this form" email to the inbox below.
  var FORM_TO = 'zoeytian20@gmail.com';                  // shown to visitors only if sending fails
  var FORM_ID = 'b1952fafb4dd7f4d7da1b7853d8cb885';      // FormSubmit alias for that inbox (keeps the address out of the code)
  $$('form.elementor-form').forEach(function (f) {
    var btn = $('button[type="submit"], .elementor-button', f);
    var note = function (text, ok) {
      var m = $('.zt-form-note', f) || f.appendChild(Object.assign(document.createElement('p'), { className: 'zt-form-note' }));
      m.textContent = text; m.className = 'zt-form-note ' + (ok ? 'ok' : 'err');
    };
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var data = { _subject: 'New message from zoeytian.com', _template: 'table', _captcha: 'false' }, name = '', email = '', lines = [];
      $$('.elementor-field-group', f).forEach(function (g) {
        var input = $('input, textarea, select', g), label = $('label', g); if (!input || input.type === 'hidden' || input.type === 'submit') return;
        var l = label ? label.textContent.replace('*', '').trim() : input.name, v = (input.value || '').trim();
        if (!l) { if (v) data._honey = v; return; }           // hidden spam-trap field
        data[l] = v; if (v) lines.push(l + ': ' + v);
        if (/name/i.test(l) && !name) name = v;
        if (input.type === 'email') email = v;
      });
      if (data._honey) return;                                   // filled by a bot
      if (name) data._subject = 'New message from ' + name + ' (zoeytian.com)';
      if (email) data._replyto = email;
      if (btn) { btn.disabled = true; btn.style.opacity = '.6'; }
      fetch('https://formsubmit.co/ajax/' + FORM_ID, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(data) })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || j.success === 'false' || j.success === false) throw new Error(j.message || 'send failed'); }); })
        .then(function () { f.reset(); note('Thank you! Your message has been sent. I\u2019ll be in touch soon.', true); })
        .catch(function () {
          note('Sorry, the message couldn\u2019t be sent. Your email app will open instead, or write to ' + FORM_TO + '.', false);
          location.href = 'mailto:' + FORM_TO + '?subject=' + encodeURIComponent(data._subject) + '&body=' + encodeURIComponent(lines.join('\n'));
        })
        .then(function () { if (btn) { btn.disabled = false; btn.style.opacity = ''; } });
    });
  });

  // 13. back-to-top button (appears after scrolling down)
  (function () {
    var b = document.createElement('button');
    b.className = 'zt-totop'; b.type = 'button'; b.setAttribute('aria-label', 'Back to top');
    b.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    b.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
    document.body.appendChild(b);
    var on = function () { b.classList.toggle('show', window.scrollY > Math.max(500, window.innerHeight * 0.8)); };
    window.addEventListener('scroll', on, { passive: true }); on();
  })();

  // 14. phones: footer email animation sized to a quarter of the width of the "Let's Talk, email me now >" line
  (function () {
    var w = $('.elementor-501 .elementor-element-e081d59'), p = $('.elementor-501 .elementor-element-aad64cb p');
    if (!w || !p || !p.firstChild) return;
    var fit = function () {
      if (window.innerWidth > 767) { w.style.removeProperty('width'); return; }
      var r = document.createRange(); r.selectNodeContents(p.firstChild);
      var width = Math.round(r.getBoundingClientRect().width * 0.25);  // a quarter of the width of the "Let's Talk" line
      if (width > 0) w.style.setProperty('width', width + 'px', 'important');
    };
    fit(); window.addEventListener('resize', fit);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  })();
})();
