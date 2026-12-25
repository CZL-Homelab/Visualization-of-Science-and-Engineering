/* Timed editorial direction. Camera and captions follow the same lesson clock. */
let showcaseVisited = false,
  directorStep = -1,
  cameraSeed = 0;
window.onMotorEntry = () => {
  showcaseVisited = false;
};
window.onTourStart = () => {
  showcaseVisited = true;
};
window.updateSceneCaption = () => {
  const s = courses[state.motor][teaching.step];
  $('#captionStep').textContent = teaching.showcase
    ? showcaseVisited
      ? '运行全景 · 随后切换电机'
      : '运行全景 · 随后自动讲解'
    : teaching.overview
      ? '运行导览 · 手动观察'
      : '第 ' + (teaching.step + 1) + ' 幕 / 8　' + s.title;
  $('#captionText').textContent = teaching.overview || teaching.showcase ? motorHint() : s.watch;
  $('#holdDemo').textContent = state.playing ? '暂停演示' : '继续演示';
  $('#holdDemo').setAttribute('aria-pressed', String(state.playing));
  directorStep = -1;
};
$('#startFullTour').onclick = () => startLesson(0);
$('#holdDemo').onclick = () => $('#play').click();
window.updateDirector = (elapsed, dt) => {
  if (teaching.showcase) {
    teaching.showcaseElapsed += elapsed;
    if (teaching.showcaseElapsed > 12) {
      if (showcaseVisited) {
        const i = motors.findIndex((m) => m.id === state.motor);
        choose(motors[(i + 1) % 6].id);
        showcaseVisited = false;
      } else {
        startLesson(0);
      }
    }
  }
  if (teaching.auto && !reducedMotion && engine && !engine.controlsTouched) {
    if (directorStep !== teaching.step) {
      directorStep = teaching.step;
      cameraSeed = engine.desired.az;
    }
    if (courses[state.motor][teaching.step].view === 'orbit') {
      engine.desired.az =
        cameraSeed + Math.sin(Math.min(1, teaching.elapsed / teaching.duration) * Math.PI) * 0.13;
    }
    if (teaching.step === 0) state.explode = 0.25 + 0.63 * Math.min(1, teaching.elapsed / 8);
    if (teaching.step === 1) state.explode = 0.65 + 0.35 * Math.min(1, teaching.elapsed / 7);
    $('#explode').value = Math.round(state.explode * 100);
    $('#explodeOut').textContent = Math.round(state.explode * 100) + '%';
  }
};
const comparisonPairs = [
  {
    name: '六步 BLDC ↔ 正弦 PMSM',
    a: 'bldc',
    b: 'pmsm',
    rows: [
      [
        '同样是永磁转子、三相定子。先沿轴向逐层拆开。',
        '外形与左侧十分相近；结构外观不能直接告诉你控制方式。',
        '先看相同点：磁体在转子，铜线圈固定在定子。',
      ],
      [
        '两相导通、一相悬空；相电流按六种组合切换。',
        '三相电流连续变化，时间相差 120°；明暗表示当前幅值。',
        '观察相同区域的线圈：阶梯变化与连续渐变。',
      ],
      [
        '黄色磁场每 60°电角度换一个方向。',
        '三相磁动势相加，黄色合成矢量平滑旋转。',
        '同样的绕组区域，不同的电流波形带来不同的磁场运动。',
      ],
      [
        '转子靠转矩与惯性平滑跟随，不与矢量同时跳动。',
        '转子与基波场同速旋转，保持稳定磁轴夹角。',
        '不要把六步磁场的跳变当成真实转子的突然跳动。',
      ],
      [
        '增加负载，教学模型增大跟随角设定。',
        '增加负载，教学模型增大磁轴夹角，稳态转速仍同步。',
        '此处比较控制特征，未模拟真实电流环或过载失步。',
      ],
      [
        '直流母线 → 六步逆变 → 定子场 → 永磁转子。',
        '直流母线 → 正弦电流控制 → 定子场 → 永磁转子。',
        '记住：结构可相近，驱动策略与电流形状不同。',
      ],
    ],
  },
  {
    name: '永磁同步 ↔ 鼠笼异步',
    a: 'pmsm',
    b: 'induction',
    rows: [
      [
        '三相绕组的内部，是红蓝永磁体。',
        '相似的三相绕组内部，是导条、端环和叠片铁芯。',
        '先把视线固定在转子：永久磁铁与闭合导电笼架。',
      ],
      [
        '定子三相电流建立旋转场。',
        '同样的平衡三相电流建立旋转场。',
        '定子这部分可以非常相似，区别在转子如何建立磁场。',
      ],
      [
        '定子场连续转动，永磁体已经提供转子主磁场。',
        '旋转场相对导条运动，感应电动势与转子电流。',
        '比较转子：左侧无需靠转差来建立主磁场。',
      ],
      [
        '白色转子磁轴与黄色场轴保持夹角。',
        '黄色场轴不断超过白色转子标记。',
        '固定落后角与持续速度差，是两个不同概念。',
      ],
      [
        '加负载后夹角增大，同步转速保持不变。',
        '加负载后转差增大，机械转速略降。',
        '两侧同频率、同负载指令：观察角度变化和速度变化的区别。',
      ],
      [
        '电流 → 旋转场 → 永磁转子受到转矩。',
        '电流 → 旋转场 → 鼠笼感应电流 → 转矩。',
        '同步：同平均转速；异步电动：需要转差。',
      ],
    ],
  },
  {
    name: '电容运转 ↔ 罩极启动',
    a: 'capacitor',
    b: 'shaded',
    rows: [
      [
        '主副绕组、电容与鼠笼转子。',
        '主绕组、局部闭合铜环与鼠笼转子。',
        '两侧都可用单相电，但制造方向性的办法不同。',
      ],
      [
        '主副绕组空间错开；电容使电流时间错相。',
        '主绕组产生交变磁通，铜环里感应出电流。',
        '左侧看两组绕组；右侧看同一磁极上的局部铜环。',
      ],
      [
        '两组错相磁动势合成椭圆旋转场。',
        '未罩极和罩极区域的磁通峰值先后增强。',
        '左侧看矢量轨迹，右侧看局部时序，不能都画成圆形三相场。',
      ],
      [
        '合成磁场在鼠笼导条中感应电流并产生转矩。',
        '局部扫动趋势在鼠笼中感应电流并产生转矩。',
        '转子原理相似，差别主要来自定子建立方向性的方法。',
      ],
      [
        '运行电容持续连接，真实相位差随工况变化。',
        '短路铜环持续产生感应作用，同时存在额外损耗。',
        '这里没有模拟电容失效或真实启动转矩曲线。',
      ],
      [
        '空间错开 + 时间错相 → 定向场 → 鼠笼。',
        '闭合铜环 → 局部磁通滞后 → 扫动场 → 鼠笼。',
        '把关键差别记在电容支路与罩极铜环的位置上。',
      ],
    ],
  },
  {
    name: '有刷直流 ↔ 无刷直流',
    a: 'brushed',
    b: 'bldc',
    rows: [
      [
        '永久磁铁固定，通电铜线圈随轴旋转。',
        '通电线圈固定，永久磁铁随轴旋转。',
        '看相同的内外区域：线圈与磁铁的位置交换。',
      ],
      [
        '直流从固定碳刷，经过铜片进入转子线圈。',
        '直流经过电子逆变桥进入固定定子绕组。',
        '左侧必须跨越滑动接触界面；右侧由半导体开关供电。',
      ],
      [
        '定子磁场固定，转子线圈电流每半圈反向。',
        '定子磁场按换相顺序前进，转子磁体跟随。',
        '左侧固定场与机械换向；右侧电子换相与移动场。',
      ],
      [
        '换向器与线圈旋转，碳刷与磁铁不转。',
        '轴与永磁体旋转，绕组与电子驱动器不转。',
        '按固定件和旋转件重新认一次每一个部件。',
      ],
      [
        '电压、反电动势、电阻与负载共同影响转速。',
        '换相频率与极数关联目标稳态转速。',
        '这里的调速输入不同，不能把两个“频率”标签当成同一种电源条件。',
      ],
      [
        '电源 → 电刷 → 换向器 → 旋转线圈 → 转矩。',
        '电源 → 电子开关 → 固定线圈 → 永磁转子。',
        '无刷去除了机械接触换向，仍需要有序改变电流。',
      ],
    ],
  },
];
let comp = { pair: 0, stage: 0, time: 0, playing: !reducedMotion, visible: false, engines: [], sections: [], states: [] };
function motorContext(snapshot, fn) {
  const save = { ...state };
  Object.assign(state, snapshot);
  try {
    return fn();
  } finally {
    Object.assign(state, save);
  }
}
function prepareComparison() {
  if (!comp.engines.length) {
    const views = ['Left', 'Right'].map(side => motorView($('#compare' + side), $('#compare' + side + 'Labels')));
    comp.engines = views.map(view => view.engine);
    comp.sections = views.map(view => view.draw);
    if (comp.sections.some(Boolean)) {
      $('#comparisonStudio .sectiontop small').textContent = 'WebGL 不可用的视图以二维轴向图展示';
      $('#comparisonStudio .smallnote span').hidden = true;
    }
  }
  const pair = comparisonPairs[comp.pair];
  comp.states = [pair.a, pair.b].map((motor) => ({
    ...state,
    motor,
    theta: 0,
    rot: 0,
    load: 40,
    freq: 25,
    explode: 0.8,
    field: true,
    labels: true,
    fan: false,
    section: true,
    playing: comp.playing,
    particles: true,
  }));
  comp.engines.forEach((e, i) => {
    if (!e) return;
    motorContext(comp.states[i], () => e.build());
    e.onInspect = (factor, reset) => {
      setComparisonPlaying(false);
      const other = comp.engines[1 - i];
      if (!other) return;
      if (reset) {
        motorContext(comp.states[1 - i], () => other.setView('orbit'));
        return;
      }
      other.controlsTouched = true;
      other.desired.az = e.desired.az;
      other.desired.el = e.desired.el;
      if (factor) other.desired.distance = THREE.MathUtils.clamp(other.desired.distance * factor, 1.7, 62);
    };
  });
  $('#compareLeftTitle').textContent = motors.find((m) => m.id === pair.a).name;
  $('#compareRightTitle').textContent = motors.find((m) => m.id === pair.b).name;
  setComparisonStage(0);
}
function setComparisonStage(index) {
  comp.stage = (index + 6) % 6;
  // A manual change should show the loaded condition on the first still frame.
  comp.time = comp.stage === 4 && !comp.playing ? 10 : 0;
  const row = comparisonPairs[comp.pair].rows[comp.stage];
  $('#compareLeftCopy').textContent = row[0];
  $('#compareRightCopy').textContent = row[1];
  $('#compareConclusion').textContent = row[2];
  $('#compareStage').textContent =
    `0${comp.stage + 1} / 06 · ${['拆开结构', '电流路径', '磁场形成', '转子运动', '增加负载', '能量链条'][comp.stage]}`;
  comp.engines.forEach((e, i) =>
    motorContext(comp.states[i], () => {
      e?.setMode(comp.stage === 0 ? 'exploded' : 'cutaway');
      comp.states[i].explode = state.explode;
      comp.states[i].section = state.section;
      comp.states[i].load = state.load = comparisonLoad();
      comp.states[i].field = comp.stage >= 1;
      if (!comp.playing && (state.motor === 'pmsm' || state.motor === 'bldc'))
        comp.states[i].rot = phaseAngle() - (values().angle * Math.PI) / 180;
      updateComparisonMeter(i);
      if (!e) return;
      e.setView(comp.stage >= 2 && comp.stage <= 4 ? 'front' : 'orbit');
      e.select(comp.stage === 1 ? 'windings' : null);
      e.isolated = false;
    }),
  );
}
const meters = ['Left', 'Right'].map(side => {
  const root = $('#compare' + side + 'Meter');
  const [load, rotor, condition] = root.querySelectorAll('dd');
  return { load, rotor, condition, label: root.querySelector('div:last-child dt') };
});
function updateComparisonMeter(i) {
  const meter = meters[i], p = workingPoint();
  meter.load.textContent = Math.round(state.load) + '%';
  meter.rotor.textContent = p.rotor + ' rpm';
  meter.label.textContent = p.label;
  meter.condition.textContent = p.value + p.unit;
}
function comparisonLoad() {
  return comp.stage === 4 ? Math.min(100, 40 + comp.time * 4) : 40;
}
function updateComparison(dt, elapsed) {
  if (!comp.visible || !comp.engines.length) return;
  if (comp.playing) {
    comp.time += elapsed;
    if (comp.time > 16) setComparisonStage(comp.stage + 1);
  }
  comp.engines.forEach((e, i) => {
    const s = comp.states[i];
    motorContext(s, () => {
      state.playing = comp.playing;
      state.load = comparisonLoad();
      if (state.load !== s.load) updateComparisonMeter(i);
      if (state.playing) {
        const d = dt * TAU * 0.18;
        state.theta += d;
        if (isInd()) state.rot += d * (1 - values().s);
        else if (state.motor === 'brushed') state.rot += d * (1 - (0.24 * state.load) / 100);
        else if (state.motor === 'pmsm') state.rot = state.theta - (values().angle * Math.PI) / 180;
        else {
          const target = phaseAngle() - (values().angle * Math.PI) / 180;
          state.rot +=
            Math.atan2(Math.sin(target - state.rot), Math.cos(target - state.rot)) * Math.min(1, dt * 10);
        }
      }
      state.field = comp.stage >= 1;
      if (e) e.update(dt);
      else comp.sections[i]();
      Object.assign(s, state);
    });
  });
}
$('#pairPicker').innerHTML = comparisonPairs
  .map((p, i) => `<button data-pair="${i}" aria-pressed="${!i}">${p.name}</button>`)
  .join('');
$$('[data-pair]').forEach(
  (b) =>
    (b.onclick = () => {
      setComparisonPlaying(false);
      comp.pair = +b.dataset.pair;
      $$('[data-pair]').forEach((x) => x.setAttribute('aria-pressed', x === b));
      prepareComparison();
    }),
);
$('#comparePrev').onclick = () => {
  setComparisonPlaying(false);
  setComparisonStage(comp.stage - 1);
};
$('#compareNext').onclick = () => {
  setComparisonPlaying(false);
  setComparisonStage(comp.stage + 1);
};
function setComparisonPlaying(playing) {
  comp.playing = playing;
  $('#comparePlay').textContent = playing ? 'Ⅱ 暂停对比' : '▶ 播放对比';
  $('#comparePlay').setAttribute('aria-pressed', String(playing));
}
setComparisonPlaying(comp.playing);
$('#comparePlay').onclick = () => setComparisonPlaying(!comp.playing);
$('#compareRestart').onclick = () => {
  setComparisonPlaying(true);
  setComparisonStage(0);
};
window.addEventListener('czl:theme', () => {
  comp.engines.forEach((engine) => engine?.setTheme(document.documentElement.dataset.theme));
});
new IntersectionObserver(
  (entries) => {
    comp.visible = entries[0].isIntersecting;
    if (comp.visible && !comp.engines.length) prepareComparison();
  },
  { rootMargin: '150px' },
).observe($('#comparisonStudio'));
updateSceneCaption();
