/* Runs after the static markup, before any lab constructs its dynamic UI. */
(function () {
  'use strict';
  const marker = document.currentScript;
  const download = document.getElementById('downloadPage');
  if (download) {
    const template = document.documentElement.cloneNode(true);
    document.addEventListener('DOMContentLoaded', () => {
      // Keep only the original inline program. Never serialize imported data,
      // a student's inputs, transient WebGL labels or duplicate controls.
      const body = template.querySelector('body');
      for (let node = marker.nextElementSibling; node && node.tagName === 'SCRIPT'; node = node.nextElementSibling) {
        if (!node.src) body.append(node.cloneNode(true));
      }
      download.addEventListener('click', () => {
        const file = new Blob(['<!doctype html>\n', template.outerHTML], {type: 'text/html;charset=utf-8'});
        const anchor = document.createElement('a');
        anchor.href = URL.createObjectURL(file);
        anchor.download = marker.dataset.project + '-offline.html';
        document.body.append(anchor);
        anchor.click();
        anchor.remove();
        setTimeout(() => URL.revokeObjectURL(anchor.href), 30000);
      });
    }, {once: true});
  }

  const menu = document.querySelector('.lab-menu');
  const nav = document.getElementById('labNav');
  const isOpen = () => menu.getAttribute('aria-expanded') === 'true';
  const close = () => menu.setAttribute('aria-expanded', 'false');
  menu.addEventListener('click', () => menu.setAttribute('aria-expanded', String(!isOpen())));
  nav.addEventListener('click', close);
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && isOpen()) { close(); menu.focus(); }
  });
  function outside(e) {
    if (isOpen() && !nav.contains(e.target) && !menu.contains(e.target)) close();
  }
  document.addEventListener('pointerdown', outside);
  document.addEventListener('focusin', outside);
  matchMedia('(max-width: 1080px)').addEventListener('change', close);

  const sections = Array.from(nav.querySelectorAll('a[href^="#"]'), link => ({
    link, element: document.getElementById(link.hash.slice(1))
  })).filter(item => item.element);
  const bench = document.getElementById('lab');
  const top = document.createElement('button');
  top.className = 'to-top';
  top.type = 'button';
  top.setAttribute('aria-label', '回到页面顶部');
  top.innerHTML = '<span aria-hidden="true">↑</span><span class="to-top-label">顶部</span>';
  top.addEventListener('click', () => {
    window.scrollTo({top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
    document.querySelector('.lab-brand').focus({preventScroll: true});
  });
  marker.before(top);
  let queued = false;
  function track() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      const line = Math.min(175, innerHeight * 0.24);
      let current;
      for (const item of sections) {
        const r = item.element.getBoundingClientRect();
        if (r.top <= line && r.bottom > line) current = item;
      }
      for (const item of sections) {
        if (current === item) item.link.setAttribute('aria-current', 'location');
        else item.link.removeAttribute('aria-current');
      }
      // Keep the workbench transport and chart controls unobstructed.
      const lab = bench?.getBoundingClientRect();
      top.hidden = scrollY <= 600 || (lab && lab.top < innerHeight && lab.bottom > innerHeight - 90);
    });
  }
  window.addEventListener('scroll', track, {passive: true});
  window.addEventListener('resize', track);
  document.addEventListener('DOMContentLoaded', track);
  track();

  if (!bench) return;

  // Render filenames, parsing errors and user-provided metadata as text.
  window.CZLImportStatus = function (title, cls, { source, lines = [], warning, action } = {}) {
    const host = document.getElementById('importStatus');
    host.className = 'import-status' + (cls ? ' ' + cls : '');
    const label = document.createElement(cls ? 'b' : 'span');
    label.textContent = title;
    host.replaceChildren(label);
    if (source) host.append('（来源：' + source + '）');
    for (const line of lines) host.append(document.createElement('br'), String(line));
    if (warning) {
      const note = document.createElement('span');
      note.className = 'muted';
      note.textContent = warning;
      host.append(document.createElement('br'), note);
    }
    if (!action) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.id = 'useImport';
    button.className = 'btn sm';
    button.textContent = action;
    host.append(document.createElement('br'), button);
    return button;
  };

  // Reuse the buttons so advancing a scene preserves keyboard focus and scroll.
  window.CZLModuleList = function (modules, current, select, completed) {
    const list = document.getElementById('moduleList');
    if (!list.childElementCount) {
      for (const mod of modules) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'mod';
        button.dataset.mod = mod.id;
        button.innerHTML = '<span class="mod-id"></span><span><span class="mod-title"></span><span class="mod-sub"></span></span>';
        button.querySelector('.mod-id').textContent = mod.id;
        button.querySelector('.mod-title').textContent = mod.title;
        button.querySelector('.mod-sub').textContent = mod.en || '';
        button.addEventListener('click', () => select(mod.id, 0));
        list.append(button);
      }
    }
    for (const button of list.children) {
      const active = current === button.dataset.mod;
      const changed = button.getAttribute('aria-current') !== String(active);
      button.setAttribute('aria-current', String(active));
      if (completed) button.classList.toggle('done', !!completed[button.dataset.mod]);
      if (active && changed) {
        const box = list.getBoundingClientRect();
        const item = button.getBoundingClientRect();
        if (item.left < box.left || item.right > box.right) {
          list.scrollLeft += item.left - box.left + (item.width - box.width) / 2;
        }
        const rail = list.parentElement;
        const visible = rail.getBoundingClientRect();
        if (item.top < visible.top || item.bottom > visible.bottom) {
          rail.scrollTop += item.top - visible.top + (item.height - visible.height) / 2;
        }
      }
    }
  };

  // The three module-based labs share a link contract. A direct link and a
  // second click on the same shortcut must both reveal the requested bench.
  window.CZLLabModules = function (modules, openModule) {
    function route() {
      const mod = modules.find(m => location.hash === '#module-' + m.id);
      if (!mod) return false;
      openModule(mod.id, 0);
      document.getElementById('lab').scrollIntoView({block: 'start', behavior: 'instant'});
      return true;
    }
    if (!route() && modules.length) openModule(modules[0].id, 0);
    window.addEventListener('hashchange', route);
    document.querySelectorAll('a[href^="#module-"]').forEach(link => {
      link.addEventListener('click', () => { if (link.hash === location.hash) route(); });
    });
  };
})();
