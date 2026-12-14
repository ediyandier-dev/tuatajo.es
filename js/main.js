/* ATAJO — JS progresivo. La web funciona sin él: aquí solo se mejora
   (menú móvil, sección activa, animaciones, formulario por fetch...). */
(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  var lang = root.getAttribute('data-idioma') || 'es';
  var i18n = {};
  try { i18n = JSON.parse((doc.getElementById('i18n') || {}).textContent || '{}'); } catch (e) { i18n = {}; }

  /* ---------- Año del pie ---------- */
  doc.querySelectorAll('[data-anio]').forEach(function (el) { el.textContent = String(new Date().getFullYear()); });

  /* ---------- Cabecera compacta ---------- */
  var cab = doc.querySelector('.cabecera');
  if (cab) {
    var onScroll = function () { cab.classList.toggle('is-compacta', window.scrollY > 24); };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* ---------- Menú móvil ---------- */
  var nav = doc.getElementById('menu');
  var abrir = doc.querySelector('.hamburguesa');
  var cerrar = nav ? nav.querySelector('.nav__cerrar') : null;
  var mqMovil = window.matchMedia('(max-width: 1219.98px)');

  function focusables(cont) {
    return Array.prototype.filter.call(
      cont.querySelectorAll('a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])'),
      function (el) { return el.offsetParent !== null || el === doc.activeElement; }
    );
  }
  function abrirMenu() {
    if (!nav) return;
    nav.classList.add('is-open');
    nav.setAttribute('role', 'dialog');
    nav.setAttribute('aria-modal', 'true');
    abrir.setAttribute('aria-expanded', 'true');
    doc.body.classList.add('menu-abierto');
    var f = focusables(nav);
    setTimeout(function () { (cerrar || f[0]).focus(); }, 30);
  }
  function cerrarMenu(devolverFoco) {
    if (!nav || !nav.classList.contains('is-open')) return;
    nav.classList.remove('is-open');
    nav.removeAttribute('role');
    nav.removeAttribute('aria-modal');
    abrir.setAttribute('aria-expanded', 'false');
    doc.body.classList.remove('menu-abierto');
    if (devolverFoco !== false) abrir.focus();
  }
  if (nav && abrir) {
    abrir.addEventListener('click', abrirMenu);
    if (cerrar) cerrar.addEventListener('click', function () { cerrarMenu(); });
    nav.addEventListener('click', function (e) {
      var a = e.target.closest('a');
      if (a && mqMovil.matches) cerrarMenu(false);
    });
    doc.addEventListener('keydown', function (e) {
      if (!nav.classList.contains('is-open')) return;
      if (e.key === 'Escape') { e.preventDefault(); cerrarMenu(); return; }
      if (e.key === 'Tab') {
        var f = focusables(nav);
        if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && doc.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && doc.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    var onMq = function () { if (!mqMovil.matches) cerrarMenu(false); };
    if (mqMovil.addEventListener) mqMovil.addEventListener('change', onMq);
  }

  /* ---------- Sección activa en el menú ---------- */
  var enlacesMenu = doc.querySelectorAll('.nav__lista a[href^="#"]');
  if (enlacesMenu.length && 'IntersectionObserver' in window) {
    var mapa = {};
    enlacesMenu.forEach(function (a) { mapa[a.getAttribute('href').slice(1)] = a; });
    var secciones = Object.keys(mapa).map(function (id) { return doc.getElementById(id); }).filter(Boolean);
    var visibles = {};
    var ioNav = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { visibles[en.target.id] = en.isIntersecting ? en.intersectionRatio : 0; });
      var mejor = null, max = 0;
      secciones.forEach(function (s) { if ((visibles[s.id] || 0) > max) { max = visibles[s.id]; mejor = s.id; } });
      enlacesMenu.forEach(function (a) { a.removeAttribute('aria-current'); });
      if (mejor && mapa[mejor]) mapa[mejor].setAttribute('aria-current', 'true');
    }, { rootMargin: '-35% 0px -55% 0px', threshold: [0, .01, .5, 1] });
    secciones.forEach(function (s) { ioNav.observe(s); });
  }

  /* ---------- Selector de idioma: conserva la sección ---------- */
  var anclas = i18n.anclas || null; // { es:[...], va:[...], en:[...] } en el mismo orden
  if (anclas) {
    doc.querySelectorAll('.idiomas a[data-idioma-destino]').forEach(function (a) {
      a.addEventListener('click', function () {
        var hash = (location.hash || '').slice(1);
        if (!hash || !anclas[lang]) return;
        var idx = anclas[lang].indexOf(hash);
        var dest = a.getAttribute('data-idioma-destino');
        if (idx > -1 && anclas[dest]) {
          a.setAttribute('href', a.getAttribute('href').split('#')[0] + '#' + anclas[dest][idx]);
        }
      });
    });
  }

  /* ---------- Revelado al hacer scroll ---------- */
  var revelar = doc.querySelectorAll('.revela');
  if (revelar.length) {
    if (!reduce.matches && 'IntersectionObserver' in window) {
      var ioR = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { en.target.classList.add('is-visible'); ioR.unobserve(en.target); }
        });
      }, { rootMargin: '0px 0px -8% 0px', threshold: .08 });
      revelar.forEach(function (el) { ioR.observe(el); });
    } else {
      revelar.forEach(function (el) { el.classList.add('is-visible'); });
    }
  }

  /* ---------- Línea de progreso de los pasos ---------- */
  var pasos = doc.querySelector('.pasos');
  if (pasos && !reduce.matches) {
    var barra = doc.querySelector('.pasos__progreso');
    var items = pasos.querySelectorAll('.paso');
    var tick = false;
    var actualiza = function () {
      tick = false;
      var r = pasos.getBoundingClientRect();
      var vh = window.innerHeight;
      var p = Math.min(1, Math.max(0, (vh * 0.6 - r.top) / r.height));
      if (barra) barra.style.setProperty('--p', p.toFixed(3));
      items.forEach(function (it) {
        var ri = it.getBoundingClientRect();
        it.classList.toggle('is-activo', ri.top < vh * 0.6);
      });
    };
    window.addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(actualiza); } }, { passive: true });
    actualiza();
  }

  /* ---------- Inclinación 3D y botones magnéticos (solo ratón) ---------- */
  if (finePointer.matches && !reduce.matches) {
    doc.querySelectorAll('[data-inclina]').forEach(function (card) {
      card.addEventListener('pointermove', function (e) {
        var r = card.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - .5;
        var y = (e.clientY - r.top) / r.height - .5;
        card.style.transform = 'perspective(900px) rotateX(' + (-y * 5).toFixed(2) + 'deg) rotateY(' + (x * 6).toFixed(2) + 'deg) translateY(-4px)';
      });
      card.addEventListener('pointerleave', function () { card.style.transform = ''; });
    });
    doc.querySelectorAll('[data-magnetico]').forEach(function (b) {
      b.addEventListener('pointermove', function (e) {
        var r = b.getBoundingClientRect();
        var x = e.clientX - r.left - r.width / 2;
        var y = e.clientY - r.top - r.height / 2;
        b.style.transform = 'translate(' + (x * .18).toFixed(1) + 'px,' + (y * .28).toFixed(1) + 'px)';
      });
      b.addEventListener('pointerleave', function () { b.style.transform = ''; });
    });
  }

  /* ---------- Formulario ---------- */
  var form = doc.getElementById('form-auditoria');
  var origen = form ? form.querySelector('input[name="origen"]') : null;
  var interes = form ? form.querySelector('select[data-interes]') : null;

  // Enlaces que llevan al formulario: guardan el origen y preseleccionan el servicio
  doc.querySelectorAll('a[data-origen]').forEach(function (a) {
    a.addEventListener('click', function () {
      if (origen) origen.value = a.getAttribute('data-origen');
      var idx = a.getAttribute('data-interes');
      if (interes && idx !== null) interes.selectedIndex = parseInt(idx, 10) || 0;
    });
  });

  if (form) {
    var m = i18n.form || {};
    form.setAttribute('novalidate', '');
    var resumen = form.querySelector('.resumen-errores');
    var okBox = doc.querySelector('.estado-envio--ok');
    var errBox = doc.querySelector('.estado-envio--error');
    var boton = form.querySelector('button[type="submit"]');
    var textoBoton = boton ? boton.querySelector('.btn__texto') : null;
    var textoOriginal = textoBoton ? textoBoton.textContent : '';
    var campo = function (n) { return form.querySelector('[data-campo="' + n + '"]'); };
    var cNombre = campo('nombre'), cNegocio = campo('negocio'), cTel = campo('telefono'),
        cEmail = campo('email'), cPriv = campo('privacidad');

    var marca = function (input, clave) {
      var err = doc.getElementById(input.id + '-error');
      if (!err) return;
      if (clave) {
        input.setAttribute('aria-invalid', 'true');
        err.querySelector('span').textContent = m[clave] || '';
        err.classList.add('is-visible');
      } else {
        input.removeAttribute('aria-invalid');
        err.classList.remove('is-visible');
        err.querySelector('span').textContent = '';
      }
    };
    var reEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    var limpiaTel = function (v) { return v.replace(/[\s().-]/g, ''); };
    var reTel = /^\+?\d{9,15}$/;

    var valida = function () {
      var errores = [];
      var nombreV = cNombre.value.trim(), negocioV = cNegocio.value.trim();
      var telV = cTel.value.trim(), emailV = cEmail.value.trim();
      marca(cNombre, nombreV ? null : 'nombre'); if (!nombreV) errores.push(cNombre);
      marca(cNegocio, negocioV ? null : 'negocio'); if (!negocioV) errores.push(cNegocio);
      if (!telV && !emailV) {
        marca(cTel, 'contacto'); marca(cEmail, 'contacto'); errores.push(cTel);
      } else {
        var telMal = telV && !reTel.test(limpiaTel(telV));
        var emailMal = emailV && !reEmail.test(emailV);
        marca(cTel, telMal ? 'telefono' : null); if (telMal) errores.push(cTel);
        marca(cEmail, emailMal ? 'email' : null); if (emailMal) errores.push(cEmail);
      }
      marca(cPriv, cPriv.checked ? null : 'privacidad'); if (!cPriv.checked) errores.push(cPriv);
      return errores;
    };

    // Tras el primer intento, revalidar mientras se escribe (no al salir del campo:
    // al desaparecer un error en blur, el formulario se movería bajo el puntero)
    [cNombre, cNegocio, cTel, cEmail, cPriv].forEach(function (el) {
      el.addEventListener(el.type === 'checkbox' ? 'change' : 'input', function () {
        if (form.classList.contains('intentado')) valida();
      });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      form.classList.add('intentado');
      errBox.classList.remove('is-visible');
      var errores = valida();
      if (errores.length) {
        resumen.textContent = m.resumen || '';
        resumen.classList.add('is-visible');
        errores[0].focus();
        return;
      }
      resumen.classList.remove('is-visible');
      resumen.textContent = '';

      var datos = {};
      new FormData(form).forEach(function (v, k) { datos[k] = v; });
      delete datos.redirect;
      if (datos.botcheck) return; // honeypot marcado: no se envía

      boton.disabled = true;
      boton.setAttribute('aria-busy', 'true');
      if (textoBoton) textoBoton.textContent = m.enviando || '…';

      var ctrl = ('AbortController' in window) ? new AbortController() : null;
      var to = setTimeout(function () { if (ctrl) ctrl.abort(); }, 20000);

      fetch(form.action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(datos),
        signal: ctrl ? ctrl.signal : undefined
      }).then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, j: j }; });
      }).then(function (res) {
        if (res.ok && res.j && res.j.success) {
          form.hidden = true;
          okBox.classList.add('is-visible');
          okBox.focus();
        } else {
          throw new Error('envio');
        }
      }).catch(function () {
        errBox.classList.add('is-visible');
        errBox.focus();
      }).then(function () {
        clearTimeout(to);
        boton.disabled = false;
        boton.removeAttribute('aria-busy');
        if (textoBoton) textoBoton.textContent = textoOriginal;
      });
    });
  }

  /* ---------- WhatsApp flotante: se oculta sobre el formulario y el pie ---------- */
  var wa = doc.querySelector('.wa-flotante');
  if (wa && 'IntersectionObserver' in window) {
    var tapan = doc.querySelectorAll('[data-oculta-wa]');
    var enVista = new Set();
    var ioWa = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) enVista.add(en.target); else enVista.delete(en.target); });
      var ocultar = enVista.size > 0;
      wa.classList.toggle('is-oculto', ocultar);
      if (ocultar) wa.setAttribute('tabindex', '-1'); else wa.removeAttribute('tabindex');
      wa.setAttribute('aria-hidden', ocultar ? 'true' : 'false');
    }, { threshold: 0 });
    tapan.forEach(function (el) { ioWa.observe(el); });
  }
})();
