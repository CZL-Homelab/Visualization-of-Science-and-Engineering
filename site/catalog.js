(function () {
  'use strict';
  window.CZLLabTheme.mount();
  const input = document.getElementById('search');
  const cards = [...document.querySelectorAll('.project-card')];
  const choices = [...document.querySelectorAll('.filters button')];
  const empty = document.getElementById('empty');
  const normalize = s => s.normalize('NFKC').toLowerCase().replace(/k\s+线/g, 'k线');
  const keywords = cards.map(card => {
    const text = normalize(card.dataset.search);
    return { text, words: new Set(text.match(/[a-z0-9]+/g)) };
  });
  let topic = '';

  function update() {
    const terms = normalize(input.value).trim().split(/\s+/);
    // Short abbreviations such as RO must not match 'rotor' or 'through'.
    const matches = index => terms.every(t => /^[a-z0-9]{2,3}$/.test(t)
      ? index.words.has(t) : index.text.includes(t));
    let count = 0;
    cards.forEach((card, i) => {
      card.hidden = (topic && topic !== card.dataset.topic) || !matches(keywords[i]);
      if (!card.hidden) count++;
    });
    for (const button of choices) button.setAttribute('aria-pressed', String(button.dataset.topic === topic));
    empty.hidden = count !== 0;
    document.getElementById('projectGrid').classList.toggle('filtered', count !== cards.length);
    document.getElementById('resultCount').textContent = count + ' 个实验室';
  }
  for (const button of choices) {
    button.addEventListener('click', () => { topic = button.dataset.topic; update(); });
  }
  input.addEventListener('input', update);
  document.getElementById('clearSearch').addEventListener('click', () => {
    input.value = ''; topic = ''; update(); input.focus();
  });
  document.addEventListener('keydown', e => {
    if (e.key !== '/' || e.ctrlKey || e.altKey || e.metaKey || e.isComposing ||
        e.target.closest('input,select,textarea,[contenteditable]')) return;
    e.preventDefault();
    document.getElementById('projects').scrollIntoView({ block: 'start' });
    input.focus({ preventScroll: true });
    input.select();
  });
  window.addEventListener('pageshow', update);
  update();
})();
