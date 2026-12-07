/* ==========================================================================
   AUTO PARTES EL PRIETO — script.js
   Sin librerías externas. Todo el contenido es visible por defecto; el JS solo lo mejora.
   ========================================================================== */
window.__ok = true;

/* ---------- Constantes (único lugar con el número de WhatsApp) ---------- */
const WHATSAPP = '524492197346';
const ZONA = 'America/Mexico_City';
const HORARIO = { 0: null, 1: [9, 18], 2: [9, 18], 3: [9, 18], 4: [9, 18], 5: [9, 18], 6: [9, 15] };
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const root = document.documentElement;
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const HOVER = matchMedia('(hover: hover)').matches;
const waUrl = t => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(t)}`;
const abrirWA = t => window.open(waUrl(t), '_blank', 'noopener');

/* ---------- WhatsApp: todos los CTA [data-wa] ---------- */
function iniciarWA() {
  if (!WHATSAPP) { root.classList.add('sin-wa'); return; }
  $$('[data-wa]').forEach(a => {
    a.href = waUrl(a.dataset.wa);
    a.target = '_blank';
    a.rel = 'noopener';
  });
}

/* ---------- Cargador: arranque de motor (≤ 2.3 s) ---------- */
function cargador() {
  const c = $('#cargador');
  const listo = () => { root.classList.add('listo'); root.classList.remove('cargando'); };
  if (!c) { listo(); return; }
  const ticks = $('#cargTicks'), aguja = $('#cargAguja'), num = $('#cargN');
  const NS = 'http://www.w3.org/2000/svg';
  for (let i = 0; i < 40; i++) {
    const a = (-120 + 240 * i / 39) * Math.PI / 180;
    const r1 = 84, r2 = i >= 34 ? 70 : 74;
    const l = document.createElementNS(NS, 'line');
    l.setAttribute('x1', 100 + r1 * Math.sin(a)); l.setAttribute('y1', 100 - r1 * Math.cos(a));
    l.setAttribute('x2', 100 + r2 * Math.sin(a)); l.setAttribute('y2', 100 - r2 * Math.cos(a));
    l.setAttribute('stroke', i >= 34 ? '#E02A24' : 'rgba(243,238,227,.55)');
    l.setAttribute('stroke-width', i % 5 === 0 ? 3 : 1.6);
    ticks.appendChild(l);
  }
  const dur = RM ? 300 : 1700;
  const ease = t => t < .5 ? 8 * t ** 4 : 1 - Math.pow(-2 * t + 2, 4) / 2;
  const t0 = performance.now();
  let terminado = false;
  const fin = () => {
    if (terminado) return; terminado = true;
    if (RM) {
      setTimeout(() => { c.classList.add('fade'); listo(); }, 200);
      setTimeout(() => c.remove(), 600);
    } else {
      c.style.animation = 'none';
      c.classList.add('flash');
      setTimeout(() => { c.classList.add('salir'); listo(); }, 80);
      setTimeout(() => c.remove(), 600);
    }
  };
  (function paso(now) {
    const t = clamp((now - t0) / dur);
    const p = ease(t);
    let ang = -120 + 240 * p;
    if (t >= 1) { ang = 120 - Math.sin(clamp((now - t0 - dur) / 160) * Math.PI) * 5; }
    aguja.setAttribute('transform', `rotate(${ang} 100 100)`);
    num.textContent = String(Math.round(p * 100)).padStart(3, '0');
    if (now - t0 < dur + 40) requestAnimationFrame(paso); else fin();
  })(t0);
  setTimeout(fin, dur + 200); // respaldo por si rAF se pausa
}

/* ---------- Horario: estado abierto/cerrado ---------- */
function ahoraMX() {
  const f = new Intl.DateTimeFormat('en-US', { timeZone: ZONA, weekday: 'short', hour: 'numeric', minute: 'numeric', hour12: false });
  const p = Object.fromEntries(f.formatToParts(new Date()).map(x => [x.type, x.value]));
  const dia = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday);
  return { dia, h: (+p.hour % 24) + (+p.minute) / 60 };
}
const fmtH = h => { const hh = h % 12 || 12; return `${hh}:00 ${h >= 12 ? 'pm' : 'am'}`; };
function horario() {
  const { dia, h } = ahoraMX();
  const hoy = HORARIO[dia];
  const abierto = !!hoy && h >= hoy[0] && h < hoy[1];
  let corto, largo;
  if (abierto) {
    corto = 'Abierto ahora';
    largo = `<b class="on">Abierto ahora</b><span>Cierra a las ${fmtH(hoy[1])}</span>`;
  } else {
    let d = dia, sig = null, cuando = '';
    if (hoy && h < hoy[0]) { sig = hoy[0]; cuando = 'hoy'; }
    else {
      for (let i = 1; i <= 7; i++) { d = (dia + i) % 7; if (HORARIO[d]) { sig = HORARIO[d][0]; cuando = i === 1 ? 'mañana ' + DIAS[d] : DIAS[d]; break; }}
    }
    corto = 'Cerrado';
    largo = `<b>Cerrado</b><span>Abre ${cuando} a las ${fmtH(sig)}</span>`;
  }
  $$('[data-estado]').forEach(e => {
    e.classList.toggle('abierto', abierto); e.classList.toggle('cerrado', !abierto);
    const t = $('[data-estado-txt]', e); if (t) t.textContent = corto;
  });
  const g = $('#estadoGrande'); if (g) g.innerHTML = largo;
  $$('.hor tr').forEach(tr => tr.classList.toggle('hoy', +tr.dataset.d === dia));
  // barra de horas (6 am → 9 pm)
  const rango = $('#horasRango'), marca = $('#horasAhora');
  if (rango && marca) {
    const ini = 6, tot = 15;
    if (hoy) {
      rango.style.left = ((hoy[0] - ini) / tot * 100) + '%';
      rango.dataset.w = ((hoy[1] - hoy[0]) / tot * 100);
      requestAnimationFrame(() => setTimeout(() => { rango.style.width = rango.dataset.w + '%'; }, 300));
    }
    marca.style.left = clamp((h - ini) / tot) * 100 + '%';
  }
}

/* ---------- Clonado de listas para bucles infinitos ---------- */
function clonar() {
  $$('[data-clonar]').forEach(el => {
    const l = el.firstElementChild; if (!l) return;
    [...l.children].forEach(n => { const c = n.cloneNode(true); c.setAttribute('aria-hidden', 'true'); c.removeAttribute('id'); l.appendChild(c); });
    el.classList.add('clonado');
  });
  $$('[data-clonar-fila]').forEach(el => {
    const s = el.firstElementChild; if (!s) return;
    for (let i = 0; i < 1; i++) { const c = s.cloneNode(true); c.setAttribute('aria-hidden', 'true'); el.appendChild(c); }
    el.classList.add('clon');
  });
}

/* ---------- Revelados con IntersectionObserver + respaldo por geometría ---------- */
function revelados() {
  const els = $$('[data-reveal]');
  const mostrar = el => el.classList.add('visto');
  if (RM || !('IntersectionObserver' in window)) { els.forEach(mostrar); return; }
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { mostrar(e.target); io.unobserve(e.target); }
  }), { threshold: .15, rootMargin: '0px 0px -8% 0px' });
  els.forEach(e => io.observe(e));
  let pend = false;
  const geo = () => {
    pend = false;
    els.forEach(el => {
      if (el.classList.contains('visto')) return;
      const r = el.getBoundingClientRect();
      if (r.top < innerHeight * .96 && r.bottom > 0) mostrar(el);
    });
  };
  const pedir = () => { if (!pend) { pend = true; requestAnimationFrame(geo); } };
  addEventListener('scroll', pedir, { passive: true });
  addEventListener('resize', pedir);
  setTimeout(geo, 2000);
  setTimeout(geo, 3500);
  geo();
}

/* ---------- Chispas de soldadura (canvas) ---------- */
function chispas(cv, n, cont) {
  if (!cv) return;
  const ctx = cv.getContext('2d');
  const dpr = Math.min(devicePixelRatio || 1, 1.5);
  const cols = ['#FF8A24', '#E02A24', '#FFD79A', '#FF6A2A'];
  let w = 0, h = 0, run = false, ps = [], ptr = { x: -999, y: -999 };
  const rnd = Math.random;
  const mk = ini => ({ x: rnd() * w, y: ini ? rnd() * h : h + 12, vx: (rnd() - .5) * .7, vy: -(.5 + rnd() * 1.7), len: 4 + rnd() * 10, ph: rnd() * 6.28, c: cols[(rnd() * cols.length) | 0] });
  const medir = () => {
    const r = cv.getBoundingClientRect();
    w = Math.max(1, r.width); h = Math.max(1, r.height);
    cv.width = w * dpr; cv.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  medir();
  addEventListener('resize', () => { medir(); });
  ps = Array.from({ length: RM ? 20 : n }, () => mk(true));
  const dibujar = () => {
    ctx.clearRect(0, 0, w, h);
    ctx.lineCap = 'round';
    ps.forEach(p => {
      if (!RM) {
        p.ph += .12; p.x += p.vx; p.y += p.vy; p.vx += (rnd() - .5) * .05;
        const dx = p.x - ptr.x, dy = p.y - ptr.y, d2 = dx * dx + dy * dy;
        if (d2 < 12100) { const d = Math.sqrt(d2) || 1, f = (110 - d) / 110; p.x += dx / d * f * 3.2; p.y += dy / d * f * 3.2; }
        if (p.y < -20 || p.x < -20 || p.x > w + 20) Object.assign(p, mk(false));
      }
      const a = RM ? .6 : clamp(.35 + .65 * Math.abs(Math.sin(p.ph)), 0, 1) * clamp(p.y / (h * .9) + .2, 0, 1);
      ctx.globalAlpha = a; ctx.strokeStyle = p.c; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * p.len, p.y - p.vy * p.len); ctx.stroke();
    });
    ctx.globalAlpha = 1;
  };
  if (RM) { dibujar(); return; }
  const bucle = () => { if (!run) return; if (!document.hidden) dibujar(); requestAnimationFrame(bucle); };
  const io = new IntersectionObserver(es => { const v = es[0].isIntersecting; if (v && !run) { run = true; requestAnimationFrame(bucle); } else if (!v) run = false; });
  io.observe(cont || cv);
  addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(); ptr.x = e.clientX - r.left; ptr.y = e.clientY - r.top; }, { passive: true });
}

/* ---------- HUD del muro: tipeo cíclico y marcos de retícula ---------- */
function hud() {
  const t = $('#hudT'); if (!t) return;
  const msgs = [
    'Faro trasero · Kia Forte 2016–2018',
    'Ejes traseros · RAM 1500 · Expedition · Colorado',
    'Salpicaderas · Chevrolet 1980–1991 · Sierra 07–13 · Versa',
    'Defensa delantera · Corsa 2002–2009',
    'Transmisión manual',
    'Estéreos de origen'
  ];
  const tj = $$('.tj').filter(x => !x.closest('[aria-hidden="true"].col__l, [aria-hidden="true"]') || true);
  let i = 0;
  const ciclo = () => {
    const m = 'DETECTADO › ' + msgs[i % msgs.length]; i++;
    let k = 12; t.textContent = m.slice(0, k);
    const ty = setInterval(() => { k++; t.textContent = m.slice(0, k); if (k >= m.length) clearInterval(ty); }, 22);
    tj.forEach(x => x.classList.remove('enfoque'));
    const vis = tj.filter(x => { const r = x.getBoundingClientRect(); return r.top > 0 && r.bottom < innerHeight && r.width > 0; });
    const pool = vis.length ? vis : tj;
    pool[(Math.random() * pool.length) | 0]?.classList.add('enfoque');
  };
  ciclo();
  if (!RM) setInterval(() => { if (!document.hidden) ciclo(); }, 2400);
}

/* ---------- Formularios ---------- */
function formularios() {
  const b = $('#buscador');
  if (b) b.addEventListener('submit', e => {
    e.preventDefault();
    let ok = true;
    ['marca', 'modelo'].forEach(n => {
      const inp = b.elements[n], er = inp.parentElement.querySelector('.err');
      const v = inp.value.trim();
      er.textContent = v ? '' : 'Cuéntanos tu ' + n + '.';
      if (!v) ok = false;
    });
    if (!ok) { (b.querySelector('input:invalid, .err:not(:empty)') || b.elements.marca).focus?.(); b.elements[!b.elements.marca.value.trim() ? 'marca' : 'modelo'].focus(); return; }
    const f = k => b.elements[k].value.trim();
    const pieza = f('pieza') || 'te cuento por aquí';
    if (WHATSAPP) abrirWA(`Hola, busco una pieza para mi ${f('marca')} ${f('modelo')} ${f('anio')}. Pieza: ${pieza}. Vi su página y quiero cotizar.`.replace(/\s{2,}/g, ' '));
  });
  const c = $('#formCotiza');
  if (c) c.addEventListener('submit', e => {
    e.preventDefault();
    const f = k => c.elements[k].value.trim();
    const er = c.elements.vehiculo.parentElement.querySelector('.err');
    if (!f('vehiculo')) { er.textContent = 'Dinos marca y modelo para empezar.'; c.elements.vehiculo.focus(); return; }
    er.textContent = '';
    const nombre = f('nombre') ? `Soy ${f('nombre')}. ` : '';
    const msg = `Hola, ${nombre}${c.elements.tipo.value}. Mi auto: ${f('vehiculo')} ${f('anio')}.${f('mensaje') ? ' ' + f('mensaje') : ''} Los contacto desde su página.`.replace(/\s{2,}/g, ' ');
    const ok = $('#formOk');
    if (WHATSAPP) { abrirWA(msg); ok.textContent = '¡Listo! Se abrió WhatsApp con tu mensaje. Si no se abrió, toca el botón verde.'; }
  });
}

/* ---------- Menú móvil ---------- */
function menu() {
  const bt = $('#burger'), m = $('#menu'); if (!bt || !m) return;
  const cerrar = () => { m.classList.remove('abierto'); bt.setAttribute('aria-expanded', 'false'); bt.setAttribute('aria-label', 'Abrir menú'); m.setAttribute('aria-hidden', 'true'); root.style.overflow = ''; };
  bt.addEventListener('click', () => {
    const ab = !m.classList.contains('abierto');
    if (!ab) return cerrar();
    m.classList.add('abierto'); bt.setAttribute('aria-expanded', 'true'); bt.setAttribute('aria-label', 'Cerrar menú'); m.setAttribute('aria-hidden', 'false'); root.style.overflow = 'hidden';
  });
  $$('a', m).forEach(a => a.addEventListener('click', cerrar));
  addEventListener('keydown', e => { if (e.key === 'Escape' && m.classList.contains('abierto')) { cerrar(); bt.focus(); } });
  addEventListener('resize', () => { if (innerWidth >= 1024) cerrar(); });
}

/* ---------- Acordeón con altura animada ---------- */
function acordeon() {
  $$('.acc details').forEach(d => {
    const s = $('summary', d), c = $('.acc__c', d);
    s.addEventListener('click', e => {
      if (RM) return;
      e.preventDefault();
      if (d._anim) d._anim.cancel();
      if (!d.open) {
        $$('.acc details[open]').forEach(o => { if (o !== d) cerrarDet(o); });
        d.open = true;
        const h = c.scrollHeight;
        d._anim = c.animate({ height: ['0px', h + 'px'] }, { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' });
        d._anim.onfinish = () => { d._anim = null; };
      } else cerrarDet(d);
    });
  });
  function cerrarDet(d) {
    const c = $('.acc__c', d);
    if (d._anim) d._anim.cancel();
    d._anim = c.animate({ height: [c.offsetHeight + 'px', '0px'] }, { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)' });
    d._anim.onfinish = () => { d.open = false; d._anim = null; };
  }
}

/* ---------- Muro de piezas: columnas con parallax + lightbox ---------- */
function muro() {
  const m = $('#masonry'); if (!m) return;
  const tiles = $$('.tile', m);
  let cols = 0, colEls = [];
  const construir = () => {
    const n = innerWidth >= 768 ? 3 : 2;
    if (n === cols) return; cols = n;
    colEls.forEach(c => c.remove());
    colEls = Array.from({ length: n }, () => { const c = document.createElement('div'); c.className = 'mcol'; m.appendChild(c); return c; });
    tiles.forEach((t, i) => colEls[i % n].appendChild(t));
    m.classList.add('cols');
  };
  construir();
  addEventListener('resize', construir);
  muro.actualizar = () => {
    if (RM) return;
    const r = $('#muro').getBoundingClientRect();
    const p = clamp((innerHeight - r.top) / (r.height + innerHeight));
    colEls.forEach((c, i) => { const s = (i % 2 === 0 ? 1 : -1); c.style.transform = `translate3d(0,${s * (p - .5) * 100}px,0)`; });
  };

  // Lightbox
  const lb = $('#lb'), img = $('#lbImg'), cap = $('#lbCap'), wa = $('#lbWa');
  let idx = 0, previo = null;
  const mostrar = i => {
    idx = (i + tiles.length) % tiles.length;
    const t = tiles[idx], im = $('img', t);
    img.src = im.currentSrc || im.src; img.alt = im.alt; img.style.objectPosition = im.style.objectPosition || '';
    cap.textContent = t.dataset.label;
    const txt = `Hola, me interesa la pieza de la foto «${t.dataset.label}». ¿Sigue disponible?`;
    wa.dataset.wa = txt; if (WHATSAPP) wa.href = waUrl(txt);
  };
  const abrir = i => { previo = document.activeElement; mostrar(i); lb.classList.add('abierto'); lb.setAttribute('aria-hidden', 'false'); root.style.overflow = 'hidden'; $('#lbX').focus(); };
  const cerrar = () => { lb.classList.remove('abierto'); lb.setAttribute('aria-hidden', 'true'); root.style.overflow = ''; previo && previo.focus(); };
  m.addEventListener('click', e => { const t = e.target.closest('.tile'); if (t) abrir(tiles.indexOf(t)); });
  $('#lbX').addEventListener('click', cerrar);
  $('#lbP').addEventListener('click', () => mostrar(idx - 1));
  $('#lbS').addEventListener('click', () => mostrar(idx + 1));
  lb.addEventListener('click', e => { if (e.target === lb) cerrar(); });
  addEventListener('keydown', e => {
    if (!lb.classList.contains('abierto')) return;
    if (e.key === 'Escape') cerrar();
    else if (e.key === 'ArrowLeft') mostrar(idx - 1);
    else if (e.key === 'ArrowRight') mostrar(idx + 1);
    else if (e.key === 'Tab') { // foco atrapado
      const f = $$('button, a[href]', lb).filter(x => x.offsetParent !== null);
      const a = f[0], z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    }
  });
  let x0 = null;
  lb.addEventListener('pointerdown', e => { x0 = e.clientX; });
  lb.addEventListener('pointerup', e => { if (x0 === null) return; const dx = e.clientX - x0; x0 = null; if (Math.abs(dx) > 50) mostrar(idx + (dx < 0 ? 1 : -1)); });
}

/* ---------- Tilt 3D (catálogo y fichas) ---------- */
function tilts() {
  if (!HOVER || RM) return;
  $$('[data-tilt]').forEach(el => {
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      el.style.setProperty('--ry', ((x - .5) * 12) + 'deg'); el.style.setProperty('--rx', ((.5 - y) * 12) + 'deg');
      el.style.setProperty('--gx', x * 100 + '%'); el.style.setProperty('--gy', y * 100 + '%');
    });
    el.addEventListener('pointerleave', () => { el.style.setProperty('--ry', '0deg'); el.style.setProperty('--rx', '0deg'); });
  });
  $$('[data-tilt-f]').forEach(el => {
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      el.style.setProperty('--ry', ((x - .5) * 8) + 'deg'); el.style.setProperty('--rx', ((.5 - y) * 8) + 'deg');
      el.style.setProperty('--mx', x * 100 + '%'); el.style.setProperty('--my', y * 100 + '%');
    });
    el.addEventListener('pointerleave', () => { el.style.setProperty('--ry', '0deg'); el.style.setProperty('--rx', '0deg'); });
  });
}

/* ---------- Cursor personalizado y botones magnéticos ---------- */
function cursor() {
  if (!HOVER || RM || innerWidth < 1024) return;
  const c = document.createElement('div'); c.className = 'cursor'; c.setAttribute('aria-hidden', 'true'); document.body.appendChild(c);
  let x = 0, y = 0, tx = 0, ty = 0;
  addEventListener('pointermove', e => {
    tx = e.clientX; ty = e.clientY; c.classList.add('on');
    const t = e.target;
    const ver = t.closest && t.closest('[data-cursor="ver"]');
    const grande = t.closest && t.closest('a,button,summary,input,select,textarea');
    c.classList.toggle('ver', !!ver); c.classList.toggle('grande', !!grande && !ver);
    c.textContent = ver ? 'VER' : '';
  }, { passive: true });
  document.addEventListener('pointerleave', () => c.classList.remove('on'));
  (function mover() { x = lerp(x, tx, .22); y = lerp(y, ty, .22); c.style.transform = `translate3d(${x - c.offsetWidth / 2}px,${y - c.offsetHeight / 2}px,0)`; requestAnimationFrame(mover); })();
  $$('.mag').forEach(b => {
    b.addEventListener('pointermove', e => {
      const r = b.getBoundingClientRect();
      const dx = clamp((e.clientX - (r.left + r.width / 2)) / (r.width / 2), -1, 1) * 8;
      const dy = clamp((e.clientY - (r.top + r.height / 2)) / (r.height / 2), -1, 1) * 8;
      b.style.transform = `translate(${dx}px,${dy}px)`;
    });
    b.addEventListener('pointerleave', () => { b.style.transform = ''; });
  });
}

/* ---------- Manifiesto: palabras ---------- */
function prepararManifiesto() {
  const t = $('#maniTxt'); if (!t) return [];
  const palabras = [];
  const rec = (nodo, k) => {
    [...nodo.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(tok => {
          if (!tok) return;
          if (/^\s+$/.test(tok)) { frag.appendChild(document.createTextNode(' ')); return; }
          const s = document.createElement('span'); s.className = 'w' + (k ? ' k' : ''); s.textContent = tok; frag.appendChild(s); palabras.push(s);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1) rec(n, k || n.classList.contains('k'));
    });
  };
  rec(t, false);
  // `.w` tiene margin-right; los espacios de texto ya existen, se compensa en CSS con inline-block
  palabras.forEach(w => { w.style.marginRight = '0'; });
  return palabras;
}

/* ---------- Motor de scroll (un solo bucle rAF) ---------- */
function motor() {
  const barra = $('#barra'), cab = $('#cab');
  const hero = $('#inicio'), heroH = () => hero.offsetHeight;
  const giro = $('#giro'), muro3d = $('#muro3d');
  const palabras = prepararManifiesto();
  const mani = $('#manifiesto'), maniNum = $('#maniNum');
  const cat = $('#catalogo'), track = $('#track'), catBar = $('#catBar'), catN = $('#catN');
  const patio = $('#patio'), contador = { n: $('#contN'), t: $('#contT') };
  const pasos = $$('.paso'), phone = $('#phone');
  const mon = $('#mon');
  const pie = $('#pie'), pieMark = $('#pieMark');
  const bandaIn = $('#bandaIn');
  const h2s = $$('.h2:not(#maniTxt)');
  const secs = ['inicio', 'manifiesto', 'catalogo', 'como', 'patio', 'muro', 'compramos', 'porque', 'visitanos', 'preguntas', 'cotiza'];
  const nombres = ['Inicio', 'Manifiesto', 'Catálogo', 'Cómo pedir', 'Patio', 'Muro', 'Compramos', 'Por qué', 'Visítanos', 'Dudas', 'Cotiza'];
  const secEls = secs.map(id => document.getElementById(id));

  // modos de pin (solo con JS y sin movimiento reducido)
  let pinCat = false, maxCat = 0, pinMani = false;
  const modos = () => {
    const ancho = innerWidth >= 768;
    pinCat = ancho && !RM; pinMani = ancho && !RM;
    cat.classList.toggle('catalogo--pin', pinCat);
    mani.classList.toggle('mani--pin', pinMani);
    if (!RM) patio.classList.add('patio--pin');
    if (pinCat) {
      maxCat = Math.max(0, track.offsetWidth - innerWidth);
      cat.style.height = (maxCat + innerHeight) + 'px';
    } else { cat.style.height = ''; track.style.transform = ''; }
  };
  modos();
  addEventListener('resize', modos);
  addEventListener('load', () => { modos(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(modos);

  // Velocidad de scroll → marquee
  let lastY = scrollY, vel = 0, dirSig = 1, anims = [];
  setTimeout(() => { anims = $$('.fila__t').map(f => f.getAnimations()[0]).filter(Boolean); }, 400);
  let ultimaDir = scrollY, ocultoPrev = false;

  // Puntero → muro 3D
  let px = 0, py = 0, gx = 0, gy = 0;
  addEventListener('pointermove', e => { px = e.clientX / innerWidth - .5; py = e.clientY / innerHeight - .5; }, { passive: true });

  // Typing del monitor
  const term = $('#monTerm');
  if (term) {
    const lista = ['Nissan', 'Chevrolet', 'Ford', 'Kia']; let li = 0;
    const tipear = () => {
      const w = lista[li++ % lista.length]; let k = 0;
      const a = setInterval(() => { k++; term.textContent = w.slice(0, k); if (k >= w.length) { clearInterval(a); setTimeout(borrar, 1300); } }, 90);
      function borrar() { const b = setInterval(() => { k--; term.textContent = w.slice(0, Math.max(0, k)); if (k <= 0) { clearInterval(b); setTimeout(tipear, 250); } }, 50); }
    };
    if (RM) term.textContent = 'Nissan'; else tipear();
  }

  function actualizar(dt) {
    const y = scrollY, vh = innerHeight;

    // barra y header
    const total = document.documentElement.scrollHeight - vh;
    barra.style.transform = `scaleX(${total > 0 ? y / total : 0})`;
    cab.classList.toggle('fondo', y > 40);
    const oculto = y > ultimaDir && y > 300 && !$('#menu').classList.contains('abierto');
    if (Math.abs(y - ultimaDir) > 6) { cab.classList.toggle('oculto', oculto); ultimaDir = y; }

    // hero
    const hp = clamp(y / heroH());
    if (y < heroH() * 1.2) {
      hero.style.setProperty('--hp', hp.toFixed(3));
      hero.style.setProperty('--sy', Math.min(y, heroH()).toFixed(1));
    }

    // velocidad → banda
    const v = (y - lastY); lastY = y;
    vel = lerp(vel, v, .12);
    if (v !== 0) dirSig = v > 0 ? 1 : -1;
    if (!RM && anims.length) {
      const rate = dirSig * (1 + Math.abs(vel) * .04);
      anims.forEach(a => { try { a.playbackRate = rate; } catch (e) {} });
      bandaIn.style.setProperty('--tilt', clamp(vel * .05, -2.5, 2.5).toFixed(2) + 'deg');
    }

    // H2: ancho tipográfico
    h2s.forEach(h => {
      const r = h.getBoundingClientRect();
      if (r.bottom < -50 || r.top > vh + 50) return;
      const p = clamp((vh - r.top) / (vh * .6));
      h.style.setProperty('--w', (RM ? 110 : 75 + 43 * p).toFixed(1));
    });

    // manifiesto
    if (palabras.length) {
      const r = mani.getBoundingClientRect();
      let p;
      if (pinMani) p = clamp(-r.top / (r.height - vh));
      else { const tr = $('#maniTxt').getBoundingClientRect(); p = clamp((vh * .85 - tr.top) / (tr.height + vh * .25)); }
      if (RM) p = 1;
      const n = palabras.length;
      palabras.forEach((w, i) => {
        const k = clamp((p * 1.15 - (i / n) * .95) / .08);
        w.style.setProperty('--k', k.toFixed(2));
      });
      maniNum.style.setProperty('--nd', ((p - .5) * 160).toFixed(1));
    }

    // catálogo
    if (pinCat) {
      const r = cat.getBoundingClientRect();
      const p = clamp(-r.top / Math.max(1, cat.offsetHeight - vh));
      track.style.transform = `translate3d(${-p * maxCat}px,0,0)`;
      catBar.style.transform = `scaleX(${p})`;
      const cards = $$('.cat', track);
      catN.textContent = String(Math.min(6, Math.round(p * 5) + 1)).padStart(2, '0');
      cards.forEach(c => {
        const b = c.getBoundingClientRect(); const cx = b.left + b.width / 2;
        const s = clamp(-(cx - innerWidth / 2) * .1, -b.width * .09, b.width * .09);
        c.style.setProperty('--px', s.toFixed(1));
      });
    }

    // cómo pedir
    if (pasos.length) {
      let activo = 0;
      pasos.forEach((el, i) => {
        const r = el.getBoundingClientRect();
        const p = clamp((vh * .78 - r.top) / (r.height * 1.2 + 60));
        el.style.setProperty('--p', p.toFixed(2));
        el.classList.toggle('hecho', p >= 1);
        if (r.top < vh * .6) activo = i;
      });
      pasos.forEach((el, i) => el.classList.toggle('activo', i === activo));
      phone.dataset.paso = activo + 1;
    }

    // patio
    if (!RM) {
      const r = patio.getBoundingClientRect();
      const p = clamp(-r.top / (r.height - vh));
      const e = clamp(p / .6);
      const ee = 1 - Math.pow(1 - e, 3);
      patio.style.setProperty('--e', ee.toFixed(3));
      const ent = clamp((p - .1) / .15), sal = clamp((p - .55) / .2);
      patio.style.setProperty('--t', (ent * (1 - sal)).toFixed(3));
      patio.style.setProperty('--b', (sal * 12).toFixed(1));
      patio.style.setProperty('--pins', clamp((p - .7) / .15).toFixed(2));
      patio.style.setProperty('--f', clamp((p - .55) / .15).toFixed(2));
    }

    // muro
    muro.actualizar && muro.actualizar();

    // monitor de avalúo: trazo con el scroll
    if (mon) {
      const r = mon.getBoundingClientRect();
      const d = RM ? 1 : clamp((vh * .9 - r.top) / (vh * .55));
      mon.style.setProperty('--d', d.toFixed(3));
    }

    // footer
    const pr = pie.getBoundingClientRect();
    const pp = clamp((vh - pr.top) / (pr.height * .9));
    pieMark.style.setProperty('--p', RM ? 1 : pp.toFixed(3));
    pieMark.style.setProperty('--w', (RM ? 110 : 100 + 25 * pp).toFixed(1));

    // contador de secciones
    let ac = 0;
    secEls.forEach((s, i) => { if (!s) return; const r = s.getBoundingClientRect(); if (r.top < vh * .5) ac = i; });
    contador.n.textContent = String(ac + 1).padStart(2, '0');
    contador.t.textContent = nombres[ac];
  }

  // muro 3D siguiendo el puntero
  function puntero() {
    if (!giro || !muro3d || RM || innerWidth < 1024) return;
    gx = lerp(gx, -py * 8, .06); gy = lerp(gy, px * 8, .06);
    giro.style.setProperty('--gx', gx.toFixed(2) + 'deg'); giro.style.setProperty('--gy', gy.toFixed(2) + 'deg');
  }

  let ultimo = performance.now(), prevY = -1;
  (function bucle(now) {
    const dt = now - ultimo; ultimo = now;
    if (!document.hidden) {
      // se recalcula siempre (la velocidad decae), pero ligero
      if (scrollY !== prevY || Math.abs(vel) > .05) { actualizar(dt); prevY = scrollY; }
      puntero();
    }
    requestAnimationFrame(bucle);
  })(ultimo);
  actualizar(16);
  setTimeout(() => actualizar(16), 2000);
  addEventListener('resize', () => actualizar(16));
}

/* ---------- Botón flotante de WhatsApp: burbuja ---------- */
function flotante() {
  const b = $('#waBurbuja'); if (!b || !WHATSAPP) return;
  let mostrada = false;
  const mostrar = () => {
    if (mostrada) return; mostrada = true;
    b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 6000);
  };
  setTimeout(() => {
    const check = () => { const tot = document.documentElement.scrollHeight - innerHeight; if (scrollY > tot * .3) { mostrar(); removeEventListener('scroll', check); } };
    if (scrollY > (document.documentElement.scrollHeight - innerHeight) * .3) mostrar(); else addEventListener('scroll', check, { passive: true });
  }, 6000);
}

/* ---------- Subir ---------- */
function subir() {
  const s = $('#subir'); if (s) s.addEventListener('click', () => scrollTo({ top: 0, behavior: RM ? 'auto' : 'smooth' }));
}

/* ---------- Arranque ---------- */
function iniciar() {
  iniciarWA();
  cargador();
  horario(); setInterval(horario, 60000);
  clonar();
  revelados();
  hud();
  formularios();
  menu();
  acordeon();
  muro();
  tilts();
  cursor();
  motor();
  flotante();
  subir();
  const n = innerWidth < 768 ? 28 : 60;
  chispas($('#chispas'), n, $('#inicio'));
  chispas($('#chispas2'), 30, $('#cotiza'));
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
