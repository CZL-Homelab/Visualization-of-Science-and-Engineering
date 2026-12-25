const motion = matchMedia('(prefers-reduced-motion: reduce)');
let reducedMotion = motion.matches;
let sceneVisible = true;
new IntersectionObserver(
  (entries) => {
    sceneVisible = entries.at(-1).isIntersecting;
  },
  { rootMargin: '60px' },
).observe($('#lab'));
const teaching = {
  step: 0,
  auto: false,
  elapsed: 0,
  duration: 18,
  voice: false,
  spoken: false,
  seen: new Set(),
  selected: null,
  isolated: false,
};
const { engine, draw: drawSection } = motorView($('#scene'));
if (drawSection) {
  $('.workspace').classList.add('axial-only');
  $('.stagefoot .legend').innerHTML = '<span><i class="dot" style="background:var(--cyan)"></i>转子标记</span>' +
    '<span id="fieldKey"></span><span class="slow-note">慢放示意</span>';
  $('.readout .smallnote').textContent = '轴向图仅画出主要磁极和绕组。正负号表示绕组方向，明暗表示相对幅值。转速为简化稳态值。';
  $('.sidebar .smallnote').textContent = 'WebGL 不可用，已切换到二维轴向示意。用步进键跟踪磁场与转子。';
  $('#partList').setAttribute('aria-label', '选择零件说明');
  $('.lab-nav a[href="#lab"]').textContent = '实验台';
}
function manual() {
  if (!teaching.auto && !teaching.showcase && !teaching.spoken) return;
  teaching.showcase = false;
  teaching.auto = false;
  teaching.elapsed = 0;
  cancelSpeech();
  updateCourseTransport();
  window.updateSceneCaption?.();
}
function cancelSpeech() {
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  teaching.spoken = false;
}
function speak() {
  cancelSpeech();
  if (!teaching.voice || !('speechSynthesis' in window)) return;
  const s = courses[state.motor][teaching.step];
  const u = new SpeechSynthesisUtterance(
    `${teaching.step + 1}。${s.title}。${s.body}。观察：${s.watch}。${s.why}`,
  );
  u.lang = 'zh-CN';
  u.rate = 0.96;
  const voices = speechSynthesis.getVoices(),
    v = voices.find((v) => /zh[-_]CN/i.test(v.lang)) || voices.find((v) => /^zh/i.test(v.lang));
  if (!v) {
    $('#voiceStatus').textContent = '未找到中文语音，继续文字讲解';
    return;
  }
  u.voice = v;
  teaching.spoken = true;
  u.onend = () => {
    teaching.spoken = false;
    $('#voiceStatus').textContent = '本步骤朗读完成';
  };
  u.onerror = () => {
    teaching.spoken = false;
    $('#voiceStatus').textContent = '语音不可用，继续文字讲解';
  };
  speechSynthesis.speak(u);
  $('#voiceStatus').textContent = v.localService ? '正在使用本机中文语音' : '正在朗读（系统语音可能需要网络）';
}
function updateCourseTransport() {
  const end = teaching.step === 7;
  $('#autoLesson').setAttribute('aria-pressed', String(teaching.auto));
  $('#autoLesson').textContent = teaching.auto ? 'Ⅱ 暂停讲解' : end ? '↻ 从头讲解' : '▶ 自动讲解';
  $('#previousLesson').disabled = teaching.step === 0;
  $('#nextLesson').disabled = end;
}
function selectPart(id) {
  teaching.selected = id;
  teaching.isolated = false;
  engine?.select(id, false);
  const info = id ? motorPartInfo(id) : null;
  $('#partName').textContent = info ? info[0] : '沿着轴线，认识整台电机';
  $('#partDescription').textContent = info
    ? info[1]
    : engine ? '点击三维零件或上方索引，查看结构作用；再用“单独查看”检查细节。' : '选择上方索引，阅读各个零件的作用。';
  $('#isolatePart').disabled = !id;
  $('#isolatePart').textContent = '单独查看';
  $('#isolatePart').setAttribute('aria-pressed', 'false');
  $$('[data-part]').forEach((b) => {
    b.classList.toggle('active', b.dataset.part === id);
    b.setAttribute('aria-pressed', b.dataset.part === id);
  });
}
function renderPartList() {
  const available = engine
    ? engine.parts.filter((p) => p.id !== 'fan' || state.fan)
    : ['housing', 'stator', 'windings', 'rotor', ...(isInd() ? ['cage'] : []), 'shaft', 'bearingFront',
        'bearingRear', 'front', 'rear', 'bolts', ...({
          brushed: ['commutator','brushes'], capacitor: ['capacitor'], shaded: ['shading'], induction: []
        }[state.motor] || ['drive'])].map((id, i) => ({ id, number: i + 1 }));
  $('#partList').innerHTML = available
    .map(
      (p) =>
        `<button data-part="${p.id}" aria-pressed="false"><i>${String(p.number).padStart(2, '0')}</i>${motorPartInfo(p.id)[0]}</button>`,
    )
    .join('');
  $$('[data-part]').forEach(
    (b) =>
      (b.onclick = () => {
        manual();
        selectPart(b.dataset.part);
      }),
  );
}
function setMode(mode) {
  engine?.setMode(mode);
  if (!engine) {
    state.explode = mode === 'exploded' ? 0.88 : 0;
    state.section = mode === 'exploded' || mode === 'cutaway';
  }
  $('#section').checked = state.section;
  $('#explode').value = Math.round(state.explode * 100);
  $('#explodeOut').textContent = $('#explode').value + '%';
  $$('[data-mode]').forEach((b) => {
    b.classList.toggle('active', b.dataset.mode === mode);
    b.setAttribute('aria-pressed', b.dataset.mode === mode);
  });
  $('#sceneStatus').textContent = drawSection ? '二维轴向图 · WebGL 不可用' : {
    assembled: '整体装配 / ASSEMBLY',
    cutaway: '结构剖面 / CUTAWAY',
    exploded: '轴向分解 / EXPLODED VIEW',
    xray: '透视内部 / X-RAY',
  }[mode];
  teaching.isolated = false;
  $('#isolatePart').textContent = '单独查看';
  $('#isolatePart').setAttribute('aria-pressed', 'false');
}
function goLesson(index, keepAuto = false) {
  if (!keepAuto) manual();
  teaching.overview = false;
  teaching.step = Math.max(0, Math.min(7, index));
  teaching.elapsed = 0;
  teaching.seen.add(teaching.step);
  const s = courses[state.motor][teaching.step];
  $$('#courseSteps button').forEach((button, i) => {
    const active = i === teaching.step;
    button.classList.toggle('active', active);
    button.classList.toggle('done', !active && teaching.seen.has(i));
    button.setAttribute('aria-pressed', String(active));
  });
  $('#courseCount').textContent = `${String(teaching.step + 1).padStart(2, '0')} / 08`;
  $('#chapter').textContent = [
    '建立整体印象',
    '拆开支撑结构',
    '认识磁场来源',
    '追踪旋转组件',
    '找到关键差别',
    '连接电流与磁场',
    '解释连续运动',
    '动手验证理解',
  ][teaching.step];
  $('#courseTitle').textContent = s.title;
  $('#courseBody').textContent = s.body;
  $('#courseWatch').textContent = s.watch;
  $('#courseWhy').textContent = s.why;
  setMode(s.mode);
  selectPart(s.focus);
  $('#view').value = s.view;
  engine?.setView(s.view);
  state.theta = state.motor === 'bldc' ? 0.03 : 0;
  state.rot =
    state.motor === 'bldc'
      ? phaseAngle() - (values().angle * Math.PI) / 180
      : state.motor === 'pmsm'
        ? (-values().angle * Math.PI) / 180
        : 0;
  state.playing = keepAuto || (s.run && !reducedMotion);
  state.field = s.run || teaching.step >= 4 || (state.motor === 'brushed' && teaching.step >= 2);
  $('#field').checked = state.field;
  $('#guideText').textContent = s.watch;
  $('#guideLabel').textContent = `第 ${teaching.step + 1} 步 · 动手看`;
  teaching.duration = Math.max(18, (s.body.length + s.watch.length + s.why.length) / 7);
  updateMetrics();
  updateMechanism();
  updateCourseTransport();
  window.updateSceneCaption?.();
  speak();
}
function renderQuiz() {
  const q = quizData[state.motor];
  $('#quiz').innerHTML =
    `<p class="quiz-question">${q.q}</p><div class="quiz-options">${q.options.map((s, i) => `<button data-answer="${i}">${String.fromCharCode(65 + i)} · ${s}</button>`).join('')}</div><p class="quiz-feedback" aria-live="polite">先自己回答，再点选验证。</p>`;
  $$('[data-answer]').forEach(
    (b) =>
      (b.onclick = () => {
        $$('[data-answer]').forEach((x) => x.classList.toggle('active', x === b));
        $('#quiz .quiz-feedback').textContent =
          (+b.dataset.answer === q.answer ? '答对了。' : '再想一步：') + q.reason;
      }),
  );
}
function circuitDiagram() {
  const m = state.motor,
    c = currents(state.theta),
    line = (x1, y1, x2, y2, col = 'var(--muted)') =>
      `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col}" stroke-width="1.5"/>`,
    txt = (x, y, t, col = 'var(--muted)') =>
      `<text x="${x}" y="${y}" fill="${col}" font-size="10" font-family="system-ui" text-anchor="middle">${t}</text>`;
  let svg = '';
  if (m === 'bldc' || m === 'pmsm') {
    svg += line(30, 12, 263, 12) + line(30, 72, 263, 72) + txt(13, 15, 'DC+') + txt(13, 75, 'DC−');
    for (let i = 0; i < 3; i++) {
      const x = 65 + i * 83;
      const top = m === 'bldc' && c[i] > 0,
        bot = m === 'bldc' && c[i] < 0;
      const phaseColor = ['var(--red)', 'var(--blue)', 'var(--green)'][i],
        strength = 0.18 + 0.82 * Math.abs(c[i]);
      svg +=
        line(x, 12, x, 20, top ? 'var(--red)' : undefined) +
        line(x, 31, x, 52) +
        line(x, 63, x, 72, bot ? 'var(--blue)' : undefined);
      svg += `<rect x="${x - 7}" y="20" width="14" height="11" rx="2" fill="${m === 'pmsm' ? phaseColor : top ? '#ba7356' : '#223642'}" fill-opacity="${m === 'pmsm' ? strength : 1}" stroke="${top ? 'var(--red)' : 'var(--muted)'}"/><rect x="${x - 7}" y="52" width="14" height="11" rx="2" fill="${m === 'pmsm' ? phaseColor : bot ? '#41658e' : '#223642'}" fill-opacity="${m === 'pmsm' ? strength : 1}" stroke="${bot ? 'var(--blue)' : 'var(--muted)'}"/>`;
      svg +=
        line(x, 41, x + 21, 41) +
        `<circle cx="${x}" cy="41" r="2" fill="var(--green)"/>` +
        txt(x + 29, 44, ['A', 'B', 'C'][i], m === 'pmsm' ? phaseColor : undefined);
      if (m === 'pmsm')
        svg += `<circle cx="${x + 5 + 16 * ((state.theta / TAU + i / 3) % 1)}" cy="41" r="2.5" fill="${phaseColor}" opacity="${strength}"/>`;
    }
    svg += txt(
      142,
      91,
      m === 'bldc' ? '六步：一只上管 + 另一相下管导通' : '明暗 = 相电流幅值 · 并非瞬时 PWM 开关状态',
    );
  } else if (m === 'capacitor') {
    svg +=
      line(22, 20, 22, 68) +
      line(263, 20, 263, 68) +
      line(22, 20, 106, 20, 'var(--red)') +
      line(169, 20, 263, 20, 'var(--red)') +
      line(22, 68, 67, 68, 'var(--blue)') +
      line(77, 68, 106, 68, 'var(--blue)') +
      line(169, 68, 263, 68, 'var(--blue)') +
      line(67, 58, 67, 78, 'var(--green)') +
      line(77, 58, 77, 78, 'var(--green)');
    for (const y of [20, 68])
      svg += `<path d="M106 ${y} q8 -18 16 0 q8 -18 16 0 q8 -18 16 0 q8 -18 15 0" fill="none" stroke="${y === 20 ? 'var(--red)' : 'var(--blue)'}" stroke-width="2"/>`;
    for (let i = 0; i < 2; i++) {
      const val = c[i],
        t = ((((state.theta / TAU) * (val >= 0 ? 1 : -1)) % 1) + 1) % 1;
      svg += `<circle cx="${30 + t * 225}" cy="${i ? 68 : 20}" r="3.5" fill="${i ? 'var(--blue)' : 'var(--red)'}" opacity="${0.2 + 0.8 * Math.abs(val)}"/>`;
    }
    svg +=
      txt(11, 47, 'L') +
      txt(274, 47, 'N') +
      txt(138, 39, '主绕组') +
      txt(138, 88, '副绕组') +
      txt(72, 48, '运行电容');
  } else if (m === 'brushed') {
    const deg = (state.rot * 180) / Math.PI;
    svg +=
      line(20, 42, 104, 42, 'var(--red)') +
      line(176, 42, 260, 42, 'var(--blue)') +
      txt(20, 30, 'DC +') +
      txt(260, 30, 'DC −');
    svg +=
      `<g transform="rotate(${deg} 140 42)"><path d="M138 17 A25 25 0 0 0 138 67" stroke="#da9c65" stroke-width="8" fill="none"/><path d="M142 17 A25 25 0 0 1 142 67" stroke="#b47b52" stroke-width="8" fill="none"/><line x1="140" y1="28" x2="140" y2="56" stroke="var(--dim)"/></g><rect x="98" y="35" width="14" height="14" rx="2" fill="#6f8189"/><rect x="168" y="35" width="14" height="14" rx="2" fill="#6f8189"/>` +
      txt(78, 63, '固定碳刷') +
      txt(208, 63, '固定碳刷') +
      txt(140, 90, '铜片随轴旋转 · 两片之间绝缘');
  } else if (m === 'induction') {
    svg += line(70, 23, 218, 23, 'var(--dim)') + line(70, 68, 218, 68, 'var(--dim)');
    for (let i = 0; i < 6; i++) svg += line(72 + i * 28, 23, 65 + i * 28, 68, 'var(--muted)');
    svg +=
      txt(141, 12, '导条经两端短路环闭合') +
      txt(140, 89, `磁场 ${Math.round(values().ns)} rpm ＞ 转子 ${Math.round(values().nr)} rpm`);
    const fa = state.theta,
      ra = state.rot;
    svg += `<circle cx="34" cy="47" r="18" fill="none" stroke="var(--muted)"/><g transform="rotate(${(fa * 180) / Math.PI} 34 47)"><path d="M34 47 V29 l-4 6 M34 29 l4 6" fill="none" stroke="var(--orange)" stroke-width="2"/></g><line x1="34" y1="47" x2="${34 + 14 * Math.sin(ra)}" y2="${47 - 14 * Math.cos(ra)}" stroke="var(--text)" stroke-width="2"/>`;
    for (let i = 0; i < 6; i++) {
      const t = ((state.theta - state.rot) / TAU + i / 6) % 1;
      svg += `<circle cx="${72 + i * 28 - 7 * t}" cy="${23 + t * 45}" r="2.5" fill="var(--orange)"/>`;
    }
  } else {
    svg +=
      `<rect x="35" y="16" width="145" height="47" rx="4" fill="#e3c66b" opacity="${0.12 + 0.5 * Math.abs(c[0])}"/><rect x="183" y="16" width="62" height="47" rx="4" fill="#80dbb0" opacity="${0.12 + 0.6 * Math.abs(c[1])}"/><rect x="178" y="12" width="72" height="55" rx="8" fill="none" stroke="var(--orange)" stroke-width="3"/>` +
      txt(109, 43, '未罩极区', 'var(--text)') +
      txt(214, 43, '罩极区', 'var(--text)') +
      txt(140, 89, '局部磁通峰值：未罩极区 → 罩极区');
  }
  return `<svg class="circuit-diagram" viewBox="0 0 285 100" role="img" aria-label="${m === 'bldc' ? '当前换相开关状态' : m === 'capacitor' ? '主绕组与串联电容的副绕组支路' : m === 'brushed' ? '固定电刷与旋转分段换向器' : m === 'induction' ? '闭合鼠笼与转速差' : m === 'shaded' ? '未罩极区与罩极区磁通时序' : '三相逆变桥结构'}">${svg}</svg>`;
}
function motorHint() {
  if (!drawSection) return selected.hint;
  if (state.motor === 'brushed') return '红蓝两极固定在定子上。转动的是中间的电枢线圈，正负号每半圈交换一次。';
  if (state.motor === 'induction') return '提高负载，黄色磁场指针更快地超越转子上的青色标记。转差表示速度差的比例。';
  return selected.hint;
}
function changeMotor() {
  window.onMotorEntry?.();
  cancelSpeech();
  teaching.auto = false;
  teaching.step = 0;
  teaching.elapsed = 0;
  teaching.seen.clear();
  teaching.overview = true;
  teaching.showcase = !reducedMotion;
  teaching.showcaseElapsed = 0;
  state.playing = !reducedMotion;
  state.field = true;
  state.explode = 0;
  $('#field').checked = true;
  $('#courseSteps').replaceChildren();
  courses[state.motor].forEach((scene, i) => {
    const b = document.createElement('button');
    b.dataset.lesson = i;
    b.setAttribute('aria-label', '第 ' + (i + 1) + ' 步，' + scene.title);
    b.setAttribute('aria-pressed', 'false');
    b.textContent = String(i + 1).padStart(2, '0');
    b.onclick = () => goLesson(i);
    $('#courseSteps').append(b);
  });
  $('#courseCount').textContent = '导览 / 08';
  $('#chapter').textContent = '观察运行过程';
  $('#courseTitle').textContent = selected.name;
  $('#courseBody').textContent = selected.comm + '。常见用途包括' + selected.usage + '。';
  $('#courseWatch').textContent = selected.sub + (engine ? '。转动模型观察剖面，切换到轴向观察可看到完整的定子环。' : '。用步进键比较定子和转子的运动。');
  $('#courseWhy').textContent = selected.relation + '。选择上方步骤，逐层观察结构和运动。';
  if (drawSection) $('#fieldKey').textContent = state.motor === 'shaded' ? '红蓝表示局部磁通方向' : '金色箭头表示磁场';
  $('#guideText').textContent = motorHint();
  $('#guideLabel').textContent = '运行导览';
  engine?.build();
  renderPartList();
  renderQuiz();
  setMode('cutaway');
  selectPart(null);
  $('#view').value = 'orbit';
  engine?.setView('orbit');
  if (state.motor === 'pmsm' || state.motor === 'bldc')
    state.rot = phaseAngle() - (values().angle * Math.PI) / 180;
  const chosen = $('.motorbutton.active'),
    list = $('#motorlist');
  if (chosen && list.scrollWidth > list.clientWidth) {
    const item = chosen.getBoundingClientRect(),
      box = list.getBoundingClientRect();
    list.scrollLeft += item.left - box.left - (box.width - item.width) / 2;
  }
  updateMetrics();
  updateMechanism();
  updateCourseTransport();
  window.updateSceneCaption?.();
}
window.lab = { changeMotor, manual, engine, teaching, goLesson };
if (engine) {
  engine.onSelect = (id) => {
    manual();
    selectPart(id);
  };
  engine.onInspect = (factor, reset) => {
    manual();
    if (reset) $('#view').value = 'orbit';
  };
}
function updateMechanism() {
  const m = state.motor,
    cur = currents(state.theta),
    brush = m === 'brushed',
    shade = m === 'shaded',
    cap = m === 'capacitor';
  const chain = brush
    ? ['直流', '碳刷', '换向器', '转子']
    : shade
      ? ['主磁通', '铜环感应', '局部滞后']
      : cap
        ? ['主相', '电容副相', '椭圆场']
        : ['电源', '三相电流', m === 'induction' ? '鼠笼感应' : '永磁转子'];
  const names = brush ? ['线圈电流'] : shade ? ['主磁通', '罩极磁通'] : cap ? ['主相', '副相'] : ['A', 'B', 'C'];
  $('#mechanism').innerHTML =
    circuitDiagram() +
    `<div class="circuit-path">${chain.map((s, i) => (i ? '<span>→</span>' : '') + `<b class="${state.playing ? 'lit' : ''}">${s}</b>`).join('')}</div><div class="phase-cells">${names
      .map((n, i) => {
        const v = cur[i];
        return `<div class="phase-cell ${v > 0.08 ? 'pos' : v < -0.08 ? 'neg' : 'off'}">${n} ${m === 'bldc' ? (v > 0 ? '流入 +' : v < 0 ? '流出 −' : '悬空') : v.toFixed(2)}</div>`;
      })
      .join('')}</div>`;
  $('#angleBadge').textContent = shade
    ? '局部磁通示意 · 非圆形旋转场'
    : m === 'bldc'
      ? `第 ${sector(state.theta) + 1} / 6 拍 · ${seqNames[sector(state.theta)]}`
      : `两极 p=1 · 电角度 ${Math.round(((((state.theta % TAU) + TAU) % TAU) / TAU) * 360)}°`;
}
$$('[data-tab]').forEach(
  (b) =>
    (b.onclick = () => {
      state.tab = b.dataset.tab;
      $$('[data-tab]').forEach((x) => {
        x.classList.toggle('active', x === b);
        x.setAttribute('aria-selected', x === b);
      });
      renderLesson();
    }),
);
$('#play').onclick = () => {
  manual();
  state.playing = !state.playing;
  updateMetrics();
  updateSceneCaption();
};
$('#step').onclick = () => {
  manual();
  state.playing = false;
  state.theta = (state.theta + TAU / 6) % TAU;
  state.rot += (TAU / 6) * (isInd() ? 1 - values().s : 1);
  if (!isInd() && state.motor !== 'brushed') state.rot = phaseAngle() - (values().angle * Math.PI) / 180;
  updateMetrics();
  updateMechanism();
  updateSceneCaption();
};
$('#reset').onclick = () => {
  state.load = 40;
  state.freq = 25;
  state.speed = 1;
  $('#load').value = 40;
  $('#frequency').value = 25;
  $('#loadOut').textContent = '40%';
  $('#speed').value = '1';
  goLesson(0);
};
for (const control of $$('.controls input, .controls select')) {
  control.addEventListener('input', manual);
  control.addEventListener('change', manual);
}
$('#frequency').oninput = (e) => {
  state.freq = +e.target.value;
  updateMetrics();
};
$('#load').oninput = (e) => {
  state.load = +e.target.value;
  if (!state.playing && (state.motor === 'bldc' || state.motor === 'pmsm'))
    state.rot = phaseAngle() - (values().angle * Math.PI) / 180;
  $('#loadOut').textContent = state.load + '%';
  updateMetrics();
};
$('#explode').oninput = (e) => {
  manual();
  const distance = +e.target.value;
  const mode = distance > 0 ? 'exploded' : 'cutaway';
  if (engine?.mode !== mode) setMode(mode);
  state.explode = distance / 100;
  $('#explode').value = distance;
  $('#explodeOut').textContent = distance + '%';
  engine?.fit();
};
for (const key of ['field', 'labels', 'section', 'particles']) {
  $('#' + key).onchange = (e) => {
    state[key] = e.target.checked;
    if (key === 'labels' || key === 'section') engine?.fit();
    if (key === 'section' && state.explode === 0) {
      setMode(state.section ? 'cutaway' : 'assembled');
      selectPart(null);
    }
  };
}
$('#fan').onchange = (e) => {
  state.fan = e.target.checked;
  renderPartList();
  selectPart(!state.fan && teaching.selected === 'fan' ? null : teaching.selected);
  engine?.fit();
};
$('#speed').onchange = (e) => (state.speed = +e.target.value);
$('#view').onchange = (e) => {
  manual();
  engine?.setView(e.target.value);
};
$('#zoomIn').onclick = () => engine?.zoomBy(1 / 1.16);
$('#zoomOut').onclick = () => engine?.zoomBy(1.16);
$('#resetView').onclick = () => {
  manual();
  $('#view').value = 'orbit';
  engine?.setView('orbit');
};
$('#fitView').onclick = () => {
  manual();
  engine?.fit();
};
$$('[data-mode]').forEach(
  (b) =>
    (b.onclick = () => {
      manual();
      setMode(b.dataset.mode);
      selectPart(null);
      engine?.setView($('#view').value);
    }),
);
$('#clearPart').onclick = () => {
  manual();
  selectPart(null);
};
$('#isolatePart').onclick = () => {
  manual();
  if (!teaching.selected) return;
  teaching.isolated = !teaching.isolated;
  engine?.select(teaching.selected, teaching.isolated);
  $('#isolatePart').textContent = teaching.isolated ? '返回完整模型' : '单独查看';
  $('#isolatePart').setAttribute('aria-pressed', teaching.isolated);
  $('#scene').scrollIntoView({ behavior: reducedMotion ? 'instant' : 'smooth', block: 'center' });
};
$('#previousLesson').onclick = () => goLesson(teaching.step - 1);
$('#nextLesson').onclick = () => goLesson(teaching.overview ? 0 : teaching.step + 1);
function startLesson(index) {
  window.onTourStart?.();
  teaching.showcase = false;
  teaching.auto = true;
  goLesson(index, true);
}
$('#autoLesson').onclick = () => {
  if (teaching.auto) {
    manual();
    state.playing = false;
    updateMetrics();
    updateSceneCaption();
  } else startLesson(teaching.step === 7 ? 0 : teaching.step);
};
$('#voice').onchange = (e) => {
  teaching.voice = e.target.checked;
  if (teaching.voice) speak();
  else {
    cancelSpeech();
    $('#voiceStatus').textContent = '语音已关闭 · 可继续阅读讲解';
  }
};
if (!('speechSynthesis' in window)) {
  $('#voice').disabled = true;
  $('#voiceStatus').textContent = '浏览器不支持语音，文字讲解可用';
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    manual();
    previousTime = 0;
  }
});
$('#fullView').onclick = () => {
  const panel = $('.workspace'),
    on = panel.classList.toggle('expanded');
  document.body.classList.toggle('lab-expanded', on);
  $('#fullView').textContent = on ? '收起 ×' : '放大 ⛶';
  $('#fullView').setAttribute('aria-pressed', String(on));
  $('#fullView').title = on ? '收起实验台' : '放大实验台';
  // Keep Tab and screen-reader navigation within the expanded bench.
  for (const item of $$('.lab-bar, main > :not(.workspace), .lab-directory, .site-foot, .to-top, .skip'))
    item.inert = on;
  if (on) panel.scrollTop = 0;
  engine?.resize();
};
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && $('.workspace').classList.contains('expanded')) $('#fullView').click();
  if (
    !e.defaultPrevented &&
    !e.repeat &&
    sceneVisible &&
    e.code === 'Space' &&
    !['INPUT', 'BUTTON', 'SELECT', 'SUMMARY', 'A', 'TEXTAREA'].includes(document.activeElement.tagName)
  ) {
    e.preventDefault();
    $('#play').click();
  }
});
let previousTime = 0,
  metricsTime = 0,
  diagramKey = '',
  waveKey = '';
new ResizeObserver(() => {
  waveKey = '';
}).observe($('#wave'));
function animateScene(ts) {
  const elapsed = previousTime ? Math.max(0, (ts - previousTime) / 1000) : 0,
    dt = Math.min(elapsed, 0.05);
  previousTime = ts;
  if (!document.hidden && window.updateComparison) window.updateComparison(dt, elapsed);
  if (!document.hidden && sceneVisible) {
    const v = values();
    if (state.playing) {
      const speed = (0.08 + state.freq / 100) * TAU * state.speed;
      state.theta += dt * speed;
      if (isInd()) state.rot += dt * speed * (1 - v.s);
      else if (state.motor === 'brushed') state.rot += dt * speed * (1 - (0.24 * state.load) / 100);
      else if (state.motor === 'pmsm') state.rot = state.theta - (v.angle * Math.PI) / 180;
      else {
        const target = phaseAngle() - (v.angle * Math.PI) / 180;
        state.rot += Math.atan2(Math.sin(target - state.rot), Math.cos(target - state.rot)) * Math.min(1, dt * 10);
      }
    }
    window.updateDirector?.(elapsed, dt);
    if (teaching.auto) {
      teaching.elapsed += elapsed;
      $('#courseProgress').style.width = Math.min(100, (teaching.elapsed / teaching.duration) * 100) + '%';
      if (teaching.elapsed >= teaching.duration && !teaching.spoken) {
        if (teaching.step < 7) goLesson(teaching.step + 1, true);
        else {
          teaching.auto = false;
          teaching.showcase = true;
          teaching.showcaseElapsed = 0;
          state.playing = true;
          updateCourseTransport();
          updateSceneCaption();
          $('#voiceStatus').textContent = '本机讲解完成 · 即将进入下一种电机';
        }
      }
    } else {
      const progress = teaching.overview ? '0%' : ((teaching.step + 1) / 8) * 100 + '%';
      if ($('#courseProgress').style.width !== progress) $('#courseProgress').style.width = progress;
    }
    engine?.update(dt);
    drawSection?.();
    const key = [state.motor, state.theta, state.rot, state.freq, state.load, state.playing].join('/');
    const waveStyle = key + document.documentElement.dataset.theme;
    if (waveKey !== waveStyle) {
      waveKey = waveStyle;
      drawWave();
    }
    if (diagramKey !== key && (!state.playing || ts - metricsTime > 160)) {
      diagramKey = key;
      metricsTime = ts;
      updateMetrics();
      updateMechanism();
    }
  }
  requestAnimationFrame(animateScene);
}

motion.addEventListener('change', (e) => {
  reducedMotion = e.matches;
  if (reducedMotion) {
    manual();
    state.playing = false;
    updateMetrics();
    updateSceneCaption();
    window.setComparisonPlaying?.(false);
  }
});
function initTheme() {
  window.CZLLabTheme.mount((theme) => engine?.setTheme?.(theme));
}
initTheme();
choose('bldc');
energy();
requestAnimationFrame(animateScene);
