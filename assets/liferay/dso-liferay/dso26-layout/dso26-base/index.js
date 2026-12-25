/* Dubai Silicon Oasis · the script of the whole site. It lives in this one fragment, which belongs to the master page.
   It loads the fonts, then GSAP, ScrollTrigger and Lenis, then starts. It does not start in the page editor. */
if (!window.__dso26) {
  window.__dso26 = true;
  var font = document.createElement('link'); font.rel = 'stylesheet';
  font.href = 'https://fonts.googleapis.com/css2?family=Barlow:wght@500;600;700&family=IBM+Plex+Mono:wght@400;500&family=Inter:wght@400;500;600&display=swap';
  document.head.appendChild(font);
  if (layoutMode === 'edit') document.documentElement.classList.add('dso-static');
  else {
    var libs = ['https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js', 'https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/ScrollTrigger.min.js', 'https://unpkg.com/lenis@1.1.18/dist/lenis.min.js'];
    var load = function (i) {
      if (i === libs.length) { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start(); return; }
      var s = document.createElement('script'); s.src = libs[i]; s.onload = function () { load(i + 1); };
      s.onerror = function () { document.documentElement.classList.add('dso-static'); }; document.head.appendChild(s);
    };
    var start = function () {
      try {
        /* ═══════════════════════════════════════════════════════════════════════════
           DSO · SITE BEHAVIOUR  (one file for every page)
           Each module looks for its own markup and does nothing when it is absent,
           so the same script runs on the home page and on every sub-page.
           Motion hooks (data-attributes) are documented in /styleguide/#motion.
           Depends on GSAP 3 + ScrollTrigger + Lenis (loaded before this file).
           ═══════════════════════════════════════════════════════════════════════════ */
        gsap.registerPlugin(ScrollTrigger);
        const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
        const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
        const $ = (s, r = document) => r.querySelector(s);
        const $$ = (s, r = document) => [...r.querySelectorAll(s)];
        const ROOT = document.documentElement.dataset.root || './';
        const isHome = !!$('#heroNav');
        const pad2 = n => String(n).padStart(2, '0');
        const navHook = {sync: null, pending: null}; /* link between the compact pill (scroll) and the search field in the bar */
        /* The bar changes width when it switches state (expanded ↔ compact ↔ search field). The width is animated from the old to the new value.
           Paddings, gaps and margins inside the bar have CSS transitions, so a measurement taken right after the class change would still see the
           old values and the bar would snap to its real width when the animation ends. Therefore: apply the change with transitions off, measure,
           put the old classes back, then apply it again with transitions on. `change` must be safe to call twice. */
        const flipWidth = (el, change) => {
          const first = el.getBoundingClientRect().width, before = el.className;
          gsap.killTweensOf(el, 'width'); gsap.set(el, {clearProps:'width'});
          el.classList.add('no-tr'); change();
          const last = el.getBoundingClientRect().width;
          el.className = before + ' no-tr'; void el.offsetWidth;
          el.classList.remove('no-tr'); void el.offsetWidth;
          change();
          if(!reduce && Math.abs(first - last) > 1) gsap.fromTo(el, {width:first}, {width:last, duration:.8, ease:'expo.out', overwrite:true, clearProps:'width'});
        };
        
        /* ─── smooth scroll ─── */
        let lenis;
        if(!reduce){
          lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
          lenis.on('scroll', ScrollTrigger.update);
          gsap.ticker.add(t => lenis.raf(t * 1000));
          gsap.ticker.lagSmoothing(0);
        }
        const scrollTo = (t, off = -90) => lenis ? lenis.scrollTo(t, {offset: off, duration: 1.4, easing: x => 1 - Math.pow(1 - x, 4)}) : t.scrollIntoView({behavior:'smooth'});
        $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
          const id = a.getAttribute('href'); if(id === '#'){ e.preventDefault(); return; }
          if(a.hasAttribute('data-dio')) return;
          let t; try{ t = $(id); }catch(_){ return; } if(!t) return;
          e.preventDefault(); closeMenu(); scrollTo(t, id === '#top' ? 0 : -90);
        }));
        
        /* ─── split headlines / scrub paragraphs ─── */
        /* Headline reveal: letter by letter, from blurred to sharp.
           splitChars keeps inline markup (em, b, br) and wraps every word (lines only break between words) and every letter.
           blurIn plays the reveal. The heading keeps its text for screen readers through aria-label. */
        const splitChars = el => {
          if(el.dataset.splitDone) return $$('.ch', el);
          const label = el.textContent.replace(/\s+/g, ' ').trim();
          const walk = node => [...node.childNodes].forEach(c => {
            if(c.nodeType === 3){
              const f = document.createDocumentFragment();
              c.textContent.split(/(\s+)/).forEach(part => {
                if(!part) return;
                if(!part.trim()){ f.appendChild(document.createTextNode(' ')); return; }
                const w = document.createElement('span'); w.className = 'word'; w.setAttribute('aria-hidden', 'true');
                [...part].forEach(ch => { const sp = document.createElement('span'); sp.className = 'ch'; sp.textContent = ch; w.appendChild(sp); });
                f.appendChild(w);
              });
              c.replaceWith(f);
            } else if(c.nodeType === 1 && c.tagName !== 'BR') walk(c);
          });
          walk(el);
          if(label && !el.querySelector('a, button')) el.setAttribute('aria-label', label);
          el.dataset.splitDone = '1';
          return $$('.ch', el);
        };
        const blurIn = (el, {delay = 0} = {}) => {
          const chars = $$('.ch', el); if(!chars.length) return;
          if(reduce){ gsap.set(chars, {opacity:1}); return; }
          const size = parseFloat(getComputedStyle(el).fontSize) || 40, blur = Math.min(22, Math.max(6, size * .2));
          gsap.killTweensOf(chars);
          gsap.fromTo(chars, {opacity:0, y:size * .08, filter:`blur(${blur}px)`}, {opacity:1, y:0, filter:'blur(0px)', duration:1.15, ease:'power3.out', delay, stagger:{each: Math.min(.034, 1.1 / chars.length)}, clearProps:'filter,transform'});
        };
        /* every section headline gets the reveal; data-nosplit opts out */
        const HEADS = $$('[data-split], main h2:not([data-nosplit])').filter(h => !h.closest('[data-nosplit], .dio, form') && !h.matches('[data-hero-title]'));
        HEADS.forEach(splitChars);
        /* figures never count up. They fade in digit by digit, from blurred to sharp, the same way headlines do. */
        const FIGS = $$('.stat b, .chip-g b, .trusted .row b, [data-count]').filter((el, i, all) => !all.some(o => o !== el && o.contains(el)) && !el.closest('.sg-demo, [data-nosplit], .dio'));
        FIGS.forEach(splitChars);
        $$('[data-scrub]').forEach(p => { const r = p.innerHTML.trim().split(/(\s+|<em>|<\/em>)/).filter(Boolean).reduce((acc, t) => { if(t === '<em>'){ acc.hl = true; return acc; } if(t === '</em>'){ acc.hl = false; return acc; } if(t.trim()) acc.out += `<span class="w${acc.hl ? ' hl' : ''}">${t}</span>`; else acc.out += ' '; return acc; }, {out:'', hl:false}); p.innerHTML = r.out; });
        
        /* ─── cursor ─── */
        const cursor = $('#cursor'), curLabel = $('#curLabel');
        const DARK = '[data-dark],.hero,.rcard,.bcard,.final,footer,.ind-stage,.fac-stage,.enq,.trusted .blue,.mnav';
        if(cursor && fine && !reduce){
          document.body.classList.add('has-cursor');
          const pos = {x: innerWidth/2, y: innerHeight/2}, tgt = {...pos};
          addEventListener('pointermove', e => {
            tgt.x = e.clientX; tgt.y = e.clientY;
            const el = e.target.closest ? e.target : document.body;
            /* the disc belongs to the labelled item itself; a button or link inside it keeps the system hand */
            const l = el.closest('a,button,summary,label,select'), d0 = el.closest('[data-cur]'), d = d0 && (!l || l === d0 || l.contains(d0)) ? d0 : null;
            cursor.classList.toggle('is-label', !!d); if(d) curLabel.textContent = d.dataset.cur;
          });
          gsap.ticker.add(() => { pos.x += (tgt.x - pos.x) * .22; pos.y += (tgt.y - pos.y) * .22; cursor.style.transform = `translate(${pos.x}px,${pos.y}px)`; });
        }
        
        /* ─── spotlight cards ─── */
        $$('[data-spot]').forEach(c => c.addEventListener('pointermove', e => { const r = c.getBoundingClientRect(); c.style.setProperty('--mx', (e.clientX - r.left) + 'px'); c.style.setProperty('--my', (e.clientY - r.top) + 'px'); }));
        
        /* ─── nav: burger, mobile accordion, touch mega menu ─── */
        const burger = $('#burger'), mnav = $('#mnav');
        function closeMenu(){ if(!mnav) return; document.body.classList.remove('menu-open'); mnav.classList.remove('on'); burger.setAttribute('aria-expanded', 'false'); lenis && !document.body.classList.contains('dio-open') && lenis.start(); }
        if(burger){
          burger.addEventListener('click', () => { const open = !mnav.classList.contains('on'); document.body.classList.toggle('menu-open', open); mnav.classList.toggle('on', open); burger.setAttribute('aria-expanded', open); open ? (lenis && lenis.stop()) : (lenis && lenis.start()); });
          $$('details', mnav).forEach(d => d.addEventListener('toggle', () => { if(d.open) $$('details', mnav).forEach(o => { if(o !== d) o.open = false; }); }));
          addEventListener('keydown', e => { if(e.key === 'Escape') closeMenu(); });
        }
        /* mega menu picture follows the hovered link: two stacked images cross-fade, the caption names the page. Leaving the links brings the panel's own teaser back. */
        $$('.dd').forEach(dd => {
          const promo = $('.promo', dd); if(!promo) return;
          const imgs = $$('img', promo), cap = $('b span', promo), kick = $('b small', promo); if(imgs.length < 2 || !cap) return;
          const def = {src: imgs[0].getAttribute('src'), cap: cap.textContent, kick: kick.textContent};
          let on = 0, cur = def.src;
          const show = (src, c, k) => {
            cap.textContent = c; kick.textContent = k; if(!src || src === cur) return; cur = src;
            const nx = imgs[on ^ 1], pv = imgs[on]; on ^= 1;
            const swap = () => { if(cur !== src) return; nx.classList.add('on'); pv.classList.remove('on'); };
            nx.onload = swap; nx.src = src; if(nx.complete && nx.naturalWidth) swap();
          };
          dd.addEventListener('mouseover', e => {
            if(e.target.closest('.promo')){ show(def.src, def.cap, def.kick); return; }
            const a = e.target.closest('a[data-pic]'); if(a) show(a.dataset.pic, a.textContent.trim() + ' →', a.dataset.kick || def.kick);
          });
          dd.addEventListener('mouseleave', () => show(def.src, def.cap, def.kick));
        });
        if(fine){ /* pointer devices: the panel stays open for a moment after the pointer leaves, so the way from the bar to the panel never closes it */
          let closeT = 0;
          $$('.mi').forEach(mi => {
            mi.addEventListener('mouseenter', () => { clearTimeout(closeT); $$('.mi.open').forEach(x => { if(x !== mi) x.classList.remove('open'); }); mi.classList.add('open'); });
            mi.addEventListener('mouseleave', () => { clearTimeout(closeT); closeT = setTimeout(() => { mi.classList.remove('open'); if(!$('.mi.open')) document.body.classList.remove('mm-in'); }, 320); });
            /* once the pointer is inside a panel (where the picture follows the links), the page behind it blurs slightly */
            const dd = $('.dd', mi); if(dd){ dd.addEventListener('mouseenter', () => document.body.classList.add('mm-in')); }
            $(':scope > a', mi).addEventListener('mouseenter', () => document.body.classList.remove('mm-in'));
          });
          document.addEventListener('keydown', e => { if(e.key === 'Escape') $$('.mi.open').forEach(x => x.classList.remove('open')); });
        }
        if(!fine){ /* touch screens wide enough for the desktop menu: first tap opens the panel, second tap follows the link */
          $$('.mi').forEach(mi => $(':scope > a', mi).addEventListener('click', e => { if(!mi.classList.contains('open')){ e.preventDefault(); $$('.mi.open').forEach(x => x.classList.remove('open')); mi.classList.add('open'); } }));
          document.addEventListener('click', e => { if(!e.target.closest('.mi')) $$('.mi.open').forEach(x => x.classList.remove('open')); });
        }
        
        /* ─── mesh canvas: on-brand "silicon" network, lightweight ─── */
        $$('canvas.mesh').forEach(c => {
          if(reduce) return;
          const ctx = c.getContext('2d'); const dpr = Math.min(devicePixelRatio, 2); let W, H, pts = [], mouse = {x:-1e4, y:-1e4}, run = true;
          function size(){ const r = c.parentElement.getBoundingClientRect(); W = c.width = r.width * dpr; H = c.height = r.height * dpr; c.style.width = r.width + 'px'; c.style.height = r.height + 'px'; const n = Math.round(Math.min(80, (r.width * r.height) / 24000)); pts = Array.from({length:n}, () => ({x:Math.random()*W, y:Math.random()*H, vx:(Math.random()-.5)*.25*dpr, vy:(Math.random()-.5)*.25*dpr, r:(Math.random()*1.4+.8)*dpr})); }
          size(); addEventListener('resize', size);
          c.parentElement.addEventListener('pointermove', e => { const r = c.getBoundingClientRect(); mouse.x = (e.clientX - r.left)*dpr; mouse.y = (e.clientY - r.top)*dpr; });
          c.parentElement.addEventListener('pointerleave', () => { mouse.x = mouse.y = -1e4; });
          ScrollTrigger.create({ trigger:c.parentElement, start:'top bottom', end:'bottom top', onToggle: s => run = s.isActive });
          const D = 150*dpr, M = 140*dpr;
          (function frame(){
            if(run){
              ctx.clearRect(0, 0, W, H);
              for(const p of pts){ p.x += p.vx; p.y += p.vy; if(p.x<0||p.x>W) p.vx*=-1; if(p.y<0||p.y>H) p.vy*=-1; const dx = p.x-mouse.x, dy = p.y-mouse.y, d = Math.hypot(dx,dy); if(d < M){ p.x += dx/d*1.2; p.y += dy/d*1.2; } }
              ctx.lineWidth = .8*dpr;
              for(let a=0;a<pts.length;a++) for(let b=a+1;b<pts.length;b++){ const dx=pts[a].x-pts[b].x, dy=pts[a].y-pts[b].y, d=dx*dx+dy*dy; if(d<D*D){ ctx.strokeStyle=`rgba(0,255,212,${(1-Math.sqrt(d)/D)*.35})`; ctx.beginPath(); ctx.moveTo(pts[a].x,pts[a].y); ctx.lineTo(pts[b].x,pts[b].y); ctx.stroke(); } }
              ctx.fillStyle='rgba(255,255,255,.9)'; for(const p of pts){ ctx.beginPath(); ctx.arc(p.x,p.y,p.r,0,Math.PI*2); ctx.fill(); }
            }
            requestAnimationFrame(frame);
          })();
        });
        
        /* ─── films with two sizes: phones get the small file (data-src-s), everything else the large one (data-src) ─── */
        $$('video[data-src]').forEach(v => { const small = matchMedia('(max-width:900px)').matches || (navigator.connection && navigator.connection.saveData); v.src = small && v.dataset.srcS ? v.dataset.srcS : v.dataset.src; });
        
        /* the cluster film further down is fetched ahead of time (after the first scroll, or a few seconds in), so it plays the moment it comes on screen */
        { const bfv = $('.bleedfilm video'); if(bfv && !reduce){ const warm = () => { if(bfv.preload === 'auto') return; bfv.preload = 'auto'; try{ bfv.load(); }catch(_){ } }; addEventListener('scroll', warm, {once:true, passive:true}); setTimeout(warm, 6000); } }
        
        /* ─── home hero slider ─── */
        const hero = (() => {
          const nav = $('#heroNav'); if(!nav) return {start(){}};
          const slides = $$('[data-slide]');
          const copy = slides.map(s => ({eye: s.dataset.eye, title: s.dataset.title, lead: s.dataset.lead}));
          let i = 0, timer = null, dur = 7000;
          /* a slide may carry a film instead of a picture: it plays once from the start, the next slide fades in as it ends */
          const films = slides.map(s => $('video', s));
          /* the pictures of the later slides are fetched once the film plays (or after 2.5 s, or at once without a film), so they do not compete with it */
          const pics = () => $$('img[data-src]', $('#heroInner')).forEach(im => { im.src = im.dataset.src; im.removeAttribute('data-src'); });
          if(films[0] && !reduce){ if(!films[0].paused && films[0].currentTime > 0) pics(); else { films[0].addEventListener('playing', pics, {once:true}); setTimeout(pics, 2500); } } else pics();
          const len = k => films[k] ? Math.round((films[k].duration || 4.8) * 1000) : dur;
          const same = (a, b) => copy[a].title === copy[b].title && copy[a].lead === copy[b].lead && copy[a].eye === copy[b].eye;
          /* a film that is already running from its start (the hero film autoplays from the markup) is left alone; otherwise it starts from the beginning */
          function play(k){ const v = films[k]; if(!v) return; if(reduce){ v.pause(); return; } if(!v.paused && !v.ended && v.currentTime < 1.5) return; try{ v.currentTime = 0; }catch(_){ } const p = v.play(); if(p && p.catch) p.catch(() => {}); }
          function arm(k){ clearTimeout(timer); const v = films[k]; if(v && v.ended && !reduce){ timer = setTimeout(() => go(k + 1), 60); return; } if(v) v.onended = () => { if(i === k) go(k + 1); }; timer = setTimeout(() => go(k + 1), len(k) + (v && !reduce ? 4000 : 0)); }
          copy.forEach((_, k) => { const b = document.createElement('button'); b.setAttribute('aria-label', `Slide ${k+1}`); b.innerHTML = '<i></i>'; b.addEventListener('click', () => go(k)); nav.appendChild(b); });
          const btns = $$('button', nav);
          const titleEl = $('#heroTitle'), leadEl = $('#heroLead'), eyeEl = $('#heroEyebrow');
          function setCopy(k){ eyeEl.textContent = copy[k].eye; leadEl.textContent = copy[k].lead; titleEl.textContent = copy[k].title; delete titleEl.dataset.splitDone; splitChars(titleEl); }
          function animateIn(){ blurIn(titleEl); if(reduce){ gsap.set([eyeEl, leadEl, $('#heroCopy .cta')], {opacity:1}); return; } gsap.fromTo([eyeEl, leadEl], {opacity:0, y:14, filter:'blur(8px)'}, {opacity:1, y:0, filter:'blur(0px)', duration:1.1, ease:'power3.out', stagger:.12, delay:.2, clearProps:'filter'}); gsap.fromTo($('#heroCopy .cta'), {opacity:0, y:18}, {opacity:1, y:0, duration:1, ease:'power3.out', delay:.45}); }
          function kb(k){ const im = $('img', slides[k]); if(im) gsap.fromTo(im, {scale:1.12}, {scale:1.0, duration: dur/1000 + 1.5, ease:'none', overwrite:true}); }
          function go(k){
            const prev = i, next = (k + copy.length) % copy.length; if(next === prev) return; i = next;
            btns.forEach((b, m) => { b.classList.toggle('on', m === i); gsap.killTweensOf($('i', b)); gsap.set($('i', b), {scaleX: m < i ? 1 : 0}); });
            gsap.to($('i', btns[i]), {scaleX:1, duration: len(i)/1000, ease:'none'});
            slides[prev].classList.remove('on'); slides[i].classList.add('on');
            /* true cross-fade: the slide that leaves stays underneath until the new one has covered it */
            gsap.killTweensOf(slides);
            slides.forEach((s, m) => { if(m !== prev && m !== i) gsap.set(s, {opacity:0, zIndex:0}); });
            gsap.set(slides[prev], {opacity:1, zIndex:0});
            gsap.fromTo(slides[i], {opacity:0, zIndex:1}, {opacity:1, duration:1.2, ease:'power2.inOut', onComplete(){ if(prev !== i) gsap.set(slides[prev], {opacity:0}); }}); kb(i); play(i);
            /* the film and the first picture share one headline: it stays put while the picture changes underneath */
            if(!same(prev, i)) gsap.to([titleEl, leadEl, eyeEl], {opacity:0, y:-10, duration:.35, ease:'power2.in', onComplete(){ setCopy(i); gsap.set([titleEl, leadEl, eyeEl], {opacity:1, y:0}); animateIn(); }});
            arm(i);
          }
          /* prime at script time so the static copy never flashes before the entrance */
          setCopy(0); gsap.set([eyeEl, leadEl, $('#heroCopy .cta')], {opacity:0});
          function start(){ btns[0].classList.add('on'); kb(0); animateIn(); gsap.to($$('.hero .chip-g'), {x:0, opacity:1, duration:1, ease:'expo.out', stagger:.1, delay:.5}); gsap.to($('i', btns[0]), {scaleX:1, duration: len(0)/1000, ease:'none'}); play(0); arm(0); }
          return {start};
        })();
        
        /* ─── District.io flight: full-screen city fly-through. Set DIO_URL to the published Framer experience to embed it instead of the native flight ─── */
        const DIO_URL = '';
        const dio = (() => {
          const root = $('#dio'); if(!root) return {show(){}, close(){}};
          const stage = $('#dioStage'), chap = $('#dioChapters'), enter = $('#dioEnter');
          const I = ROOT + 'assets/img/';
          const S = [
            {src:I+'fly-01.jpg', t:'Approach', title:'Twenty minutes from Downtown Dubai', text:'Between Dubai’s centre and Al Ain Road, with the airport, Expo City and the E311 corridor within reach.', alt:'1,800 m', pos:'25.19° N · 55.27° E', from:{scale:1.22,x:-3,y:3}, to:{scale:1.04,x:2,y:-2}},
            {src:I+'fly-02.jpg', t:'Master plan', title:'7.2 km² planned as one city', text:'Business, industry, education, residential communities and leisure, planned together on a single master plan.', alt:'1,200 m', pos:'25.12° N · 55.38° E', from:{scale:1.08,x:2,y:-2}, to:{scale:1.26,x:-2,y:2}},
            {src:I+'fly-03.jpg', t:'Headquarters', title:'The DSO headquarters campus', text:'The authority, Dtec and the central business campus around the landmark tower.', alt:'420 m', pos:'25.12° N · 55.38° E', from:{scale:1.24,x:3,y:2}, to:{scale:1.06,x:-2,y:-1}},
            {src:I+'fly-04.jpg', t:'Business district', title:'Offices, labs and light industry', text:'Office towers, R&D facilities and build-to-suit plots for companies that need more than a desk.', alt:'310 m', pos:'25.11° N · 55.37° E', from:{scale:1.06,x:-2,y:2}, to:{scale:1.22,x:3,y:-2}},
            {src:I+'fly-05.jpg', t:'Communities', title:'Where 100,000 people live and work', text:'Villas, apartments, schools and parks a short walk from the office.', alt:'520 m', pos:'25.13° N · 55.39° E', from:{scale:1.2,x:2,y:-3}, to:{scale:1.04,x:-3,y:2}},
            {src:I+'fly-06.jpg', t:'Lake district', title:'Lakes, promenades and the 15-minute city', text:'Retail, dining and leisure arranged around water, so daily life stays within fifteen minutes.', alt:'260 m', pos:'25.12° N · 55.40° E', from:{scale:1.06,x:3,y:1}, to:{scale:1.24,x:-2,y:-2}},
            {src:I+'fly-07.jpg', t:'Street level', title:'Designed for people, not only for traffic', text:'Shaded walkways, cycle paths and green boulevards link every district.', alt:'4 m', pos:'25.12° N · 55.38° E', from:{scale:1.26,x:-3,y:-2}, to:{scale:1.05,x:2,y:2}},
            {src:I+'fly-08.jpg', t:'After dark', title:'A city that keeps running', text:'Data centres, 24/7 operations and a community that does not close at six.', alt:'900 m', pos:'25.12° N · 55.38° E', from:{scale:1.05,x:2,y:2}, to:{scale:1.2,x:-3,y:-3}}
          ];
          const DUR = 7, FADE = 1.4;
          let built = false, open = false, i = -1, timer = null, loaded = 0, shots = [], busy = false, wheelAcc = 0, wheelT = 0, touchY = null;
          function build(){
            if(built) return; built = true;
            S.forEach((s, k) => {
              const d = document.createElement('div'); d.className = 'shot'; const im = new Image(); im.alt = ''; im.decoding = 'async'; d.appendChild(im); stage.insertBefore(d, stage.firstChild); shots.push(d);
              const b = document.createElement('button'); b.innerHTML = `<i></i><span>${s.t}</span>`; b.setAttribute('aria-label', `Chapter ${k+1}: ${s.t}`); b.addEventListener('click', () => go(k)); chap.appendChild(b);
            });
            /* load in order; the first two gate the entrance */
            (function next(k){ if(k >= S.length) return; const im = shots[k].querySelector('img'); im.onload = im.onerror = () => { loaded++; gsap.to('#dioBar', {scaleX: Math.min(1, loaded / 2), duration:.4, ease:'power2.out'}); if(loaded === 2 && open){ enter.classList.add('off'); go(0); } next(k+1); }; im.src = S[k].src; })(0);
            if(DIO_URL){ const f = document.createElement('iframe'); f.src = DIO_URL; f.allow = 'fullscreen; xr-spatial-tracking; accelerometer; gyroscope'; f.title = 'District.io — Dubai Silicon Oasis in 3D'; stage.appendChild(f); $('#dioFull').href = DIO_URL; $('#dioFull').hidden = false; }
          }
          function go(k){
            if(busy || !open) return; const n = (k + S.length) % S.length; if(n === i) return;
            busy = true; clearTimeout(timer); const prev = i; i = n; const s = S[i], sh = shots[i];
            root.classList.add('moved');
            $$('button', chap).forEach((b, m) => { b.classList.toggle('on', m === i); gsap.killTweensOf(b); b.style.setProperty('--p', m < i ? 1 : 0); });
            const bar = $$('button', chap)[i]; gsap.fromTo(bar, {'--p':0}, {'--p':1, duration:DUR, ease:'none'});
            gsap.killTweensOf(sh); gsap.set(sh, {zIndex:2});
            gsap.fromTo(sh, {opacity:0, scale:s.from.scale, xPercent:s.from.x, yPercent:s.from.y}, {opacity:1, duration:FADE, ease:'power2.inOut'});
            gsap.to(sh, {scale:s.to.scale, xPercent:s.to.x, yPercent:s.to.y, duration:DUR + FADE + .5, ease:'none'});
            if(prev > -1){ const ps = shots[prev]; gsap.set(ps, {zIndex:1}); gsap.to(ps, {opacity:0, duration:FADE, ease:'power2.inOut', delay:.1}); }
            $('#dioK').textContent = s.t;
            const tt = $('#dioTitle'), tx = $('#dioText');
            gsap.to([tt, tx], {opacity:0, y:-8, duration:.3, ease:'power2.in', onComplete(){ tt.textContent = s.title; tx.textContent = s.text; gsap.fromTo(tt, {yPercent:110}, {yPercent:0, duration:1, ease:'expo.out'}); gsap.fromTo([tt, tx], {opacity:0, y:12}, {opacity:1, y:0, duration:.9, ease:'power3.out', stagger:.08}); }});
            const alt = $('#dioAlt'), o = {v: parseInt(alt.textContent) || 0}; gsap.to(o, {v: parseInt(s.alt.replace(/,/g, '')), duration:1.6, ease:'power3.out', onUpdate(){ alt.textContent = Math.round(o.v).toLocaleString('en') + ' m'; }}); $('#dioPos').textContent = s.pos;
            setTimeout(() => busy = false, 700);
            timer = setTimeout(() => go(i + 1), DUR * 1000);
          }
          function onKey(e){ if(e.key === 'Escape') close(); else if(e.key === 'ArrowRight' || e.key === 'ArrowDown') go(i + 1); else if(e.key === 'ArrowLeft' || e.key === 'ArrowUp') go(i - 1); }
          function onWheel(e){ e.preventDefault(); const now = performance.now(); if(now - wheelT < 900) return; wheelAcc += e.deltaY; if(Math.abs(wheelAcc) > 40){ go(i + (wheelAcc > 0 ? 1 : -1)); wheelAcc = 0; wheelT = now; } }
          function onTS(e){ touchY = e.touches[0].clientY; } function onTE(e){ if(touchY === null) return; const d = e.changedTouches[0].clientY - touchY; touchY = null; if(Math.abs(d) > 40) go(i + (d < 0 ? 1 : -1)); }
          function show(){
            if(open) return; build(); open = true; closeMenu(); root.classList.add('on'); root.setAttribute('aria-hidden', 'false'); document.body.classList.add('dio-open'); if(lenis) lenis.stop();
            document.addEventListener('keydown', onKey); root.addEventListener('wheel', onWheel, {passive:false}); root.addEventListener('touchstart', onTS, {passive:true}); root.addEventListener('touchend', onTE);
            if(loaded >= 2){ enter.classList.add('off'); go(0); }
            $('#dioClose').focus();
            if(location.hash !== '#district') history.replaceState(null, '', '#district');
          }
          function close(){
            if(!open) return; open = false; clearTimeout(timer); root.classList.remove('on', 'moved'); root.setAttribute('aria-hidden', 'true'); document.body.classList.remove('dio-open'); if(lenis) lenis.start();
            document.removeEventListener('keydown', onKey); root.removeEventListener('wheel', onWheel); root.removeEventListener('touchstart', onTS); root.removeEventListener('touchend', onTE);
            setTimeout(() => { shots.forEach(s => { gsap.killTweensOf(s); gsap.set(s, {opacity:0}); }); i = -1; enter.classList.remove('off'); }, 750);
            if(location.hash === '#district') history.replaceState(null, '', location.pathname + location.search);
            closeMenu();
          }
          $$('[data-dio]').forEach(a => { a.addEventListener('click', e => { e.preventDefault(); show(); }); a.addEventListener('pointerenter', build, {once:true}); });
          $('#dioClose').addEventListener('click', close);
          return {show, close};
        })();
        
        /* ─── entrance: no splash anywhere. Navigation drops in, the hero copy rises word by word. ─── */
        if(isHome){
          const im = $('.hero .slide.on img');
          if(im && !im.complete && !reduce){ gsap.set(im, {opacity:0}); const show = () => gsap.to(im, {opacity:1, duration:.9, ease:'power2.out'}); im.addEventListener('load', show, {once:true}); im.addEventListener('error', show, {once:true}); }
          requestAnimationFrame(() => { $('#nav').classList.add('ready'); hero.start(); });
          if(!reduce && window.scrollY < 10) gsap.from('#heroInner', {scale:.965, duration:1.3, ease:'expo.out', clearProps:'transform'});
          addEventListener('load', () => { ScrollTrigger.refresh(); if(location.hash === '#district') dio.show(); });
        } else {
          const title = $('[data-hero-title]');
          if(title && !reduce){
            splitChars(title); blurIn(title, {delay:.12});
            gsap.fromTo($$('.crumbs, [data-hero-fade]'), {opacity:0, y:18}, {opacity:1, y:0, duration:1, ease:'power3.out', stagger:.09, delay:.3});
            gsap.fromTo($$('.phero .chip-g'), {x:30, opacity:0}, {x:0, opacity:1, duration:1, ease:'expo.out', stagger:.1, delay:.6});
            gsap.fromTo($$('.ptabs a'), {opacity:0, y:14}, {opacity:1, y:0, duration:.8, ease:'expo.out', stagger:.04, delay:.7});
            const m = $('.phero:not(.scrub) .media img, .phero:not(.scrub) .media video'); if(m) gsap.fromTo(m, {scale:1.14}, {scale:1.02, duration:7, ease:'power1.out'});
            const pi = $('.phero-inner'); if(pi && window.scrollY < 10) gsap.from(pi, {scale:.965, duration:1.3, ease:'expo.out', clearProps:'transform'});
          } else { $$('.phero .chip-g').forEach(c => { c.style.opacity = 1; c.style.transform = 'none'; }); }
          requestAnimationFrame(() => $('#nav') && $('#nav').classList.add('ready'));
          const on = $('.ptabs a.on'); if(on) on.scrollIntoView({block:'nearest', inline:'center'});
          addEventListener('load', () => { if(location.hash === '#district') dio.show(); });
        }
        
        /* ─── scroll film: the hero film is never played, its time follows the scroll position ─── */
        $$('[data-film]').forEach(sec => {
          const v = $('video', sec), chaps = $$('.chap li', sec); if(!v) return;
          if(reduce) return; /* the poster stays, the track is one screen high (CSS) */
          const src = (matchMedia('(max-width:800px)').matches && v.dataset.srcSmall) || v.dataset.src;
          let dur = 0, cur = 0, shown = -1;
          v.addEventListener('loadedmetadata', () => { dur = v.duration || 0; shown = -1; });
          /* the whole file is fetched into memory first, so seeking never waits for the network */
          fetch(src).then(r => r.ok ? r.blob() : Promise.reject()).then(b => { v.src = URL.createObjectURL(b); v.load(); }).catch(() => { v.src = src; v.load(); });
          /* phones only seek after a first play */
          const prime = () => { const pr = v.play(); if(pr) pr.then(() => v.pause()).catch(() => {}); };
          addEventListener('touchstart', prime, {once:true, passive:true});
          gsap.ticker.add(() => {
            const r = sec.getBoundingClientRect(); if(r.bottom < -200 || r.top > innerHeight) return;
            const travel = r.height - innerHeight, p = travel > 0 ? Math.max(0, Math.min(1, -r.top / travel)) : 0;
            cur += (p - cur) * .18; if(Math.abs(p - cur) < .0004) cur = p;
            sec.style.setProperty('--p', cur.toFixed(4));
            /* the copy leaves between 55% and 78%, so the last part of the film is clear */
            sec.style.setProperty('--clear', Math.max(0, Math.min(1, (cur - .55) / .23)).toFixed(3));
            let on = 0; chaps.forEach((c, i) => { if(cur >= +c.dataset.at - .001) on = i; }); chaps.forEach((c, i) => c.classList.toggle('on', i === on));
            if(dur && !v.seeking && Math.abs(cur - shown) > .002){ v.currentTime = Math.min(dur - .05, cur * dur); shown = cur; }
          });
        });
        
        /* ─── scroll-driven behaviour ─── */
        function initScroll(){
          const top = $('#top');
          /* navigation: expanded bar → compact pill (FLIP on width, CSS transitions on everything inside) */
          const navEl = $('#pill'); let compact = false;
          const setCompact = on => {
            if(navEl && navEl.classList.contains('searching')){ navHook.pending = on; return; } /* the bar is a search field right now: apply when it closes */
            if(!navEl || on === compact) return; compact = on;
            flipWidth(navEl, () => navEl.classList.toggle('compact', on));
          };
          navHook.sync = v => { compact = v; };
          const lightTop = document.body.classList.contains('nav-light') || !top;
          if(navEl && lightTop){ navEl.classList.add('compact'); compact = true; }
          else if(navEl){
            ScrollTrigger.create({ trigger:top, start:'top -70px', onEnter:() => setCompact(true), onLeaveBack:() => setCompact(false) });
            if(window.scrollY > 70){ navEl.classList.add('compact'); compact = true; }
          }
        
          /* home hero: planner bar glides up to the hero's bottom edge, image drifts */
          const dock = $('#planDock');
          if(dock){
            const setDockH = () => document.documentElement.style.setProperty('--dockH', dock.offsetHeight + 'px');
            setDockH(); new ResizeObserver(() => { setDockH(); ScrollTrigger.refresh(); }).observe(dock);
            gsap.fromTo([dock, $('.planner .wrap')], {y:() => dock.offsetHeight * .5 + 40}, {y:0, ease:'none', immediateRender:true, scrollTrigger:{ trigger:top, start:'top top', end:'+=360', scrub:.3, invalidateOnRefresh:true }});
            /* strong depth: the picture falls behind (it moves at about two thirds of the page speed), the copy runs ahead and fades, the frame steps back */
            gsap.to('.slide .media', { yPercent:30, ease:'none', scrollTrigger:{ trigger:top, start:'top top', end:'bottom top', scrub:true } });
            gsap.to('.hero-copy', { yPercent:-46, opacity:0, ease:'none', scrollTrigger:{ trigger:top, start:'top top', end:'bottom 30%', scrub:true } });
            gsap.to('.hero-chips, .hero-nav, .hero-scroll', { y:-70, opacity:0, ease:'none', scrollTrigger:{ trigger:top, start:'top top', end:'bottom 45%', scrub:true } });
            gsap.to('#heroInner', { scale:.93, ease:'none', scrollTrigger:{ trigger:top, start:'top top', end:'bottom top', scrub:true } });
          }
          /* page hero: same drift, lighter */
          const ph = $('.phero:not(.scrub)'); /* the scroll film hero stays put: its film is the movement */
          if(ph && !reduce){
            gsap.to($('.media', ph), { yPercent:26, ease:'none', scrollTrigger:{ trigger:ph, start:'top top', end:'bottom top', scrub:true } });
            gsap.to($('.phero-copy', ph), { yPercent:-30, opacity:0, ease:'none', scrollTrigger:{ trigger:ph, start:'top top', end:'bottom 25%', scrub:true } });
            const phi = $('.phero-inner', ph); if(phi) gsap.to(phi, { scale:.94, ease:'none', scrollTrigger:{ trigger:ph, start:'top top', end:'bottom top', scrub:true } });
          }
        
        
          ScrollTrigger.batch('[data-reveal]', { start:'top 88%', onEnter: els => els.forEach((el, n) => setTimeout(() => el.classList.add('in'), n*90)), once:true });
          /* stagger: children rise one after another (classes .stg / .in, see 30-components.css); the classes go once the reveal has played */
          if(!reduce) $$('[data-stagger]').forEach(g => { const kids = [...g.children]; kids.forEach((k, n) => k.style.setProperty('--i', Math.min(n, 9))); g.classList.add('stg'); ScrollTrigger.create({ trigger:g, start:'top 85%', once:true, onEnter(){ g.classList.add('in'); setTimeout(() => g.classList.remove('stg', 'in'), Math.min(kids.length, 10) * 80 + 1400); } }); });
          HEADS.forEach(h => ScrollTrigger.create({ trigger:h, start:'top 90%', once:true, onEnter(){ blurIn(h); } }));
          /* figures: digit-by-digit reveal on entering the screen; the ones in a hero wait for the hero entrance */
          FIGS.forEach(f => ScrollTrigger.create({ trigger:f, start:'top 92%', once:true, onEnter(){ blurIn(f, {delay: f.closest('.hero, .phero') ? .75 : .05}); } }));
          $$('[data-scrub]').forEach(p => gsap.to($$('.w', p), { opacity:1, ease:'none', stagger:.06, scrollTrigger:{ trigger:p, start:'top 80%', end:'bottom 45%', scrub:.4 } }));
        
          /* horizontal rail: pinned sideways travel on desktop, native swipe below 900px */
          $$('.rail-pin').forEach(pin => {
            const track = $('.rail-track', pin), bar = $('.pbar i', pin); if(!track) return;
            ScrollTrigger.matchMedia({ '(min-width: 900px)': () => {
              const dist = () => Math.max(0, track.scrollWidth - innerWidth); if(dist() < 40) return;
              const pics = reduce ? [] : $$('.rcard img', track);
              gsap.to(track, { x:() => -dist(), ease:'none', scrollTrigger:{ trigger:pin, start:'center center', end:() => '+=' + dist(), pin:true, scrub:.6, invalidateOnRefresh:true, anticipatePin:1, onUpdate(st){ if(bar) bar.style.transform = `scaleX(${st.progress})`; pics.forEach(im => { im.style.translate = ((st.progress - .5) * 15).toFixed(2) + '% 0'; }); } } });
            }});
          });
        
          /* map story: maps of growing scale on one pinned stage. Scrolling dissolves one into the next; the map that leaves pushes a
             little towards the area the next one shows. The dark gradient is a single layer and is never animated. */
          $$('[data-mapstory]').forEach(root => {
            const stage = $('.ms-stage', root), maps = $$('.ms-map', root), steps = $$('.ms-step', root), sets = $$('.ms-set', root), dots = $$('.ms-prog i', root);
            if(reduce || maps.length < 2 || !matchMedia('(min-width: 900px)').matches){ root.classList.add('ms-static'); return; }
            gsap.set(maps.slice(1), {autoAlpha:0});
            gsap.set(steps.slice(1), {autoAlpha:0, y:26});
            gsap.set(sets.slice(1), {autoAlpha:0});
            const tl = gsap.timeline({ defaults:{ease:'none'}, scrollTrigger:{ trigger:root, start:'top top', end:() => '+=' + Math.round(innerHeight * (maps.length - 1) * 1.3), pin:stage, scrub:.5, invalidateOnRefresh:true, anticipatePin:1,
              onUpdate(st){ const k = Math.round(st.progress * (maps.length - 1)); dots.forEach((d, i) => d.classList.toggle('on', i === k)); } } });
            for(let k = 1; k < maps.length; k++){
              const t = k - 1;
              tl.to($('.ms-pic', maps[k - 1]), {scale:1.1, duration:1}, t)
                .to(sets[k - 1], {autoAlpha:0, duration:.2}, t + .08)
                .to(steps[k - 1], {autoAlpha:0, y:-26, duration:.26}, t + .1)
                .to(maps[k], {autoAlpha:1, duration:.62}, t + .2)
                .to(steps[k], {autoAlpha:1, y:0, duration:.28}, t + .62)
                .to(sets[k], {autoAlpha:1, duration:.26}, t + .7);
            }
            tl.to({}, {duration:.25});
          });
        
          /* hover list: rows swap the picture in the sticky stage */
          $$('.ind').forEach(root => {
            const stage = $('.ind-stage', root), rows = $$('.ind-row', root); if(!stage || !rows.length) return;
            const cap = $('.cap b', stage);
            rows.forEach(r => { const im = new Image(); im.src = r.dataset.img; im.alt = ''; stage.insertBefore(im, stage.firstChild); r._img = im;
              /* a row may carry a film (data-video): a silent loop over its picture, playing only for the row that is on and only while the stage is on screen */
              if(r.dataset.video && !reduce){ const v = document.createElement('video'); v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'none'; v.poster = r.dataset.img; v.src = r.dataset.video; v.setAttribute('aria-hidden', 'true'); im.after(v); r._vid = v; } });
            let cur = null, seen = false;
            const films = () => rows.forEach(x => { if(!x._vid) return; if(x === cur && seen) x._vid.play().catch(() => {}); else x._vid.pause(); });
            const set = r => { cur = r; rows.forEach(x => x.classList.toggle('on', x === r)); $$('img, video', stage).forEach(x => x.classList.toggle('on', x === r._img || x === r._vid)); if(cap) cap.innerHTML = $('h3', r).innerHTML; films(); };
            set(rows[0]);
            if(rows.some(r => r._vid)) ScrollTrigger.create({ trigger:stage, start:'top 92%', end:'bottom 8%', onToggle: st => { seen = st.isActive; films(); } });
            rows.forEach(r => { r.addEventListener('pointerenter', () => set(r)); r.addEventListener('focus', () => set(r)); });
          });
        
          /* scrolling list: the row at mid-screen sets the sticky picture */
          $$('.fac').forEach(root => {
            const st = $('.fac-stage', root), rows = $$('.frow', root); if(!st || !rows.length) return;
            rows.forEach(r => { const im = new Image(); im.src = r.dataset.img; im.alt = ''; st.insertBefore(im, st.firstChild); r._img = im; });
            const set = r => { rows.forEach(x => x.classList.toggle('on', x === r)); $$('img', st).forEach(x => x.classList.toggle('on', x === r._img)); };
            set(rows[0]);
            rows.forEach(r => ScrollTrigger.create({ trigger:r, start:'top 55%', end:'bottom 55%', onEnter:() => set(r), onEnterBack:() => set(r) }));
          });
        
          /* drag strip: galleries and timelines */
          $$('.gal').forEach(gal => {
            const track = $('.track', gal), bar = $('.bar i', gal); if(!track) return;
            let x = 0, max = 0, dragging = false, sx = 0, startX = 0, moved = false;
            const measure = () => { max = Math.max(0, track.scrollWidth - gal.clientWidth); };
            const paint = (dur) => { x = Math.max(0, Math.min(max, x)); if(dur){ gsap.to(track, {x:-x, duration:dur, ease:'power3.out', overwrite:true}); if(bar) gsap.to(bar, {scaleX: max ? x/max : 1, duration:dur, ease:'power3.out', overwrite:true}); } else { gsap.set(track, {x:-x}); if(bar) gsap.set(bar, {scaleX: max ? x/max : 1}); } };
            measure(); addEventListener('resize', () => { measure(); paint(.9); }); addEventListener('load', measure);
            const nx = $('.ctrl.next', gal), pv = $('.ctrl.prev', gal);
            if(nx) nx.addEventListener('click', () => { moved = true; x += gal.clientWidth * .6; paint(.9); });
            if(pv) pv.addEventListener('click', () => { moved = true; x -= gal.clientWidth * .6; paint(.9); });
            gal.addEventListener('wheel', e => { if(Math.abs(e.deltaX) > Math.abs(e.deltaY)){ e.preventDefault(); moved = true; x += e.deltaX; paint(.9); } }, {passive:false});
            gal.addEventListener('pointerdown', e => { if(e.target.closest('.ctrl')) return; dragging = true; sx = e.clientX; startX = x; gal.setPointerCapture(e.pointerId); });
            gal.addEventListener('pointermove', e => { if(!dragging) return; moved = true; x = startX - (e.clientX - sx); paint(0); });
            const up = () => { dragging = false; paint(.9); };
            gal.addEventListener('pointerup', up); gal.addEventListener('pointercancel', up);
            ScrollTrigger.create({ trigger:gal, start:'top 85%', end:'bottom 15%', onUpdate(st){ if(dragging || moved) return; measure(); x = st.progress * Math.min(max, gal.clientWidth * .8); paint(0); } });
            if(!reduce) gsap.from(track.classList.contains('two') ? $$('.row > *', track) : [...track.children], {opacity:0, y:30, duration:1.2, ease:'expo.out', stagger:.06, scrollTrigger:{ trigger:gal, start:'top 85%', once:true }});
          });
        
          /* steps: the line fills as the row crosses the screen */
          $$('.steps').forEach(s => { const i = $('.line i', s), steps = $$('.step', s); if(!i) return;
            gsap.fromTo(i, {'--p':0}, { '--p':1, ease:'none', scrollTrigger:{ trigger:s, start:'top 78%', end:'top 30%', scrub:.5, onUpdate(st){ steps.forEach((el, n) => el.classList.toggle('in', st.progress >= (n + .15) / steps.length)); } } });
          });
        
          /* contents column: highlight the heading in view */
          $$('[data-toc]').forEach(t => { const links = $$('a[href^="#"]', t); links.forEach(a => { let h; try{ h = $(a.getAttribute('href')); }catch(_){ } if(!h) return; ScrollTrigger.create({ trigger:h, start:'top 40%', end:'bottom top', onToggle: st => { if(st.isActive) links.forEach(x => x.classList.toggle('on', x === a)); } }); }); });
        
          /* cluster film: it scrolls in as an inset box with round corners and opens to full bleed; film and type move at their own speed (strong parallax) */
          { const bf = $('.bleedfilm'); if(bf && !reduce){ const v = $('video', bf), ov = $('.bf-over', bf);
            gsap.fromTo(bf, {'--bfp':0}, {'--bfp':1, ease:'none', scrollTrigger:{trigger:bf, start:'top 96%', end:'top 10%', scrub:true}});
            gsap.fromTo(v, {yPercent:-15, scale:1.56}, {yPercent:15, scale:1.32, ease:'none', scrollTrigger:{trigger:bf, start:'top bottom', end:'bottom top', scrub:true}});
            if(ov) gsap.fromTo(ov, {y:140}, {y:-140, ease:'none', scrollTrigger:{trigger:bf, start:'top bottom', end:'bottom top', scrub:true}}); } }
          /* videos play only while visible */
          $$('video[data-autoplay]').forEach(v => ScrollTrigger.create({ trigger:v, start:'top 90%', end:'bottom 10%', onToggle: st => { if(st.isActive) v.play().catch(() => {}); else v.pause(); } }));
        
          /* ─── parallax (strong) ───
             Everything with depth moves at its own speed while it crosses the screen:
               frame()  pictures travel inside their frame (the frame clips them)
               float()  whole blocks run ahead of the page (+) or lag behind it (−)
               cols()   card grids: every column at its own speed
               grow()   large inset blocks open up as they enter
             All of it writes the individual CSS properties translate / scale, never transform, so it cannot collide with reveals (transform),
             hover states (transform) or GSAP tweens. Offsets are cleared before every ScrollTrigger refresh so measurements stay exact.
             Phones get about half the travel and no column offsets. Off with prefers-reduced-motion. */
          (function parallax(){
            if(reduce) return;
            const phone = matchMedia('(max-width:760px)').matches, K = phone ? .45 : fine ? 1 : .7;
            const SKIP = '.hero, .phero, .rail-pin, .dio, .nav, .mnav, .sg-demo, .logos, .plan-panel, .ind-stage, .fac-stage, .gal, .tabs, .bk, .io-book, [data-noparallax]';
            const items = [];
            const reg = (el, trigger, paint, range) => { if(!el || el._px) return; el._px = 1; const it = {el, paint};
              it.st = ScrollTrigger.create({ trigger, start:(range && range[0]) || 'top bottom', end:(range && range[1]) || 'bottom top', onUpdate: st => paint(st) }); items.push(it); };
            /* progress of an element that is already on screen at the top of the page starts where it stands, so nothing is displaced at rest */
            const mid = st => st.start < 0 ? -st.start / (st.end - st.start) : .5;
        
            const frame = (img, p) => { const box = img.parentElement; let ih = 0, s = 1;
              const size = () => { ih = img.offsetHeight; s = Math.max(1, 2 * p + box.clientHeight / (ih || 1) + .015); img.style.scale = s.toFixed(4); };
              reg(img, box, st => { if(!ih) size(); img.style.translate = '0 ' + ((st.progress - mid(st)) * 2 * p * ih).toFixed(1) + 'px'; }); img._size = size; };
            $$('main img').forEach(img => {
              if(img.closest(SKIP) || /\/(logos|icons)\//.test(img.getAttribute('src') || '')) return;
              const box = img.parentElement, cs = getComputedStyle(img); if(cs.objectFit !== 'cover' || getComputedStyle(box).overflow === 'visible' && getComputedStyle(box.parentElement).overflow === 'visible') return;
              if(box.clientWidth < 150 || box.clientHeight < 120) return;
              const k = parseFloat(img.dataset.parallax); frame(img, Math.min(.2, (k ? Math.max(.11, k * 1.1) : .09)) * (phone ? .6 : 1));
            });
        
            const float = (sel, amp, range) => $$(sel).forEach((el, i) => { if(el.closest(SKIP)) return; const a = (amp.length ? amp[i % amp.length] : amp) * K; if(!a) return;
              reg(el, el, st => { el.style.translate = '0 ' + ((mid(st) - st.progress) * 2 * a).toFixed(1) + 'px'; }, range); });
            float('main .head .l', 30); float('main .head .r', -16);
            float('.split .pic', 64); float('.split .copy', -26);
            float('.ihero .pic', 46);
            float('.quote .mark', 80); float('.quote blockquote', 26);
            float('.trusted .pic', 44); float('.trusted .blue', -18);
            float('.final .glass', 70);
            float('.feature', -22); float('.nlist', 34);
            float('.vid .vplay, .nextp b', 26);
            float('footer.site .top', 34);
        
            /* card grids: columns take turns running ahead and lagging behind (not on phones, not on filterable lists) */
            if(!phone) $$('.cgrid, .mgrid, .ogrid, .bento, .grid4, .people, .posts, .ctcs, .dls').forEach(g => {
              if(g.closest(SKIP) || (g.parentElement && g.parentElement.querySelector('[data-filter]'))) return;
              const kids = [...g.children], lefts = [...new Set(kids.map(k => Math.round(k.offsetLeft)))].sort((a, b) => a - b); if(lefts.length < 2) return;
              const AMP = [-18, 46, 6, 62, -10, 38];
              kids.forEach(k => { const a = AMP[lefts.indexOf(Math.round(k.offsetLeft)) % AMP.length] * K; reg(k, g, st => { k.style.translate = '0 ' + ((mid(st) - st.progress) * 2 * a).toFixed(1) + 'px'; }); });
            });
        
            /* drag strip: neighbouring columns drift against each other */
            $$('.gal .col').forEach((c, i) => $$('img', c).forEach(im => reg(im, c.closest('.gal'), st => { im.style.translate = '0 ' + ((.5 - st.progress) * 2 * (i % 2 ? 34 : -22) * K).toFixed(1) + 'px'; })));
        
            /* large inset blocks open up as they enter: a little smaller at first, full size once they are well on screen */
            const grow = (sel, from) => $$(sel).forEach(el => { if(el.closest('.sg-demo')) return; el.style.transformOrigin = '50% 0';
              reg(el, el, st => { el.style.scale = st.progress >= 1 ? '' : (from + (1 - from) * st.progress).toFixed(4); }, ['top bottom', 'top 42%']); });
            grow('.why, .final-inner, .vid, .nextp, .band', phone ? .95 : .9);
        
            /* footer wordmark rises into place while the footer comes in */
            $$('footer.site .giant').forEach(g => reg(g, g.closest('footer'), st => { g.style.translate = '0 ' + ((1 - st.progress) * 46).toFixed(1) + '%'; }, ['top bottom', 'bottom bottom']));
        
            /* watermark words slide sideways behind their section */
            $$('[data-wm]').forEach((w, i) => reg(w, w.parentElement, st => { w.style.translate = ((st.progress - .5) * (i % 2 ? -1 : 1) * 16 * K).toFixed(2) + 'vw ' + ((st.progress - .5) * 90 * K).toFixed(1) + 'px'; }));
        
            document.documentElement.classList.add('px');
            ScrollTrigger.addEventListener('refreshInit', () => items.forEach(it => { it.el.style.translate = ''; if(it.el._size) it.el._size(); else it.el.style.scale = ''; }));
            ScrollTrigger.addEventListener('refresh', () => items.forEach(it => it.paint(it.st)));
          })();
        
          /* progress line: a thin line at the top edge fills as the page is scrolled */
          const sprog = $('#sprog'); if(sprog) ScrollTrigger.create({ start:0, end:'max', onUpdate: st => { sprog.style.transform = `scaleX(${st.progress.toFixed(4)})`; } });
        
          /* scroll tones: sections carry no background of their own. The page background (--bg) glides to the tone of the section that crosses the middle of the screen.
             Tone of a section: data-bg="white|page|sand|sky", else its bg-white / bg-sand class, else the next tone of the cycle. Dark and blue blocks are inset cards and sit on the page tone. */
          (function tones(){
            const secs = [...$$('main > section'), ...$$('footer.site')]; if(secs.length < 2) return;
            const root = document.documentElement, cs = getComputedStyle(root);
            const TONE = {}; ['white', 'page', 'sand', 'sky', 'blue'].forEach(k => TONE[k] = cs.getPropertyValue('--tone-' + k).trim());
            if(!TONE.page) return;
            const CARDS = '.hero, .phero, .ihero, .why, .imagine, .final, .nextsec, .statement, .bandsec, .vidsec', CYCLE = ['page', 'sand', 'page', 'sky']; let n = 0;
            root.classList.add('tones');
            let cur = TONE.page; const p = {v:0};
            /* mode: blue sections carry white text, so they only show while the page is blue; light sections step back (fade) while it is */
            const set = k => { const to = TONE[k] || TONE.page; root.dataset.mode = k === 'blue' ? 'blue' : 'light'; if(to === cur) return; if(reduce){ cur = to; root.style.setProperty('--bg', to); return; }
              const from = getComputedStyle(root).getPropertyValue('--bg').trim() || cur, mix = gsap.utils.interpolate(from, to); cur = to; p.v = 0;
              gsap.to(p, {v:1, duration:.9, ease:'power2.out', overwrite:true, onUpdate(){ root.style.setProperty('--bg', mix(p.v)); }}); };
            secs.forEach(s => {
              const k = s.dataset.bg || (s.matches('footer.site') || s.querySelector(':scope > .wrap > .enq') ? 'blue' : s.classList.contains('bg-white') ? 'white' : s.classList.contains('bg-sand') ? 'sand' : s.matches(CARDS) ? 'page' : CYCLE[n++ % CYCLE.length]);
              s.dataset.tone = k; s.dataset.mode = k === 'blue' ? 'blue' : 'light';
              ScrollTrigger.create({ trigger:s, start:'top 64%', end:'bottom 64%', onToggle: st => { if(st.isActive) set(k); } });
            });
            /* the footer is the last stop: at the very end of the page it always wins, even on very tall screens */
            const foot = $('footer.site'); if(foot) ScrollTrigger.create({ trigger:foot, start:'bottom bottom+=2', onEnter: () => set(foot.dataset.tone) });
          })();
        
          ScrollTrigger.refresh();
        }
        /* scroll setup runs now (before the browser's load-time fragment jump) so pinned sections never shift the page later */
        initScroll();
        addEventListener('load', () => ScrollTrigger.refresh());
        
        /* ─── home planner bar ─── */
        (() => {
          const bar = $('#planBar'); if(!bar) return;
          const R = ROOT, IMG = ROOT + 'assets/img/';
          const I = {
            home:'<svg viewBox="0 0 24 24" fill="none"><path d="M3 11l9-7 9 7M5 10v10h14V10" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>',
            bed:'<svg viewBox="0 0 24 24" fill="none"><path d="M3 18V8M3 14h18v4M3 14V11a2 2 0 012-2h6v5M21 14v-2a3 3 0 00-3-3h-7" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
            school:'<svg viewBox="0 0 24 24" fill="none"><path d="M2 9l10-5 10 5-10 5-10-5zM6 11v5c0 1.5 3 3 6 3s6-1.5 6-3v-5M22 9v6" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
            heart:'<svg viewBox="0 0 24 24" fill="none"><path d="M12 20s-7-4.5-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.5-7 10-7 10z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>',
            grid:'<svg viewBox="0 0 24 24" fill="none"><rect x="3" y="3" width="7" height="7" rx="1.5" stroke="currentColor" stroke-width="1.7"/><rect x="14" y="3" width="7" height="7" rx="1.5" stroke="currentColor" stroke-width="1.7"/><rect x="3" y="14" width="7" height="7" rx="1.5" stroke="currentColor" stroke-width="1.7"/><rect x="14" y="14" width="7" height="7" rx="1.5" stroke="currentColor" stroke-width="1.7"/></svg>',
            desk:'<svg viewBox="0 0 24 24" fill="none"><rect x="3" y="4" width="18" height="12" rx="2" stroke="currentColor" stroke-width="1.7"/><path d="M8 20h8M12 16v4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
            user:'<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="8" r="4" stroke="currentColor" stroke-width="1.7"/><path d="M4 20a8 8 0 0116 0" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
            train:'<svg viewBox="0 0 24 24" fill="none"><rect x="5" y="3" width="14" height="14" rx="3" stroke="currentColor" stroke-width="1.7"/><path d="M5 10h14M9 21l1.5-3M15 21l-1.5-3M9 14h.01M15 14h.01" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
            spark:'<svg viewBox="0 0 24 24" fill="none"><path d="M12 3l2 5 5 2-5 2-2 5-2-5-5-2 5-2 2-5zM19 15l1 2 2 1-2 1-1 2-1-2-2-1 2-1 1-2z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>',
            rocket:'<svg viewBox="0 0 24 24" fill="none"><path d="M5 15c-1.5 1.5-2 5-2 5s3.5-.5 5-2M14 4c3 0 6 3 6 6-2 4-7 8-11 10l-5-5c2-4 6-9 10-11zM15 9h.01" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
            lab:'<svg viewBox="0 0 24 24" fill="none"><path d="M9 3h6M10 3v5l-5.5 9A2 2 0 006.2 20h11.6a2 2 0 001.7-3L14 8V3" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>',
            drone:'<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="3" stroke="currentColor" stroke-width="1.7"/><path d="M4 4l5 5M20 4l-5 5M4 20l5-5M20 20l-5-5M2 4h4M18 4h4M2 20h4M18 20h4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
            flag:'<svg viewBox="0 0 24 24" fill="none"><path d="M5 21V4h11l-1.5 3L16 10H5" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>',
            doc:'<svg viewBox="0 0 24 24" fill="none"><path d="M7 3h7l5 5v13H7zM14 3v5h5M9 13h6M9 17h6" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>',
            building:'<svg viewBox="0 0 24 24" fill="none"><rect x="4" y="3" width="16" height="18" rx="2" stroke="currentColor" stroke-width="1.7"/><path d="M9 7h2M13 7h2M9 11h2M13 11h2M9 15h2M13 15h2M10 21v-3h4v3" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
            chat:'<svg viewBox="0 0 24 24" fill="none"><path d="M4 5h16v11H9l-5 4V5z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>',
            cal:'<svg viewBox="0 0 24 24" fill="none"><rect x="3" y="5" width="18" height="16" rx="2" stroke="currentColor" stroke-width="1.7"/><path d="M3 10h18M8 3v4M16 3v4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
            mic:'<svg viewBox="0 0 24 24" fill="none"><rect x="9" y="3" width="6" height="11" rx="3" stroke="currentColor" stroke-width="1.7"/><path d="M5 11a7 7 0 0014 0M12 18v3" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
            pin:'<svg viewBox="0 0 24 24" fill="none"><path d="M12 21s-6-5.5-6-11a6 6 0 0112 0c0 5.5-6 11-6 11z" stroke="currentColor" stroke-width="1.7"/><circle cx="12" cy="10" r="2" stroke="currentColor" stroke-width="1.7"/></svg>',
          };
          /* Engage lists the next events; the build writes them into the page as JSON (#planEvents) */
          const EV = (() => { try { return JSON.parse($('#planEvents').textContent); } catch(e){ return []; } })();
          /* every tile now leads to a real page */
          const D = {
            live:{go:R+'living/',btn:'See homes and community',img:IMG+'dio-14.jpg',k:'Live',cap:'Homes, schools and parks, minutes apart.',title:'Live in a city built around a 15-minute walk.',tiles:[['home','Apartments & villas','Cedre and Semmer Villas, lakeside apartments and family compounds inside the city.',R+'living/communities/','Browse homes'],['bed','Short stay','Hotels and serviced apartments for a week, a month or a project.',R+'living/short-stay/','See options'],['school','Schools & healthcare','Nurseries, international schools and clinics within a 15-minute walk.',R+'living/community-life/','Explore'],['heart','Residents support','Permits, community services and the DSO residents portal.',R+'living/resident-services/','Get support']]},
            work:{go:R+'business/spaces/',btn:'Find a workspace',img:IMG+'dio-10.jpg',k:'Work',cap:'50,000+ enterprises already build here.',title:'Work where 50,000 enterprises already build the future.',tiles:[['grid','Explore companies','50,000+ enterprises across 11 clusters. Find who already builds here.',R+'about/members/directory/','Browse the directory'],['desk','Coworking at Dtec','Flexi-desks and studios in the region\'s largest tech coworking campus.',R+'business/spaces/coworking/','See spaces'],['user','Careers at DSO','Roles at the authority and at companies in the zone.',R+'about/contact/careers/','View roles'],['train','Getting here','Two airports within 25 minutes, Metro Blue Line, parking and shuttles.',R+'about/contact/location/','Plan the commute']]},
            explore:{go:R+'ecosystem/',btn:'Explore the ecosystem',img:IMG+'dio-12.jpg',k:'Explore',cap:'Plug into the innovation community.',title:'Explore the Middle East\'s growing centre of innovation and knowledge.',tiles:[['spark','Innovation community','Programmes, meet-ups and a Doers Summit host city. Plug into the network.',R+'ecosystem/','Join in'],['rocket','Startup programmes','Dtec, Oraseya Capital and accelerator cohorts from idea to Series B.',R+'ecosystem/programs/','Apply'],['lab','R&D & RIT Dubai','University labs, research partnerships and talent pipelines on campus.',R+'ecosystem/infrastructure/','Partner with us'],['drone','Pilots & testbeds','Drone corridors, robotics and autonomous mobility trials on real streets.',R+'ecosystem/infrastructure/testbeds/','Run a pilot']]},
            grow:{go:R+'planner/',btn:'Build your setup plan',img:IMG+'dio-26.jpg',k:'Grow',cap:'Licensed in days, owned 100% by you.',title:'Grow a company that is 100% yours, licensed in days.',tiles:[['flag','Set up a company','100% ownership, 0% tax on qualifying income, licensed in days.',R+'planner/','Build your plan'],['doc','Licence types','Commercial, service, industrial and dual licences compared.',R+'business/guides/licensing-company-types/','Compare'],['building','Compare offices','From one desk to a built-to-suit headquarters on your own plot.',R+'business/spaces/','See facilities'],['chat','Talk to an advisor','A setup specialist walks you through costs, visas and timelines.','#enquire','Book a call']]},
            engage:{go:R+'newsroom/events/',btn:'See all events',img:IMG+'doers-052.jpg',k:'Engage',cap:'Doers Summit at Dubai Silicon Oasis.',title:'Join the next events in Dubai Silicon Oasis.',tiles:[...EV.slice(0, 3).map(e => [{d:e.d, m:e.m}, e.t, e.w, R+e.h, e.c]), ['mic','Host an event','The Town Hall, Central Square and a convention centre for up to 500 guests.',R+'business/services/host-an-event/','Request a venue'],['pin','Plan a visit','Delegation programmes for governments and companies.',R+'about/plan-your-visit/','Request a visit'],['user','Community events','Weekly meet-ups, demo days and founder breakfasts.',R+'newsroom/events/calendar/','Event calendar']].slice(0, 4)},
          };
          const panel = $('#planPanel'), go = $('#planGo'), stage = $('#planStage'), pbtn = $('#planBtn');
          /* (the pictures of the former tiles view are no longer fetched) */
          const arrow = '<svg viewBox="0 0 16 16" fill="none"><path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
          const render = key => {
            const d = D[key]; if(go) go.setAttribute('href', d.go); if(pbtn){ pbtn.setAttribute('href', d.go); $('span', pbtn).textContent = d.btn; }
            Object.values(D).forEach(x => x._img && x._img.classList.toggle('on', x === d)); $('#planK').textContent = d.k; $('#planCap').textContent = d.cap; const tt = $('#planTitle'); tt.textContent = d.title; if(!reduce) gsap.fromTo(tt, {opacity:0, y:10}, {opacity:1, y:0, duration:.6, ease:'expo.out'});
            panel.innerHTML = d.tiles.map(([ic, t, desc, href, lk]) => `<a class="ptile" href="${href}">${typeof ic === 'object' ? `<span class="dt">${ic.d} <small>${ic.m}</small></span>` : `<span class="ic">${I[ic]}</span>`}<b>${t}</b><span>${desc}</span><span class="lk">${lk} ${arrow}</span></a>`).join('');
            $$('.ptile[href^="#"]', panel).forEach(a => a.addEventListener('click', e => { const t = $(a.getAttribute('href')); if(!t) return; e.preventDefault(); scrollTo(t); }));
            if(!reduce) gsap.fromTo($$('.ptile', panel), {opacity:0, y:14}, {opacity:1, y:0, duration:.6, ease:'expo.out', stagger:.06});
          };
          let cur = 'explore'; /* first segment of the bar: Explore, Grow, Work, Live, Engage */
          const pick = b => { if(b.dataset.seg === cur) return; cur = b.dataset.seg; $$('.seg', bar).forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-selected', x === b); }); render(cur); };
          /* ─── guided form: a click on a topic opens the questions in place of the tiles.
             Third version: built with the parts of /planner/ — numbered steps, picture tiles with a check list and a Select button,
             picture cards, option rows with an icon tile, the team slider, Back / Continue, and on the right the navy panel with the two
             sheets ("what you'll receive") and the plan that fills in line by line.
             A single answer moves on by itself; the questions that follow depend on the answers (`when`).
             NOT CONNECTED YET: the answers are collected in `lead` and shown back; set LEAD_URL to post them. ─── */
          const LEAD_URL = '';
          const I2 = {
            users:'<svg viewBox="0 0 24 24" fill="none"><circle cx="9" cy="8" r="3.2" stroke="currentColor" stroke-width="1.7"/><path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5M16 5.2a3.2 3.2 0 010 5.6M17.5 14.8c2.1.6 3.5 2.4 3.5 5.2" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
            help:'<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.7"/><path d="M9.6 9.4a2.5 2.5 0 114 2c-.9.7-1.6 1.2-1.6 2.4M12 17.2v.2" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
            code:'<svg viewBox="0 0 24 24" fill="none"><path d="M8 7l-5 5 5 5M16 7l5 5-5 5M13.5 5l-3 14" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
            swap:'<svg viewBox="0 0 24 24" fill="none"><path d="M3 8h14l-3-3M21 16H7l3 3" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
            factory:'<svg viewBox="0 0 24 24" fill="none"><path d="M3 21V10l6 4v-4l6 4V5h4v16zM7 17h2M13 17h2" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
            bolt:'<svg viewBox="0 0 24 24" fill="none"><path d="M13 2L4 14h7l-1 8 9-12h-7z" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
            look:'<svg viewBox="0 0 24 24" fill="none"><circle cx="11" cy="11" r="7" stroke="currentColor" stroke-width="1.7"/><path d="M20 20l-3.5-3.5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
            setup:'<svg viewBox="0 0 24 24" fill="none"><path d="M3 21h18M5 21V7l8-4v18M19 21V11l-6-3" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
            office:'<svg viewBox="0 0 24 24" fill="none"><rect x="4" y="3" width="16" height="18" rx="2" stroke="currentColor" stroke-width="1.9"/><path d="M9 8h.01M15 8h.01M9 12h.01M15 12h.01M9 16h.01M15 16h.01" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
          };
          const ico = k => I[k] || I2[k] || I.spark;
          const has = (a, label, title) => (a[label] || []).includes(title);
          const row = (ic, t, d) => ({ic, t, d}), pho = (img, t, d) => ({img, t, d});
          /* team size: eight tiles to tap (the slider of the planner was hard to set exactly) */
          const TEAM = { label:'Team', kind:'sizes', q:'How big is your team?', help:'This helps us recommend the right workspace.', opts:[['1','person'],['2–5','people'],['6–20','people'],['21–50','people'],['51–100','people'],['101–500','people'],['501–2,000','people'],['2,000+','people']].map(([n, u]) => ({n, u, t:n + ' ' + u})) };
          const WHEN = (q, help) => ({ label:'Timeline', kind:'rows', q, help, opts:[row('bolt','As soon as possible','Ready to start now'), row('cal','In 1 to 3 months','Planning ahead'), row('look','Just exploring','Gathering information')] });
          const SPACE = { label:'Workspace', kind:'photos', q:'Choose your workspace', help:'Each kind suits a different team size.', opts:[pho('dso-g-cowork.jpg','Coworking desk','Flexi and fixed desks at Dtec'), pho('dso-g-flex1.jpg','Private office','Fitted, for small teams'), pho('gal-lounge.jpg','Office floor','Whole floors and team suites'), pho('dio-09.jpg','Industrial unit','Light industrial and warehouses')] };
          const NEXT = ['What happens next', 'A reply from the Dubai Silicon Oasis team within two working days'];
          /* what an answer leads to: the page that fits it. The last step lists these pages before it asks for contact details. */
          const GO = {
            'Innovation community':[R+'ecosystem/','The ecosystem'], 'Startup programmes':[R+'ecosystem/programs/','Programmes for startups'], 'Research & RIT Dubai':[R+'ecosystem/infrastructure/','Research and infrastructure'], 'Pilots & testbeds':[R+'ecosystem/infrastructure/testbeds/','Testbeds'],
            'Business Setup':[R+'planner/','The full setup planner'], 'Rent an Office':[R+'business/spaces/','All workspaces'],
            'Service / IT':[R+'business/guides/licensing-company-types/','Licence types compared'], 'Commercial / Trade':[R+'business/guides/licensing-company-types/','Licence types compared'], 'Industrial':[R+'business/guides/licensing-company-types/','Licence types compared'],
            'Coworking desk':[R+'business/spaces/coworking/','Coworking at Dtec'], 'Private office':[R+'business/spaces/commercial-offices/','Commercial offices'], 'Office floor':[R+'business/spaces/commercial-offices/','Commercial offices'], 'Industrial unit':[R+'business/spaces/light-industrial/','Light industrial units'],
            'Apartment':[R+'living/communities/','Homes and communities'], 'Villa':[R+'living/communities/','Homes and communities'], 'Short stay':[R+'living/short-stay/','Short stay'], 'Not sure yet':[R+'living/','Living in the city'],
            'A workspace':[R+'business/spaces/','All workspaces'], 'Companies in the zone':[R+'about/members/directory/','Company directory'], 'A job':[R+'about/contact/careers/','Careers at DSO'], 'The way here':[R+'about/contact/location/','Getting here'], 'A family with children':[R+'living/community-life/','Schools and healthcare'],
            'Attend an event':[R+'newsroom/events/calendar/','Event calendar'], 'Host an event':[R+'business/services/host-an-event/','Host an event'], 'Plan a delegation visit':[R+'about/plan-your-visit/','Plan your visit'], 'Speak or partner':[R+'newsroom/events/','Events'],
          };
          const F = {
            explore:{ send:'Send request', plan:'Your request', last:'Result', more:[[R+'ecosystem/','The ecosystem']], ready:['Here is where to start', 'These pages match your interests. Leave your details and the right team gets in touch.'], get:NEXT, sheet:'Your<em>request</em>', steps:[
              { label:'Interest', kind:'photos', multi:true, q:'What would you like to explore?', help:'Choose one or more.', opts:[pho('doers-081.jpg','Innovation community','Programmes, meet-ups, Doers Summit'), pho('dtec-founders.jpg','Startup programmes','Dtec, Oraseya Capital, accelerators'), pho('gal-monitor.jpg','Research & RIT Dubai','Labs and research partnerships'), pho('ind-drones.jpg','Pilots & testbeds','Drones, robotics, autonomous mobility')] },
              { label:'Profile', kind:'rows', q:'Who are you?', help:'So the request reaches the right team.', opts:[row('rocket','Startup or founder'), row('building','Company or corporate team'), row('school','University or research institute'), row('flag','Investor or government body')] },
            ]},
            grow:{ send:'Request my setup plan', plan:'Your setup plan', last:'Plan', more:[[R+'business/guides/licensing-company-types/','Licence types'],[R+'business/spaces/','Compare offices']], ready:['Your setup plan is ready', 'Review it on the right. Share your details and a DSO advisor prepares your proposal.'], get:["What you'll receive", 'Your tailored proposal and the DSO Business Setup Guide'], sheet:'Your tailored<em>proposal</em>', cover:IMG + 'doc-setup-guide.jpg', link:[R+'planner/','Open the full setup planner'], steps:[
              { label:'Setup', kind:'tiles', multi:true, q:'What do you need?', help:'In DSO your office lease and trade licence are issued together.', opts:[
                { img:'dso-fx-team.jpg', tag:'Business setup', ic:'setup', t:'Business Setup', pts:['Service, commercial and industrial licences', '100% foreign ownership, full profit repatriation', 'Digital-first process, completed in days'] },
                { img:'dso-fx-office-empty.jpg', tag:'Workspace', ic:'office', t:'Rent an Office', pts:['Flexi desks, private offices and team suites', 'Licence and workspace issued together', 'Visa allocation scales with your space'] }] },
              { label:'Licence', kind:'rows', when:a => has(a, 'Setup', 'Business Setup'), q:'Choose your licence type', help:'Pick the activity family that best matches your business.', opts:[row('code','Service / IT','Consultancy, software, SaaS, AI'), row('swap','Commercial / Trade','Import, export, distribution'), row('factory','Industrial','Light manufacturing and assembly')] },
              Object.assign({}, SPACE, { when:a => has(a, 'Setup', 'Rent an Office') }),
              TEAM,
              WHEN('When do you want to launch?', 'So your advisor can prioritise and prepare the right documents.'),
            ]},
            work:{ send:'Send request', plan:'Your request', last:'Result', ready:['Here is what fits', 'Have a look. Leave your details if the team should get in touch.'], more:[[R+'about/members/directory/','Company directory'],[R+'about/contact/careers/','Careers at DSO'],[R+'about/contact/location/','Getting here']], get:NEXT, sheet:'Your<em>request</em>', steps:[
              { label:'Need', kind:'rows', q:'What are you looking for?', help:'Pick the closest match.', opts:[row('desk','A workspace','Desks, offices and industrial units'), row('grid','Companies in the zone','Who already builds here'), row('user','A job','Roles at the authority and at companies'), row('train','The way here','Airports, Metro, parking and shuttles')] },
              Object.assign({}, SPACE, { when:a => has(a, 'Need', 'A workspace') }),
              Object.assign({}, TEAM, { when:a => has(a, 'Need', 'A workspace') }),
              Object.assign({}, WHEN('When would you move in?', 'So available units can be matched to your date.'), { when:a => has(a, 'Need', 'A workspace') }),
            ]},
            live:{ send:'Request options', plan:'Your request', last:'Result', more:[[R+'living/community-life/','Schools and healthcare'],[R+'living/resident-services/','Resident services']], ready:['This is where to look', 'Have a look, then leave your details for homes that are available.'], get:NEXT, sheet:'Your<em>home</em>', steps:[
              { label:'Home', kind:'photos', q:'What are you looking for?', help:'Pick the closest match.', opts:[pho('live-apartments.jpg','Apartment','Apartments inside the city'), pho('live-cedre-villa.jpg','Villa','Cedre and Semmer Villas'), pho('live-interior.jpg','Short stay','Hotels and serviced apartments'), {ic:'help', t:'Not sure yet', d:'The team suggests options'}] },
              { label:'Household', kind:'rows', q:'Who is moving?', help:'So the right size and neighbourhood can be suggested.', opts:[row('user','Just me'), row('users','A couple'), row('heart','A family with children'), row('building','A team from my company')] },
              WHEN('When would you move?', 'So available homes can be matched to your date.'),
            ]},
            engage:{ send:'Send request', plan:'Your request', last:'Result', more:[[R+'newsroom/events/calendar/','Event calendar'],[R+'business/services/host-an-event/','Host an event'],[R+'about/plan-your-visit/','Plan a visit']], ready:['Here is how to take part', 'Have a look, then leave your details and the events team gets in touch.'], get:NEXT, sheet:'Your<em>event</em>', steps:[
              { label:'Format', kind:'photos', q:'How would you like to take part?', help:'Pick the closest match.', opts:[pho('gal-audience.jpg','Attend an event','Meet-ups, demo days, summits'), pho('doers-043.jpg','Host an event','Venues for up to 500 guests'), pho('event-dso-pavilion.jpg','Plan a delegation visit','For governments and companies'), pho('gal-speakers.jpg','Speak or partner','A talk, a workshop, a partnership')] },
              { label:'Group', kind:'rows', q:'How many people?', help:'A rough number is enough.', opts:[row('user','Just me'), row('users','Up to 20'), row('users','20 to 100'), row('building','More than 100')] },
              { label:'Timeline', kind:'rows', q:'When?', help:'A rough period is enough.', opts:[row('bolt','This month','Coming up soon'), row('cal','In the next 3 months','Planning ahead'), row('look','No date yet','Gathering information')] },
            ]},
          };
          const box = $('.plan-panel'), pf = $('#planForm'), sumEl = $('#planSum'); let fs = null;
          const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
          const AR = arrow.replace('<svg', '<svg class="arr"');
          const people = (s, n) => `${n}${n >= s.max ? '+' : ''} ${n === 1 ? 'person' : 'people'}`;
          /* answers as titles per step label; steps that do not apply to the answers given so far are skipped */
          const titles = () => { const o = {}; F[fs.key].steps.forEach(s => { const a = fs.ans[s.label]; if(a && a.length) o[s.label] = s.kind === 'slider' ? [people(s, a[0])] : a.map(k => s.opts[k].t); }); return o; };
          const active = () => { const t = titles(); return F[fs.key].steps.filter(s => !s.when || s.when(t)); };
          /* right panel: the two sheets and the plan. Built once per topic, its lines are refilled after every answer */
          const buildSum = () => { const f = F[fs.key]; sumEl.innerHTML = `<div class="pz-docs" aria-hidden="true"><div class="k"><span>${f.get[0]}</span><small>${f.get[1]}</small></div><div class="sheet prop"><div class="ph"><i></i><b>Dubai Silicon Oasis</b></div><div class="pt">${f.sheet}</div><div class="pl"></div><div class="pl s"></div><div class="rows"></div><div class="pf">PREPARED BY YOUR DSO ADVISOR</div></div><div class="sheet guide"><img src="${f.cover || D[fs.key].img}" alt=""></div></div><h3>${f.plan}</h3><div class="pz-lines"></div>`; fs.shown = {}; };
          const showSum = () => { const t = titles(), st = active(), val = s => (t[s.label] || []).join(', ');
            $('.pz-lines', sumEl).innerHTML = st.map(s => `<div class="pz-line${val(s) ? '' : ' nil'}" data-l="${s.label}"><span>${s.label}</span><b>${val(s) ? esc(val(s)) : '—'}</b></div>`).join('');
            $('.sheet .rows', sumEl).innerHTML = st.map(s => `<div class="dl"><span>${s.label}</span><b>${val(s) ? esc(val(s)) : '—'}</b></div>`).join('');
            st.forEach(s => { const v = val(s); if(v && fs.shown[s.label] !== v && !reduce) gsap.fromTo($(`.pz-line[data-l="${s.label}"] b`, sumEl), {opacity:0, y:8}, {opacity:1, y:0, duration:.5, ease:'back.out(1.6)'}); fs.shown[s.label] = v; }); };
          /* no stepper (removed 15 Dec 2026): the form is only the question, its options and Back / Continue */
          const track = () => { if(!$('.pz-body', pf)) pf.innerHTML = '<div class="pz-body"></div>'; };
          const mark = s => `<i class="pz-mark${s.multi ? ' sq' : ''}"></i>`;
          const optHTML = (s, o, k, on) => { const at = `class="pz-opt ${s.kind}${on ? ' on' : ''}" role="${s.multi ? 'checkbox' : 'radio'}" aria-checked="${on}" tabindex="0" data-k="${k}"`;
            if(s.kind === 'tiles') return `<div ${at}><span class="ph"><img src="${IMG + o.img}" alt=""><em>${o.tag}</em></span><span class="bd"><span class="ic">${ico(o.ic)}</span><b>${o.t}</b><ul>${o.pts.map(p => `<li>${p}</li>`).join('')}</ul><span class="sel"><i></i></span></span></div>`;
            if(s.kind === 'sizes') return `<div ${at}><b>${o.n}</b><small>${o.u}</small></div>`;
            if(s.kind === 'photos') return `<div ${at}>${o.img ? `<span class="ph"><img src="${IMG + o.img}" alt=""></span>` : `<span class="ph noimg"><span class="ic">${ico(o.ic)}</span></span>`}<span class="bd"><b>${o.t}</b><small>${o.d}</small></span>${mark(s)}</div>`;
            return `<div ${at}><span class="ic">${ico(o.ic)}</span><span class="tx"><b>${o.t}</b>${o.d ? `<small>${o.d}</small>` : ''}</span>${mark(s)}</div>`; };
          const back = '<button class="btn pz-ghost" type="button" data-pf="back">Back</button>';
          const draw = () => {
            track(); const f = F[fs.key], st = active(), n = fs.i, body = $('.pz-body', pf); let h;
            if(fs.done) h = `<div class="pz-done"><span class="pz-tick"></span><div><h3 class="pz-q">Thank you. Your request is with the team</h3><p class="pz-help">The Dubai Silicon Oasis team replies within two working days.</p></div></div><div class="pz-nav"><button class="btn pz-ghost" type="button" data-pf="close">Start again</button><a class="btn btn-primary" href="${D[fs.key].go}"><span>${D[fs.key].btn}</span> ${AR}</a></div>`;
            else if(n < st.length){ const s = st[n], a = fs.ans[s.label] || []; let opts;
              if(s.kind === 'slider'){ const v = a.length ? a[0] : s.start; opts = `<div class="pz-slide"><b class="num">${v}${v >= s.max ? '+' : ''}</b><input type="range" min="${s.min}" max="${s.max}" value="${v}" aria-label="${esc(s.q)}"></div><p class="pz-note">${s.note(v)}</p>`; }
              else opts = `<div class="pz-opts ${s.kind}${s.kind === 'rows' && s.opts.length > 3 ? ' two' : ''}" role="${s.multi ? 'group' : 'radiogroup'}" aria-label="${esc(s.q)}">${s.opts.map((o, k) => optHTML(s, o, k, a.includes(k))).join('')}</div>`;
              h = `<h3 class="pz-q">${s.q}</h3><p class="pz-help">${s.help}</p>${opts}<div class="pz-nav">${n ? back : (f.link ? `<a class="pz-link" href="${f.link[0]}">${f.link[1]} ${arrow}</a>` : '<span></span>')}<button class="btn btn-primary" type="button" data-pf="next"${s.kind === 'slider' || a.length ? '' : ' disabled'}>Continue ${AR}</button></div>`; }
            else { const seen = new Set(); let m = Object.values(titles()).flat().map(t => GO[t] && {t, go:GO[t]}).filter(x => x && !seen.has(x.go[0]) && seen.add(x.go[0])).slice(0, 3);
              if(fs.key === 'engage' && has(titles(), 'Format', 'Attend an event') && EV.length){ m = EV.slice(0, 3).map(e => ({t:`${e.d} ${e.m}`, go:[R + e.h, e.t]})); m.forEach(x => seen.add(x.go[0])); } /* attending: the next events themselves */
              const more = (f.more || []).filter(x => !seen.has(x[0]));
              h = `<h3 class="pz-q">${f.ready[0]}</h3><p class="pz-help">${f.ready[1]}</p>${m.length ? `<div class="pz-match">${m.map(x => `<a class="pz-m" href="${x.go[0]}" target="_blank" rel="noopener"><span><small>${esc(x.t)}</small><b>${x.go[1]}</b></span>${arrow}</a>`).join('')}</div>` : ''}${more.length ? `<p class="pz-more">Also: ${more.map(x => `<a href="${x[0]}" target="_blank" rel="noopener">${x[1]}</a>`).join('')}</p>` : ''}<form class="pz-form" novalidate><div class="pz-fr"><label><span>Full name</span><input name="name" autocomplete="name" required></label><label><span>Company</span><input name="company" autocomplete="organization"></label></div><div class="pz-fr"><label><span>Work email</span><input type="email" name="email" autocomplete="email" required></label><label><span>Phone / WhatsApp (optional)</span><input type="tel" name="phone" autocomplete="tel"></label></div><input class="pz-hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true"><div class="pz-nav">${back}<button class="btn btn-primary" type="submit">${f.send} ${AR}</button></div></form>`; }
            body.innerHTML = h;
            box.style.minHeight = ''; box.style.minHeight = Math.max(fs.minH || 0, box.offsetHeight) + 'px'; fs.minH = parseFloat(box.style.minHeight); /* between the questions of one form the card only grows, so the page below does not jump; options never stretch */
            if(!reduce){ const d = fs.dir || 1;
              gsap.fromTo($$('.pz-q, .pz-help, .pz-done, .pz-slide, .pz-note', body), {opacity:0, y:10}, {opacity:1, y:0, duration:.5, ease:'power3.out', stagger:.05, clearProps:'transform'});
              gsap.fromTo($$('.pz-opt, .pz-fr, .pz-m', body), {opacity:0, x:30 * d}, {opacity:1, x:0, duration:.6, ease:'expo.out', stagger:.06, clearProps:'transform'});
              if(fs.done) gsap.fromTo($('.pz-tick', body), {scale:.4, rotate:-30}, {scale:1, rotate:0, duration:.8, ease:'back.out(2)'}); }
            showSum(); ScrollTrigger.refresh();
          };
          /* the card is the lower half of the pill: closed at first, it opens out of the bar when a topic is hovered or clicked.
             body.plan-open joins the two shapes (square corners where they meet). `quiet` opens without scrolling to it. */
          const openForm = (key, quiet) => { const was = !!fs; gsap.killTweensOf(box); box.style.height = ''; box.style.overflow = '';
            fs = {key, i:0, ans:{}, done:false, minH:0, dir:1}; pf.innerHTML = ''; box.style.minHeight = ''; box.classList.add('asking'); document.body.classList.add('plan-open'); buildSum(); draw();
            if(!was && !reduce){ const H = box.offsetHeight; box.style.minHeight = ''; box.style.overflow = 'hidden'; gsap.fromTo(box, {height:0, opacity:0}, {height:H, opacity:1, duration:.8, ease:'expo.out', onComplete(){ box.style.height = ''; box.style.overflow = ''; if(fs){ box.style.minHeight = H + 'px'; fs.minH = H; } ScrollTrigger.refresh(); }}); }
            if(!reduce) gsap.fromTo($$('.sheet', sumEl), {y:40, opacity:0}, {y:0, opacity:1, duration:.9, ease:'expo.out', stagger:.12, delay: was ? 0 : .2, clearProps:'transform'});
            if(quiet) return; const r = $('#plan').getBoundingClientRect(); if(r.top < 110 || r.top > innerHeight * .42) scrollTo($('#plan'), innerWidth > 1100 ? -152 : -112); }; /* #plan, not the card: the card is still gliding up while the hero is on screen */
          const closeForm = () => openForm(fs ? fs.key : cur, true); /* "Start again" after the thank-you */
          addEventListener('resize', () => { if(fs){ fs.minH = 0; box.style.minHeight = ''; } }); /* a height kept from another window size must not survive */
          const step = d => { fs.i = Math.max(0, fs.i + d); fs.dir = d; draw(); };
          const choose = o => { const at = fs.i, s = active()[at], k = +o.dataset.k, a = fs.ans[s.label] || []; fs.ans[s.label] = s.multi ? (a.includes(k) ? a.filter(x => x !== k) : [...a, k].sort()) : [k];
            $$('.pz-opt', pf).forEach(x => { const on = fs.ans[s.label].includes(+x.dataset.k); x.classList.toggle('on', on); x.setAttribute('aria-checked', on); }); const nx = $('[data-pf=next]', pf); if(nx) nx.disabled = !fs.ans[s.label].length;
            track(); showSum();
            if(!s.multi) setTimeout(() => { if(fs && !fs.done && fs.i === at && active()[at] === s) step(1); }, 340); }; /* one answer: move on by itself */
          pf.addEventListener('click', e => {
            if(!fs) return; const o = e.target.closest('.pz-opt'), b = e.target.closest('[data-pf]');
            if(o){ choose(o); return; }
            if(!b) return; const act = b.dataset.pf;
            if(act === 'close') closeForm(); else if(act === 'back') step(-1);
            else if(act === 'next'){ const s = active()[fs.i]; if(s.kind === 'slider') fs.ans[s.label] = [+$('.pz-slide input', pf).value]; if((fs.ans[s.label] || []).length) step(1); }
          });
          pf.addEventListener('keydown', e => { const o = e.target.closest && e.target.closest('.pz-opt'); if(fs && o && (e.key === 'Enter' || e.key === ' ')){ e.preventDefault(); choose(o); } });
          pf.addEventListener('input', e => { if(!fs || !e.target.matches('.pz-slide input')) return; const s = active()[fs.i], v = +e.target.value; $('.pz-slide .num', pf).textContent = v + (v >= s.max ? '+' : ''); $('.pz-note', pf).textContent = s.note(v); fs.ans[s.label] = [v]; showSum(); });
          pf.addEventListener('submit', e => { e.preventDefault(); if(!fs) return; const fm = e.target; let ok = true;
            $$('input[required]', fm).forEach(i => { const bad = !i.value.trim() || (i.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(i.value.trim())); i.classList.toggle('bad', bad); if(bad && ok){ i.focus(); ok = false; } });
            if(!ok) return;
            const t = titles(), lead = { topic:D[fs.key].k, source:'Home planner bar', page:location.pathname }; active().forEach(s => { lead[s.label.toLowerCase()] = (t[s.label] || []).join(', '); }); ['name', 'company', 'email', 'phone'].forEach(k => { lead[k] = fm.elements[k].value.trim(); });
            if(LEAD_URL && !fm.elements.website.value) fetch(LEAD_URL, {method:'POST', mode:'no-cors', body:new URLSearchParams(lead)}).catch(() => {});
            (window.dataLayer = window.dataLayer || []).push({event:'dso_home_lead', topic:lead.topic});
            fs.done = true; fs.dir = 1; draw(); });
          /* hover opens a topic (mouse only, after a short rest on it) as long as nothing has been answered; a click always opens it and brings it into view */
          let hov = null; const busy = () => fs && (fs.done || Object.values(fs.ans).some(a => a && a.length));
          $$('.seg', bar).forEach(b => {
            b.addEventListener('pointerenter', e => { if(e.pointerType !== 'mouse') return; clearTimeout(hov); hov = setTimeout(() => { if((fs && fs.key === b.dataset.seg) || busy()) return; pick(b); openForm(b.dataset.seg, true); }, 130); });
            b.addEventListener('pointerleave', () => clearTimeout(hov));
            b.addEventListener('click', () => { clearTimeout(hov); if(fs && fs.key === b.dataset.seg && !fs.done){ scrollTo($('#plan'), innerWidth > 1100 ? -152 : -112); return; } pick(b); openForm(b.dataset.seg); }); });
          /* every "Inquire" link of the page leads to the form: open it if it is still closed */
          $$('a[href$="#enquire"]').forEach(a => a.addEventListener('click', () => { if(!fs) openForm(cur, true); }));
          if(location.hash === '#enquire') openForm(cur, true);
          if(go) go.addEventListener('click', e => { e.preventDefault(); openForm(cur); });
          render('explore');
        })();
        
        /* ─── tabs ─── */
        $$('.tabs').forEach(tabs => { const btns = $$('nav button', tabs), panels = $$('.panel', tabs);
          btns.forEach(b => b.addEventListener('click', () => { const k = +b.dataset.tab; btns.forEach(x => x.classList.toggle('on', x === b)); panels.forEach((p, n) => p.classList.toggle('on', n === k)); if(!reduce) gsap.fromTo([...$('.tx', panels[k]).children, $('.pic', panels[k])], {opacity:0, y:14}, {opacity:1, y:0, duration:.7, ease:'expo.out', stagger:.06}); ScrollTrigger.refresh(); }));
        });
        
        /* ─── inquiry block: topic → form → thank you ─── */
        $$('.enq').forEach(enq => { const opts = $('.opts', enq), form = $('form.form', enq); if(!opts || !form) return; const topic = $('input[name=topic]', form), ok = $('.ok', form), back = $('.back', form);
          $$('.opt', opts).forEach(b => b.addEventListener('click', () => { topic.value = b.dataset.topic; opts.style.display = 'none'; form.classList.add('on'); gsap.fromTo(form.children, {opacity:0, y:12}, {opacity:1, y:0, duration:.6, ease:'expo.out', stagger:.05}); $('input[name=name]', form).focus({preventScroll:true}); ScrollTrigger.refresh(); }));
          if(back) back.addEventListener('click', () => { form.classList.remove('on'); opts.style.display = ''; gsap.fromTo(opts.children, {opacity:0, y:12}, {opacity:1, y:0, duration:.6, ease:'expo.out', stagger:.05}); ScrollTrigger.refresh(); });
          form.addEventListener('submit', e => { e.preventDefault(); const name = $('input[name=name]', form), email = $('input[name=email]', form); if(!name.value.trim() || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.value)){ gsap.fromTo(form, {x:-6}, {x:0, duration:.5, ease:'elastic.out(1,.3)'}); (name.value.trim() ? email : name).focus(); return; } /* no backend yet */ $$('.row, textarea, .foot', form).forEach(el => el.style.display = 'none'); ok.style.display = 'block'; });
        });
        
        /* ─── form cards (newsletter, visit request, venue request…): validate, then thank-you state. No backend yet. ─── */
        $$('form[data-form]').forEach(form => form.addEventListener('submit', e => { e.preventDefault(); let bad = null;
          $$('[required]', form).forEach(f => { const v = f.value.trim(), okv = f.type === 'email' ? /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v) : !!v; f.closest('.fld').classList.toggle('err', !okv); if(!okv && !bad) bad = f; });
          if(bad){ gsap.fromTo(form, {x:-6}, {x:0, duration:.5, ease:'elastic.out(1,.3)'}); bad.focus(); return; }
          $$('.fld, .foot', form).forEach(el => el.style.display = 'none'); $('.ok', form).style.display = 'block'; ScrollTrigger.refresh();
        }));
        
        /* ─── faq: one answer open per accordion; answers glide open and closed ───
           The native <details> toggle jumps, so the height is animated here. The layout refresh (ScrollTrigger) runs once after the motion, not during it. */
        $$('.acc').forEach(acc => {
          const items = $$('details', acc); let t = 0;
          const settle = () => { clearTimeout(t); t = setTimeout(() => ScrollTrigger.refresh(), 120); };
          if(reduce){ items.forEach(d => d.addEventListener('toggle', () => { if(d.open) items.forEach(o => { if(o !== d) o.open = false; }); settle(); })); return; }
          const shut = d => {
            if(!d.open || d._busy === 'close') return; d._busy = 'close'; d.classList.add('closing');
            gsap.killTweensOf(d);
            gsap.fromTo(d, {height:d.offsetHeight}, {height:$('summary', d).offsetHeight, duration:.5, ease:'power3.inOut', onComplete(){ d.open = false; d.classList.remove('closing'); d._busy = 0; gsap.set(d, {clearProps:'height'}); settle(); }});
          };
          const show = d => {
            gsap.killTweensOf(d); d.classList.remove('closing'); d._busy = 'open';
            const from = d.offsetHeight; d.open = true; gsap.set(d, {height:'auto'}); const to = d.offsetHeight;
            gsap.fromTo(d, {height:from}, {height:to, duration:.6, ease:'power3.out', onComplete(){ d._busy = 0; gsap.set(d, {clearProps:'height'}); settle(); }});
            const a = $('.a', d); if(a) gsap.fromTo(a, {opacity:0, y:10}, {opacity:1, y:0, duration:.5, ease:'power2.out', delay:.1, clearProps:'transform,opacity'});
            items.forEach(o => { if(o !== d) shut(o); });
          };
          items.forEach(d => $('summary', d).addEventListener('click', e => { e.preventDefault(); (d.open && d._busy !== 'close') ? shut(d) : show(d); }));
        });
        
        /* ─── filter chips for listings and event rows ─── */
        $$('[data-filter]').forEach(f => { const scope = f.parentElement, items = $$('[data-k]', scope), empty = $('.empty', scope);
          $$('button', f).forEach(b => b.addEventListener('click', () => { $$('button', f).forEach(x => x.classList.toggle('on', x === b)); const k = b.dataset.f; let n = 0; items.forEach(it => { const show = k === '*' || it.dataset.k === k; it.hidden = !show; if(show) n++; }); if(empty) empty.hidden = n > 0; if(!reduce) gsap.fromTo(items.filter(i => !i.hidden), {opacity:0, y:16}, {opacity:1, y:0, duration:.6, ease:'expo.out', stagger:.04}); ScrollTrigger.refresh(); }));
        });
        
        /* ─── directory: type to filter, chips narrow by sector ─── */
        $$('[data-dir]').forEach(d => { const q = $('input', d), rows = $$('.drow', d), empty = $('.empty', d); let k = '*';
          const run = () => { const s = q.value.trim().toLowerCase(); let n = 0; rows.forEach(r => { const show = (k === '*' || r.dataset.k === k) && (!s || r.dataset.n.includes(s)); r.hidden = !show; if(show) n++; }); empty.hidden = n > 0; };
          q.addEventListener('input', run); $$('.filters button', d).forEach(b => b.addEventListener('click', () => { $$('.filters button', d).forEach(x => x.classList.toggle('on', x === b)); k = b.dataset.f; run(); }));
        });
        
        /* ─── site search ─── */
        /* One scorer for the bar and for the search page. Index: search.json, built at deploy time (t title, d description, k page text, u path, s section). */
        const escH = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
        /* spelling variants count as the same word: co-working = coworking, license = licence, set up = setup */
        const searchNorm = v => v.toLowerCase().replace(/[-\u2010\u2011\u2013]/g, '').replace(/licens/g, 'licenc').replace(/\bset up\b/g, 'setup');
        /* longer words are cut back to their stem, so licence also finds licensing and offices finds office */
        const searchTerms = v => searchNorm(v).split(/\s+/).filter(t => t.length > 1).map(t => t.length > 4 ? t.replace(/(ing|es|e|s)$/, '') : t);
        const searchHits = (idx, terms) => terms.length ? idx.map(p => { const t = searchNorm(p.t), d = searchNorm(p.d + ' ' + p.k); let s = 0;
          for(const w of terms){ if(t.includes(w)) s += t.startsWith(w) || t.includes(' ' + w) ? 8 : 6; else if(d.includes(w)) s += 2; else { s = 0; break; } }
          return {p, s: s ? s - p.u.split('/').length * .1 : 0}; }).filter(h => h.s).sort((a, b) => b.s - a.s) : [];
        const ARROW = '<svg viewBox="0 0 16 16" fill="none"><path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
        
        /* ─── search in the bar ───
           The search icon turns the whole bar into a search field, the page behind it blurs and results appear under the bar while typing.
           Keys: / or Cmd/Ctrl+K open · arrows move · Enter opens · Esc closes. Without JavaScript the icon simply opens /search/. */
        const sitesearch = (() => {
          const pill = $('#pill'), form = $('#nsearch'), btn = $('#nsbtn'), out = $('#nsres'); if(!pill || !form || !btn || !out) return {close(){}};
          const q = $('input', form), parts = () => $$(':scope > .brand, :scope > .menu, :scope > .right', pill);
          const POPULAR = ['Company setup', 'Coworking', 'Licence', 'Visa', 'Offices', 'Events', 'Drones', 'Careers'];
          const SECTIONS = $$('.mi', pill).map(mi => { const a = $(':scope > a', mi), b = $('.dd-head b', mi), sp = $('.dd-head span', mi); return {u: a.getAttribute('href'), t: b ? b.textContent : a.textContent.trim(), d: sp ? sp.textContent : '', s: 'Section'}; });
          let idx = null, wait = null, open = false, was = false, sel = -1;
          const load = () => wait || (wait = fetch(ROOT + 'search.json').then(r => r.json()).then(j => { idx = j; }).catch(() => { idx = []; }));
          const rows = () => $$('a.r, a.all', out);
          const mark = (rs, n) => { sel = n; rs.forEach((r, k) => r.classList.toggle('on', k === n)); if(rs[n]) rs[n].scrollIntoView({block:'nearest'}); };
          const hl = (text, terms) => { let h = escH(text); if(terms.length) h = h.replace(new RegExp('(' + terms.map(t => [...t].map(c => escH(c).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('[-\u2011 ]?')).join('|') + ')', 'gi'), '<mark>$1</mark>'); return h; };
          const row = (p, terms, abs) => `<a class="r" href="${abs ? p.u : ROOT + p.u}"><span class="k">${escH(p.s)}</span><div><b>${hl(p.t, terms)}</b>${p.d ? `<p>${escH(p.d)}</p>` : ''}</div><span class="arr">${ARROW}</span></a>`;
          const render = () => {
            const v = q.value.trim(), terms = searchTerms(v);
            if(!terms.length){
              out.innerHTML = `<div class="lab"><span>Popular searches</span></div><div class="chips">${POPULAR.map(t => `<button type="button">${t}</button>`).join('')}</div><div class="lab"><span>Sections</span></div>${SECTIONS.map(p => row(p, [], true)).join('')}`;
              sel = -1; return;
            }
            if(!idx){ out.innerHTML = '<p class="none">Searching…</p>'; return; }
            const hits = searchHits(idx, terms), show = hits.slice(0, 8);
            out.innerHTML = hits.length
              ? `<div class="lab"><span>${hits.length} result${hits.length > 1 ? 's' : ''}</span><span>↑ ↓ to move · Enter to open</span></div>${show.map(h => row(h.p, terms)).join('')}${hits.length > show.length ? `<a class="all" href="${ROOT}search/?q=${encodeURIComponent(v)}"><span>See all ${hits.length} results</span>${ARROW.replace('<svg', '<svg width="16" height="16"')}</a>` : ''}`
              : `<p class="none">Nothing found for “${escH(v)}”. Try a broader word, or <a href="${ROOT}about/contact/">ask the team directly</a>.</p>`;
            out.scrollTop = 0; mark(rows(), hits.length ? 0 : -1);
          };
          /* the bar changes width like the compact pill does: measure, switch class, animate the difference */
          const flip = change => flipWidth(pill, change);
          function show(){
            if(open) return; open = true; closeMenu(); $$('.mi.open').forEach(x => x.classList.remove('open'));
            was = pill.classList.contains('compact'); navHook.pending = null;
            flip(() => pill.classList.add('compact', 'searching'));
            document.body.classList.add('search-open'); btn.setAttribute('aria-expanded', 'true'); if(lenis) lenis.stop();
            gsap.to(parts(), {autoAlpha:0, duration:.18, overwrite:true});
            q.value = ''; render(); load().then(() => { if(open) render(); });
            q.tabIndex = 0; $('#nsx').tabIndex = 0; q.focus({preventScroll:true});
          }
          function hide(refocus){
            if(!open) return; open = false;
            const to = navHook.pending === null ? was : navHook.pending; navHook.pending = null;
            flip(() => { pill.classList.remove('searching'); pill.classList.toggle('compact', to); if(navHook.sync) navHook.sync(to); });
            document.body.classList.remove('search-open'); btn.setAttribute('aria-expanded', 'false');
            if(lenis && !document.body.classList.contains('dio-open')) lenis.start();
            gsap.to(parts(), {autoAlpha:1, duration:.45, delay:.14, overwrite:true, clearProps:'opacity,visibility'});
            q.tabIndex = -1; $('#nsx').tabIndex = -1; q.blur(); if(refocus) btn.focus({preventScroll:true});
          }
          btn.addEventListener('click', e => { e.preventDefault(); show(); });
          btn.addEventListener('pointerenter', load, {once:true}); btn.addEventListener('focus', load, {once:true});
          $('#nsx').addEventListener('click', () => hide(true));
          const veil = $('#sveil'); if(veil) veil.addEventListener('click', () => hide());
          document.addEventListener('click', e => { if(open && e.target.isConnected && !e.target.closest('#pill')) hide(); });
          q.addEventListener('input', render);
          out.addEventListener('click', e => { const b = e.target.closest('.chips button'); if(b){ q.value = b.textContent; render(); q.focus({preventScroll:true}); } });
          out.addEventListener('pointermove', e => { const r = e.target.closest('a.r, a.all'); if(r){ const rs = rows(), n = rs.indexOf(r); if(n !== sel){ sel = n; rs.forEach((x, k) => x.classList.toggle('on', k === n)); } } });
          form.addEventListener('submit', e => { e.preventDefault(); const rs = rows(), r = rs[sel] || rs[0]; if(r && searchTerms(q.value).length) location.href = r.href; else if(rs[sel]) location.href = rs[sel].href; });
          addEventListener('keydown', e => {
            const typing = /^(INPUT|TEXTAREA|SELECT)$/.test((e.target.tagName || '')) || e.target.isContentEditable;
            if(!open){ if(((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !typing && !e.metaKey && !e.ctrlKey && !e.altKey)){ if(document.body.classList.contains('dio-open')) return; e.preventDefault(); show(); } return; }
            if(e.key === 'Escape'){ e.preventDefault(); hide(true); }
            else if(e.key === 'ArrowDown' || e.key === 'ArrowUp'){ const rs = rows(); if(!rs.length) return; e.preventDefault(); mark(rs, e.key === 'ArrowDown' ? (sel + 1) % rs.length : (sel <= 0 ? rs.length - 1 : sel - 1)); }
            else if((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey)){ e.preventDefault(); hide(true); }
          });
          return {close: hide};
        })();
        
        /* ─── search page: the same index, full list ─── */
        $$('[data-search]').forEach(async box => { const q = $('input', box), out = $('.results', box); let idx = [];
          try{ idx = await (await fetch(box.dataset.search)).json(); }catch(e){ out.innerHTML = '<p class="empty">Search is unavailable right now.</p>'; return; }
          const run = () => { const terms = searchTerms(q.value); if(!terms.length){ out.innerHTML = ''; return; }
            const hits = searchHits(idx, terms).slice(0, 24);
            out.innerHTML = hits.length ? `<span class="mono">${hits.length} result${hits.length > 1 ? 's' : ''}</span>` + hits.map(h => `<a class="lrow" href="${ROOT}${h.p.u}"><span class="no">${escH(h.p.s)}</span><div><h3>${escH(h.p.t)}</h3><p>${escH(h.p.d)}</p></div><span class="arr">${ARROW}</span></a>`).join('') : '<p class="empty">Nothing found. Try a broader word, or ask the team directly.</p>';
            history.replaceState(null, '', '?q=' + encodeURIComponent(q.value)); };
          q.addEventListener('input', run); $$('.hints button', box).forEach(b => b.addEventListener('click', () => { q.value = b.textContent; run(); q.focus(); }));
          const pre = new URLSearchParams(location.search).get('q'); if(pre){ q.value = pre; run(); }
          if(!box.closest('.sg-demo')) q.focus({preventScroll:true});
        });
        
        /* ─── design page: play the motion curves, replay a reveal ─── */
        $$('[data-play]').forEach(b => b.addEventListener('click', () => { const st = b.closest('[data-stage]'); st.classList.toggle('go'); b.textContent = st.classList.contains('go') ? 'Play back' : 'Play the curves'; }));
        /* /design/: the logo downloads are placeholders until the artwork pack is linked */
        $$('[data-dl]').forEach(b => b.addEventListener('click', () => { const m = b.closest('section').querySelector('.dl-msg'); if(m) m.textContent = 'The ' + b.dataset.dl + ' file is not linked yet. The artwork pack will be added here.'; }));
        /* District IO style guide: the frame device moves apart on a button */
        $$('[data-io]').forEach(b => b.addEventListener('click', () => { const st = b.closest('section').querySelector('.io-stage'), k = b.dataset.io, on = st.classList.contains('go') && st.classList.contains(k); st.className = 'io-stage' + (on ? '' : ' go ' + k); }));
        $$('[data-replay]').forEach(b => b.addEventListener('click', () => $$(b.dataset.replay).forEach(el => blurIn(el))));
        
        /* ─── video frame: button toggles sound ─── */
        $$('.vid').forEach(v => { const vid = $('video', v), b = $('.vplay', v); if(!vid || !b) return; b.addEventListener('click', () => { vid.muted = !vid.muted; if(!vid.muted){ vid.currentTime = 0; vid.play().catch(() => {}); } v.classList.toggle('sound', !vid.muted); b.setAttribute('aria-label', vid.muted ? 'Play with sound' : 'Mute'); }); });
        
        /* ─── magnetic buttons ─── */
        if(fine && !reduce){ $$('.btn, .gal .ctrl').forEach(b => { if(b.tagName === 'SPAN') return; b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); gsap.to(b, {x:(e.clientX - r.left - r.width/2)*.18, y:(e.clientY - r.top - r.height/2)*.18, duration:.5, ease:'power3.out'}); }); b.addEventListener('pointerleave', () => gsap.to(b, {x:0, y:0, duration:.8, ease:'elastic.out(1,.4)'})); }); }
        
      } catch (e) { document.documentElement.classList.add('dso-static'); if (window.console) console.error('DSO script', e); }
    };
    load(0);
  }
}
