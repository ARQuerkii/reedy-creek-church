document.addEventListener('DOMContentLoaded', function () {
  var dropdowns = document.querySelectorAll('.nav-dropdown');

  dropdowns.forEach(function (dropdown) {
    var trigger = dropdown.querySelector('.nav-dropdown-trigger');
    if (!trigger) return;

    trigger.addEventListener('click', function (e) {
      e.stopPropagation();
      var isOpen = dropdown.classList.toggle('open');
      trigger.setAttribute('aria-expanded', isOpen);
      dropdowns.forEach(function (other) {
        if (other !== dropdown) {
          other.classList.remove('open');
          var otherTrigger = other.querySelector('.nav-dropdown-trigger');
          if (otherTrigger) otherTrigger.setAttribute('aria-expanded', 'false');
        }
      });
    });
  });

  document.addEventListener('click', function (e) {
    dropdowns.forEach(function (dropdown) {
      if (!dropdown.contains(e.target)) {
        dropdown.classList.remove('open');
        var trigger = dropdown.querySelector('.nav-dropdown-trigger');
        if (trigger) trigger.setAttribute('aria-expanded', 'false');
      }
    });
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      dropdowns.forEach(function (dropdown) {
        dropdown.classList.remove('open');
        var trigger = dropdown.querySelector('.nav-dropdown-trigger');
        if (trigger) trigger.setAttribute('aria-expanded', 'false');
      });
    }
  });

  var hamburger = document.getElementById('navHamburgerBtn');
  var mobilePanel = document.getElementById('navMobilePanel');
  if (hamburger && mobilePanel) {
    // Build the mobile menu from the desktop nav so the two always match: dropdowns become
    // accordions, plain links stay links. (The links already in the panel are the no-script fallback.)
    var cta = mobilePanel.querySelector('.nav-mobile-cta');
    var built = document.createDocumentFragment();
    [].forEach.call(document.querySelectorAll('.nav-desktop > li'), function (li) {
      var trigger = li.querySelector('.nav-dropdown-trigger');
      if (!trigger) {
        var plain = li.querySelector('.nav-link');
        if (!plain) return;   // the desktop "Plan Your Visit" button - the panel keeps its own
        var link = plain.cloneNode(true);
        link.className = 'nav-mobile-link';
        built.appendChild(link);
        return;
      }
      var group = document.createElement('div');
      group.className = 'nav-mobile-group';
      var toggle = document.createElement('button');
      toggle.type = 'button';
      toggle.className = 'nav-mobile-link nav-mobile-toggle';
      toggle.setAttribute('aria-expanded', 'false');
      toggle.innerHTML = trigger.firstChild.nodeValue.trim() + ' <span class="caret" aria-hidden="true">▾</span>';
      var sub = document.createElement('div');
      sub.className = 'nav-mobile-sub';
      [].forEach.call(li.querySelectorAll('.nav-dropdown-item'), function (item) {
        var a = item.cloneNode(true);
        a.className = 'nav-mobile-sublink';
        // the page you're on is marked, and its group starts open
        if (a.href.split('#')[0] === location.href.split(/[?#]/)[0]) {
          a.setAttribute('aria-current', 'page');
          group.classList.add('open');
          toggle.setAttribute('aria-expanded', 'true');
        }
        sub.appendChild(a);
      });
      toggle.addEventListener('click', function () {
        var isOpen = group.classList.toggle('open');
        toggle.setAttribute('aria-expanded', isOpen);
      });
      group.appendChild(toggle);
      group.appendChild(sub);
      built.appendChild(group);
    });
    if (built.childNodes.length) {
      [].slice.call(mobilePanel.children).forEach(function (c) { if (c !== cta) c.remove(); });
      mobilePanel.insertBefore(built, cta);
    }

    hamburger.addEventListener('click', function () {
      var isOpen = mobilePanel.classList.toggle('open');
      hamburger.classList.toggle('open', isOpen);
      hamburger.setAttribute('aria-expanded', isOpen);
    });
  }

  // mobile.css balances wrapped text, but browsers only balance up to ~6 lines.
  // Longer paragraphs get 'pretty' wrapping instead, so they never end on a lone word.
  // Done in three passes - reset all, measure all, then apply - so the browser lays the page out
  // once. (Resetting and measuring each element in turn forced a full re-layout per element, which
  // froze scrolling and animations for a few seconds on a first visit, when the fonts arrive late.)
  function fitLongText() {
    var els = [].filter.call(document.querySelectorAll('p, li, figcaption, div'), function (el) {
      return [].some.call(el.childNodes, function (n) { return n.nodeType === 3 && n.textContent.trim(); });
    });
    els.forEach(function (el) { el.style.textWrap = ''; });
    var range = document.createRange();
    var tooLong = els.map(function (el) {
      var lineHeight = parseFloat(getComputedStyle(el).lineHeight) || 24;
      // measure the text itself - some elements are stretched taller than their text
      range.selectNodeContents(el);
      return range.getBoundingClientRect().height / lineHeight > 6.5;
    });
    els.forEach(function (el, i) { if (tooLong[i]) el.style.textWrap = 'pretty'; });
  }
  // Weekly bulletin sign-up: send the email straight to the church's MailerLite list and
  // say thanks on the page - but only once MailerLite confirms it. If MailerLite can't be
  // reached, fall back to posting the form normally. Without scripts it posts directly too.
  var bulletin = document.querySelector('.bulletin-form');
  if (bulletin && window.fetch && window.FormData) {
    var button = bulletin.querySelector('button');
    var buttonText = button.textContent;
    var error = document.createElement('p');
    error.setAttribute('role', 'alert');
    error.style.cssText = 'font-size:0.82rem;color:#B3261E;margin:8px 0 0;display:none;';
    button.parentNode.insertAdjacentElement('afterend', error);
    bulletin.addEventListener('submit', function (e) {
      e.preventDefault();
      button.disabled = true;
      button.textContent = 'Signing up...';
      error.style.display = 'none';
      var data = new FormData(bulletin);
      data.append('ajax', '1');
      fetch(bulletin.action, { method: 'POST', body: data })
        .then(function (res) { return res.json(); })
        .then(function (res) {
          if (res && res.success) {
            bulletin.innerHTML = '<p style="font-size:1rem;font-weight:700;color:#3D3935;margin:0 0 6px;">Thanks for signing up!</p>' +
              '<p style="font-size:0.9rem;color:#666;line-height:1.7;margin:0;">Keep an eye on your inbox - the next bulletin is on its way.</p>';
            return;
          }
          var msg = res && res.errors && res.errors.fields && res.errors.fields.email;
          error.textContent = msg && /valid/i.test(msg[0]) ? 'That email doesn\'t look quite right - can you check it?' : 'Sorry, that didn\'t go through. Please try again.';
          error.style.display = 'block';
          button.disabled = false;
          button.textContent = buttonText;
        })
        .catch(function () { bulletin.submit(); });
    });
  }

  // The site's root, relative to this page (pages in ministries/ and about/ load nav.js as ../nav.js)
  function siteBase() {
    var navScript = document.querySelector('script[src*="nav.js"]');
    return navScript ? navScript.getAttribute('src').replace(/nav\.js.*$/, '') : '';
  }

  // Contact and Plan Your Visit forms: send to Formspree in the background, then go to our own
  // thank-you page (data-thanks picks its wording). If Formspree can't be reached, post the form
  // normally instead. Without scripts the form posts directly too.
  // Spam checks people never notice: bots fill in the hidden _gotcha field or submit within a couple
  // of seconds of the page loading - those get the thank-you page but nothing is sent. Links are the
  // other spam giveaway, so a message with a link is politely sent back to be edited.
  var MIN_FILL_TIME = 3000;   // ms - a person can't read and fill in the form faster than this
  // Cloudflare Turnstile: checks visitors in the background and only shows a tick box if it's unsure.
  // Paste the Site Key from Cloudflare here (the Secret Key goes in Formspree's CAPTCHA settings).
  // Left empty, Turnstile stays off - so switch it on in Formspree only after this key is live.
  var TURNSTILE_SITE_KEY = '0x4AAAAAAGeZv8sAImg8O8Nn';
  var spreeForms = [].slice.call(document.querySelectorAll('form[action*="formspree.io"]'));
  if (TURNSTILE_SITE_KEY && spreeForms.length) {
    window.onTurnstileLoad = function () {
      spreeForms.forEach(function (form) {
        var box = document.createElement('div');
        box.className = 'cf-turnstile';
        form.querySelector('button[type="submit"]').insertAdjacentElement('beforebegin', box);
        form.turnstileId = window.turnstile.render(box, { sitekey: TURNSTILE_SITE_KEY, appearance: 'interaction-only' });
      });
    };
    var ts = document.createElement('script');
    ts.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?onload=onTurnstileLoad&render=explicit';
    ts.async = true;
    document.head.appendChild(ts);
  }
  spreeForms.forEach(function (form) {
    if (!window.fetch || !window.FormData) return;
    var openedAt = Date.now();
    var thanksUrl = siteBase() + 'thanks.html' + (form.dataset.thanks ? '?form=' + form.dataset.thanks : '');
    var button = form.querySelector('button[type="submit"]');
    var error = document.createElement('p');
    error.setAttribute('role', 'alert');
    error.style.cssText = 'font-size:0.85rem;color:#B3261E;margin:0;display:none;';
    button.insertAdjacentElement('afterend', error);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var trap = form.querySelector('[name="_gotcha"]');
      if ((trap && trap.value) || Date.now() - openedAt < MIN_FILL_TIME) {
        location.href = thanksUrl;
        return;
      }
      var text = [].map.call(form.querySelectorAll('textarea, input[type="text"]:not([name="_gotcha"])'), function (f) { return f.value; }).join(' ');
      text = text.replace(/\S+@\S+/g, '');   // an email address typed into the message is fine
      if (/https?:\/\/|www\.|\.(com|net|org|ru|xyz|info|biz)\b/i.test(text)) {
        error.textContent = 'Please take out any web links and try again - it helps us keep spam out.';
        error.style.display = 'block';
        return;
      }
      var token = form.querySelector('[name="cf-turnstile-response"]');
      if (TURNSTILE_SITE_KEY && !(token && token.value)) {
        error.textContent = 'Just a moment - we\'re checking you\'re not a robot. Please try again in a few seconds.';
        error.style.display = 'block';
        return;
      }
      var buttonHtml = button.innerHTML;
      button.disabled = true;
      button.textContent = 'Sending...';
      error.style.display = 'none';
      fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
        .then(function (res) {
          if (res.ok) {
            location.href = thanksUrl;
            return;
          }
          return res.json().catch(function () { return {}; }).then(function (body) {
            var badEmail = (body.errors || []).some(function (er) { return er.field === 'email'; });
            error.textContent = badEmail ? 'That email doesn\'t look quite right - can you check it?' : 'Sorry, that didn\'t go through. Please try again.';
            error.style.display = 'block';
            button.disabled = false;
            button.innerHTML = buttonHtml;
            if (form.turnstileId !== undefined) window.turnstile.reset(form.turnstileId);   // each check works once
          });
        })
        .catch(function () { form.submit(); });
    });
  });

  // Live stream of the Saturday service. A static site can't ask YouTube whether the channel is live,
  // so this goes by the service time: Saturdays 10:40am - 12:15pm Gold Coast time (UTC+10 all year).
  // Every page gets a "Live now" pop-up; the sermons page shows the player instead.
  // Add ?live=1 to any page address to preview it outside those times.
  var LIVE_CHANNEL = 'UCWf_sIje-5mC1kvIzzwkLqQ';
  var LIVE_ON_YOUTUBE = 'https://www.youtube.com/channel/' + LIVE_CHANNEL + '/live';
  var liveForced = /[?&]live=1\b/.test(location.search);
  function isLiveNow() {
    if (liveForced) return true;
    var gc = new Date(Date.now() + 10 * 3600e3);
    var mins = gc.getUTCHours() * 60 + gc.getUTCMinutes();
    return gc.getUTCDay() === 6 && mins >= 640 && mins < 735;
  }
  function storage(key, value) {
    try { if (value === undefined) return sessionStorage.getItem(key); sessionStorage.setItem(key, value); } catch (e) { return null; }
  }
  var liveSection = document.getElementById('live');
  var livePop = null;
  function checkLive() {
    var live = isLiveNow();
    if (liveSection) {
      // sermons page: show the player (only loaded while live, so it never shows YouTube's "offline" box)
      var player = document.getElementById('live-player');
      // the "Watch live" link at the top jumps down to the player while it's on, and to YouTube otherwise
      var link = document.getElementById('live-link');
      if (link) {
        var arrow = link.querySelector('.arw') ? '' : '→';   // keep the arrow, whether or not it's been wrapped yet
        if (live) { link.href = '#live'; link.removeAttribute('target'); link.firstChild.nodeValue = 'Watch the livestream now ' + arrow; }
        else { link.href = LIVE_ON_YOUTUBE; link.target = '_blank'; link.firstChild.nodeValue = 'Watch live on YouTube ' + arrow; }
      }
      if (live && liveSection.hidden) {
        liveSection.hidden = false;
        player.src = 'https://www.youtube.com/embed/live_stream?channel=' + LIVE_CHANNEL + '&rel=0';
        if (location.hash === '#live') {
          // the section was hidden when the browser tried to jump to it, so jump now - and again once
          // the sermon thumbnails above have loaded and pushed it further down the page
          var jump = function () { liveSection.scrollIntoView(); return scrollY; };
          var landed = jump();
          addEventListener('load', function () {
            landed = jump();
            // earlier-message thumbnails can arrive just after; re-jump unless the visitor has scrolled away
            setTimeout(function () { if (Math.abs(scrollY - landed) < 5) jump(); }, 1200);
          });
        }
      } else if (!live && !liveSection.hidden) {
        liveSection.hidden = true;
        player.removeAttribute('src');
      }
      return;
    }
    if (live && !livePop && storage('liveClosed') !== '1') {
      var base = siteBase();
      livePop = document.createElement('div');
      livePop.className = 'live-pop';
      livePop.setAttribute('role', 'status');
      livePop.innerHTML =
        '<p class="live-badge"><span class="live-dot" aria-hidden="true"></span>Live now</p>' +
        '<p class="live-title">Our Sabbath service is streaming live right now.</p>' +
        '<div class="live-actions">' +
          '<a class="live-watch" href="' + base + 'sermons.html' + (liveForced ? '?live=1' : '') + '#live">Watch Live →</a>' +
          '<a class="live-yt" href="' + LIVE_ON_YOUTUBE + '" target="_blank" rel="noopener">Open on YouTube</a>' +
        '</div>' +
        '<button type="button" class="live-close" aria-label="Close">&times;</button>';
      document.body.appendChild(livePop);
      requestAnimationFrame(function () { requestAnimationFrame(function () { livePop.classList.add('in'); }); });
      livePop.querySelector('.live-close').addEventListener('click', function () {
        storage('liveClosed', '1');
        livePop.remove();
      });
    } else if (!live && livePop) {
      livePop.remove();
      livePop = null;
    }
  }
  checkLive();
  setInterval(checkLive, 60000);   // pops up on time even if the page was opened before 10:40

  // Arrows at the end of buttons and links get their own span so they can nudge on hover
  [].forEach.call(document.querySelectorAll('a, button'), function (el) {
    var last = el.lastChild;
    if (last && last.nodeType === 3 && /→\s*$/.test(last.nodeValue)) {
      last.nodeValue = last.nodeValue.replace(/→\s*$/, '');
      var arrow = document.createElement('span');
      arrow.className = 'arw';
      arrow.setAttribute('aria-hidden', 'true');
      arrow.textContent = '→';
      el.appendChild(arrow);
    }
  });

  // Headings and cards fade up as they scroll into view, a beat apart within a row.
  // Anything already on screen when the page loads is left alone, so nothing flickers.
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduceMotion && 'IntersectionObserver' in window) {
    var revealSel = 'section h2, .ministry-card, .give-card, .hub-card, .earlier-card, .belief-card, .flow-step, .stat';
    var reveal = [].filter.call(document.querySelectorAll(revealSel), function (el) {
      return !el.closest('footer, nav, .photo-strip, .sched, body > section:first-of-type') &&
        el.getBoundingClientRect().top > window.innerHeight;
    });
    var revealObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var el = e.target;
        el.classList.add('rv-in');
        revealObs.unobserve(el);
        // once it's in, drop the stagger so hover effects respond straight away
        setTimeout(function () { el.style.transitionDelay = ''; el.classList.remove('rv', 'rv-in'); }, 1200);
      });
    }, { threshold: 0.15 });
    reveal.forEach(function (el) {
      var siblings = [].filter.call(el.parentNode.children, function (c) { return reveal.indexOf(c) > -1; });
      el.style.transitionDelay = Math.min(siblings.indexOf(el), 5) * 0.08 + 's';
      el.classList.add('rv');
      revealObs.observe(el);
    });
  }

  var fitTimer;
  window.addEventListener('resize', function () {
    clearTimeout(fitTimer);
    fitTimer = setTimeout(fitLongText, 150);
  });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitLongText);
  else fitLongText();
});
