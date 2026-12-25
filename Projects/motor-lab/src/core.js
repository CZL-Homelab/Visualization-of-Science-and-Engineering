
'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],TAU=Math.PI*2;
const motors=[
{id:'bldc',name:'无刷直流电机',en:'BLDC · 六步换相',sub:'定子线圈 + 永磁转子 + 电子换相',rotor:'永磁体',comm:'电子六步换相',relation:'稳态与基波磁场同步',usage:'高效调速风扇、无人机；需要驱动器',hint:'观察 A、B、C 相的六步通电顺序。步进时，黄色磁场指针每次跳转 60°，永磁转子继续跟随。'},
{id:'brushed',name:'有刷直流电机',en:'DC · 机械换向',sub:'永磁定子 + 转子线圈 + 电刷 / 换向器',rotor:'外部电源经电刷供给绕组',comm:'电刷与分段换向器机械反接',relation:'不由电网频率直接锁定',usage:'小玩具、传统电动工具；有磨损与电火花',hint:'注意碳刷固定不动，铜片换向器随轴旋转。转子绕组在经过中性面时改变电流方向。'},
{id:'pmsm',name:'永磁同步电机',en:'PMSM · 正弦驱动',sub:'三相正弦电流 + 永磁转子',rotor:'永磁体',comm:'逆变器生成正弦三相电流',relation:'稳态 n = nₛ，负载角可变',usage:'伺服、变频空调、电驱；转矩较平滑',hint:'提高负载：转子仍与磁场同速，但磁轴间的夹角增大。同步不等于两个磁轴必须重合。'},
{id:'induction',name:'三相异步电机',en:'AC · 鼠笼感应',sub:'三相旋转磁场 + 鼠笼转子感应电流',rotor:'定子磁场在鼠笼中感应电流',comm:'三相电流天然形成旋转磁场',relation:'电动时 n < nₛ，存在转差',usage:'泵、工业风机；耐用，效率可很高',hint:'提高负载，转差增加。黄色磁场指针逐渐超越转子上的白色标记；注意转差不是固定相位差。'},
{id:'capacitor',name:'单相电容电机',en:'AC · 电容运转',sub:'主 / 副绕组 + 运行电容 + 鼠笼转子',rotor:'感应电流',comm:'电容使主副绕组电流错相',relation:'异步运行；磁场可含反向分量',usage:'传统落地扇、吊扇；绕组与电容配合',hint:'主副绕组在空间错开，电流在时间上错相。真实相位差由电容、绕组和负载共同决定，这里以 70° 示意。'},
{id:'shaded',name:'罩极电机',en:'AC · 罩极启动',sub:'主线圈 + 短路铜环 + 鼠笼转子',rotor:'感应电流',comm:'罩极铜环使局部磁通滞后',relation:'异步；启动转矩较弱',usage:'小型排风设备；便宜、损耗通常较大',hint:'金色闭合铜环只包围磁极的一部分。局部磁通滞后，使磁通峰值从未罩极区向罩极区移动。'}];
const state={motor:'bldc',playing:!matchMedia('(prefers-reduced-motion: reduce)').matches,theta:0,rot:0,freq:25,load:40,explode:.62,field:true,labels:true,particles:true,fan:false,section:true,yaw:-.28,pitch:.55,zoom:1,speed:1,tab:'structure'};
let selected=motors[0],frame,last=0;
const seq=[[1,-1,0],[1,0,-1],[0,1,-1],[-1,1,0],[-1,0,1],[0,-1,1]],seqNames=['A+ B−','A+ C−','B+ C−','B+ A−','C+ A−','C+ B−'];
function sector(t) {
  // Snap only round-off at commutation boundaries. Adding a full turn before
  // flooring can otherwise put an exact 60° step back in the previous sector.
  const steps = t / (TAU / 6);
  const index = Math.floor(steps + 1e-10);
  return (index % 6 + 6) % 6;
}
function isInd(){return ['induction','capacitor','shaded'].includes(state.motor)}
function values(){let ns=60*state.freq;let s=state.motor==='induction'?.015+.09*state.load/100:state.motor==='capacitor'?.05+.20*state.load/100:state.motor==='shaded'?.12+.32*state.load/100:0;let nr=isInd()?ns*(1-s):ns; if(state.motor==='brushed')nr=state.freq/60*3000*(1-.24*state.load/100);return {ns,nr,s,angle:15+state.load*.32}}
function currents(t){if(state.motor==='bldc')return seq[sector(t)];if(state.motor==='brushed')return [Math.cos(state.rot)>=0?1:-1,0,0];if(state.motor==='capacitor')return [Math.cos(t),.8*Math.cos(t-70*Math.PI/180),0];if(state.motor==='shaded')return [Math.cos(t),.55*Math.cos(t-.7),0];return [0,1,2].map(i=>Math.cos(t-i*TAU/3))}
function phaseAngle(){return state.motor==='bldc'?sector(state.theta)*Math.PI/3-Math.PI/6:state.theta}
// View the positive shaft end. Zero is up, positive angles turn towards +z.
// The shaded pole has two local fluxes instead of a single revolving field.
function motorField(cur) {
  if (state.motor === 'shaded') return { angle: 0, length: 0 };
  if (state.motor === 'brushed') return { angle: Math.PI, length: 1 };
  if (state.motor === 'capacitor')
    return { angle: Math.atan2(cur[1], cur[0]), length: Math.max(0.1, Math.hypot(cur[0], cur[1])) };
  return { angle: phaseAngle(), length: 1 };
}
function workingPoint() {
  const v = values(), brush = state.motor === 'brushed';
  return {
    field: brush ? '—' : Math.round(v.ns),
    rotor: Math.round(v.nr),
    label: isInd() ? '转差率' : brush ? '换向方式' : state.motor === 'bldc' ? '跟随角设定' : '负载角',
    unit: isInd() ? '%' : brush ? '' : '°',
    value: isInd() ? (v.s * 100).toFixed(1) : brush ? '机械' : Math.round(v.angle)
  };
}
function updateMetrics(){
  const point = workingPoint(), brush = state.motor === 'brushed';
  $('#ns').textContent = point.field;
  $('#nr').textContent = point.rotor;
  $('#thirdLabel').textContent = point.label;
  $('#thirdUnit').textContent = point.unit;
  $('#slip').textContent = point.value;
  $('#status').textContent = selected.comm.includes('六步') ? '电子六步换相' : brush ? '碳刷接触供电' : isInd() ? '感应产生转矩' : '同步运行';
  $('#phaseLabel').textContent = state.motor === 'bldc' ? seqNames[sector(state.theta)]
    : brush ? (Math.cos(state.rot) >= 0 ? '转子电流 +' : '转子电流 −')
    : state.motor === 'capacitor' ? '主相 / 副相' : state.motor === 'shaded' ? '主磁通 / 滞后磁通' : 'A / B / C';
  $('#waveLabel').textContent = brush ? '转子线圈电流 · 示意' : state.motor === 'shaded' ? '局部磁通 · 归一化' : '相电流 · 归一化';
  $('#freqLabel').textContent = brush ? '等效电压指令' : '电气频率';
  $('#freqOut').textContent = brush ? Math.round(state.freq / 60 * 100) + '%' : state.freq + ' Hz';
  $('#play').textContent = state.playing ? 'Ⅱ 暂停' : '▶ 运行';
  $('#play').setAttribute('aria-pressed', state.playing);
}
function choose(id){state.motor=id;selected=motors.find(m=>m.id===id);state.theta=0;state.rot=0;$('#motorTitle').textContent=selected.name;$('#motorSubtitle').textContent=selected.sub;$('#guideText').textContent=selected.hint;$$('.motorbutton').forEach(b=>{b.classList.toggle('active',b.dataset.motor===id);b.setAttribute('aria-pressed',b.dataset.motor===id)});renderLesson();updateMetrics();if(window.lab)lab.changeMotor(id);}
$('#motorlist').innerHTML=motors.map((m,i)=>`<button class="motorbutton" data-motor="${m.id}" aria-pressed="false"><span class="num">0${i+1}</span><span><strong>${m.name}</strong><small>${m.en}</small></span></button>`).join('');
$$('.motorbutton').forEach(b=>b.onclick=()=>choose(b.dataset.motor));
$('#comparison').innerHTML=motors.map(m=>`<tr><td>${m.name}</td><td>${m.rotor}</td><td>${m.comm}</td><td>${m.relation}</td><td>${m.usage}</td></tr>`).join('');
const lessons={
bldc:{intro:'“无刷”把机械接触换向，交给电子开关。',body:'线圈固定在定子上，永磁体随转子转动。驱动器根据霍尔传感器或反电动势等信息判断转子位置，切换 MOSFET，让合成磁场持续前进。这里展示三相六步换相：每步两相导通、一相悬空。',flow:['直流电源','三相逆变桥','定子线圈','旋转磁场','永磁转子'],parts:['定子：铁芯与 A / B / C 三相绕组，固定不动。','转子：永磁体提供磁场，无需向转子线圈送电。','控制器：电子开关换向，依据位置保持合适转矩。'],motion:['第 1 步 A+ B−：电流从 A 相进入、从 B 相流出，C 相悬空。','随后 A+ C−、B+ C−……合成磁场每次推进 60°电角度。','永磁转子受到电磁转矩继续旋转。六步磁场是跳变的，真实转子靠惯性连续转动。'],formula:'一个电周期 = 6 次换相<br>nₛ = 60 f / p',exp:'点击下面任一步，冻结到对应通电状态。看线圈颜色、合成磁场指针与右侧相电流同步变化。'},
brushed:{intro:'石墨电刷是导电接点，不是用来“刷洗”的。',body:'永久磁铁在定子，线圈在转子。固定电刷压在旋转的铜片换向器上，把直流电送入线圈。转子每经过中性面，换向器使线圈电流反向，维持平均同方向转矩。这里用最简单的两段换向器示意，实际电机通常有更多绕组与铜片。',flow:['直流电源','固定碳刷','旋转换向器','转子绕组','电磁转矩'],parts:['红蓝弧形定子：固定的永磁 N / S 极。','转子铜线圈：与轴和分段换向器一起旋转。','灰色碳刷：保持不动，通过滑动接触送电。'],motion:['电流从一侧电刷进入，经换向器流入转子绕组。','导体在定子磁场中受力，形成转矩。','经过中性面后铜片交换接触对象，线圈电流反向。单线圈存在转矩死点，多线圈能改善。'],formula:'F = B I l（导体垂直磁场时）<br>反电动势 E ∝ 转速 n',exp:'把视角改为侧面，拆解拉至 60% 以上，观察固定电刷和旋转铜片。调高等效电压指令，稳态转速提高；加负载则略降。'},
pmsm:{intro:'同步的是转速，不是磁轴角度。',body:'定子通入相差 120°电角度的三相正弦电流，产生平滑旋转的基波磁场。永磁转子在稳定状态下跟随该磁场以相同速度旋转。控制器调节电流与相位以满足转矩要求。实际 FOC 控制涉及 d / q 轴，这里用简化磁轴夹角说明产生转矩的条件。',flow:['直流母线','三相逆变器','正弦电流','旋转磁场','永磁转子'],parts:['定子绕组：相电流平滑正负变化。','永磁转子：无需感应电流建立主磁场。','磁轴夹角：反映此简化模型的负载转矩变化。'],motion:['A、B、C 三相在空间错开，电流在时间上错开。','合成磁场连续旋转，转子与其保持相同平均角速度。','加负载时，转子相对磁场的稳定夹角增加；若过载，可能失步，本模型不模拟失步。'],formula:'n = nₛ = 60 f / p<br>本模型 p = 1（两极）',exp:'先把负载调至 0%，再拉到 100%。观察黄色磁场箭头和白色转子磁轴的夹角：夹角改变，两者平均转速相同。'},
induction:{intro:'转子需要稍微落后，才能感应出电流。',body:'三相定子电流产生旋转磁场。磁场与鼠笼导条相对运动，在导条中感应电动势；导条通过两端短路环构成闭合电路，感应电流与磁场作用，产生转矩。鼠笼没有永磁体，也不用电刷向它供电。',flow:['三相交流','定子旋转磁场','切割鼠笼导条','感应电流','电磁转矩'],parts:['定子：三相绕组与磁路。','鼠笼转子：导条 + 两端短路环，不是永磁 N / S 极。','转差：磁场与机械转子的速度差，电动时是产生转矩的必要条件。'],motion:['磁场以 nₛ 转动，转子以略小的 n 转动。','两者速度差产生转子感应电流，转子获得转矩。','负载增大时，在通常稳定运行区内转差增大；转子电流与铜耗也改变。'],formula:'nₛ = 60 f / p = 120 f / 极数<br>s = (nₛ − n) / nₛ<br>P<sub>转子铜耗</sub> = s Pδ',exp:'保持频率不变，提高负载。白色转子标记被磁场指针不断超越。再改频率，同步转速改变。这里的转差对负载采用线性示意，不是实际转矩曲线。'},
capacitor:{intro:'用两组错相电流，给单相电机一个启动方向。',body:'主绕组与副绕组在空间上错开，副绕组串联运行电容。电容与绕组阻抗共同改变电流相位，合成一个通常呈椭圆形的旋转磁场。转子仍靠电磁感应产生转矩，所以属于异步电机。',flow:['单相交流','主相 / 电容副相','错相磁场','鼠笼感应电流','转子旋转'],parts:['主绕组：直接接入供电支路。','副绕组：串联运行电容；模型绿色圆柱表示电容。','鼠笼转子：结构与感应电机类似，无永磁体。'],motion:['如果只剩单相脉动磁场，静止时正反方向启动转矩相互抵消。','主副绕组电流具有相位差，使合成磁场具有方向性。','实际相位差随设计与工况变化。此处取 70°、幅值比 0.8；黄色指针表现磁场方向与强弱变化。'],formula:'i主 = I cos(ωt)<br>i副 = 0.8 I cos(ωt − 70°)<br>主副绕组相隔 90°电角度（示意）',exp:'对比三相异步模型的圆形旋转磁场与此模型的椭圆磁场。注意两路波形并非理想等幅、相差 90°。'},
shaded:{intro:'一个短路铜环，让局部磁通慢半拍。',body:'定子每个磁极的一部分套有闭合铜环。主磁通变化在铜环中感应电流，依据楞次定律改变罩极部分的磁通时序，使罩极磁通相对滞后。磁通峰值横向移动，产生弱的定向启动作用。',flow:['单相主绕组','交变主磁通','铜环感应电流','局部磁通滞后','鼠笼转子'],parts:['主绕组与突出磁极：产生交变磁通。','金色罩极环：固定的闭合铜环，只包住磁极的一部分。','鼠笼转子：靠感应电流产生转矩，启动转矩较小。'],motion:['交变主磁通穿过磁极。','闭合铜环中产生感应电流，使罩极区域磁通相位滞后。','磁通峰值从未罩住区域向罩住区域扫过。实际场分布较复杂，箭头只显示两个分量的局部时序，不是圆形三相磁场。'],formula:'感应电动势 e = −dΦ/dt<br>短路铜环电流 → 局部滞后磁通',exp:'使用轴向剖面，观察每个磁极上的金色罩极环。波形中蓝色分量相对主磁通滞后；铜环同时带来额外 I²R 损耗。'}
};
function renderLesson(){const l=lessons[state.motor];let left='',right='';if(state.tab==='structure'){left=`<h3>${l.intro}</h3><p>${l.body}</p><div class="flow">${l.flow.map((s,i)=>(i?'<i>→</i>':'')+'<span>'+s+'</span>').join('')}</div>`;right=`<h3>在模型中找一找</h3><ol>${l.parts.map(s=>'<li>'+s+'</li>').join('')}</ol><div class="callout"><b>模型边界</b> · 统一采用内转子结构便于比较。实际风扇也常用外转子。线圈匝数、磁极形状和尺寸经过简化。</div>`;}else if(state.tab==='motion'){left=`<h3>${l.intro}</h3>${l.motion.map((s,i)=>`<div class="stepcard"><b>0${i+1}</b><p>${s}</p></div>`).join('')}`;right=`<h3>连接到物理量</h3><div class="formula">${l.formula}</div><p>f 为绕组电气基波频率，p 为极对数，n 为机械转速。多极电机一个机械转周包含多个电周期。</p><div class="callout">动画约以每秒 0.1～0.8 圈慢放，屏幕旋转速度不等于显示的 rpm。所有模型处于假定稳态，未模拟启动、饱和、惯量或过载。</div>`;}else{left=`<h3>一个值得亲手验证的变化</h3><p>${l.exp}</p>${state.motor==='bldc'?'<div class="commutations">'+seqNames.map((s,i)=>`<button data-phase="${i}">0${i+1}<br>${s}</button>`).join('')+'</div>':''}<div class="callout"><b>建议顺序</b> · 暂停 → 轴向剖面 → 步进 → 打开磁场与标注 → 切换另一类型。</div>`;right=`<h3>风扇负载的另一层关系</h3><p>同一叶轮、近似相似工况下，风量 Q ∝ n，压升 Δp ∝ n²，轴功率 P ∝ n³。若转速降至 80%，理想相似工况的轴功率约降至 51.2%。</p><div class="formula">0.8³ = 0.512</div><p>实验台“轴端负载”是独立的教学输入；“显示风扇叶片”只帮助识别机械输出端，并不自动施加真实的空气阻力曲线。</p>`;}$('#lesson').innerHTML=`<div class="lesson-grid"><div class="prose">${left}</div><div class="prose">${right}</div></div>`;$$('[data-phase]').forEach(b=>b.onclick=()=>{window.lab?.manual();state.playing=false;state.theta=(Number(b.dataset.phase)+.5)*TAU/6;state.rot=phaseAngle()-values().angle*Math.PI/180;updateMetrics();});}

function resize(canvas){const rect=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);if(canvas.width!==Math.round(rect.width*dpr)||canvas.height!==Math.round(rect.height*dpr)){canvas.width=Math.round(rect.width*dpr);canvas.height=Math.round(rect.height*dpr)}canvas.getContext('2d').setTransform(dpr,0,0,dpr,0,0);return [rect.width,rect.height]}
function drawWave(){const c=$('#wave'),[w,h]=resize(c),cx=c.getContext('2d');cx.clearRect(0,0,w,h);const style=getComputedStyle(document.documentElement), ink=name=>style.getPropertyValue('--'+name).trim();cx.strokeStyle=ink('line');cx.lineWidth=.6;cx.beginPath();cx.moveTo(0,h/2);cx.lineTo(w,h/2);cx.stroke();const brush=state.motor==='brushed',count=brush?1:['capacitor','shaded'].includes(state.motor)?2:3;for(let k=0;k<count;k++){cx.beginPath();for(let i=0;i<=180;i++){const t=i/180*TAU;let val;if(state.motor==='bldc')val=seq[sector(t)][k];else if(brush)val=Math.cos(t)>=0?1:-1;else if(state.motor==='capacitor')val=k?.8*Math.cos(t-70*Math.PI/180):Math.cos(t);else if(state.motor==='shaded')val=k?.55*Math.cos(t-.7):Math.cos(t);else val=Math.cos(t-k*TAU/3);let x=i/180*w,y=h/2-val*h*.35;i?cx.lineTo(x,y):cx.moveTo(x,y)}cx.strokeStyle=ink(['red','blue','green'][k]);cx.lineWidth=1.6;cx.stroke()}let x=(((brush?state.rot:state.theta)%TAU+TAU)%TAU)/TAU*w;cx.strokeStyle=ink('yellow');cx.beginPath();cx.moveTo(x,2);cx.lineTo(x,h-2);cx.stroke()}

function energy(){let p=+$('#shaftPower').value,e=+$('#efficiency').value/100,pin=p/e,loss=pin-p;$('#shaftOut').textContent=p+' W';$('#effOut').textContent=Math.round(e*100)+'%';const cats=[['轴输出',p,'#78d6ce'],['绕组损耗',loss*.42,'#f1ab7e'],['铁芯损耗',loss*.24,'#db8398'],['其他损耗',loss*.34,'#8eabdc']];$('#lossbar').innerHTML=cats.map(([n,v,c])=>`<div style="width:${v/pin*100}%;background:${c}" title="${n} ${v.toFixed(1)} W">${v/pin>.15?(v/pin*100).toFixed(0)+'%':''}</div>`).join('');$('#lossbar').setAttribute('aria-label',cats.map(([n,v])=>n+v.toFixed(1)+'W').join('，'));$('#losslegend').innerHTML=cats.map(([n,v,c])=>`<span><i class="dot" style="background:${c}"></i>${n} ${v.toFixed(1)} W</span>`).join('');$('#pin').textContent=pin.toFixed(1)+' W';$('#heat').textContent=loss.toFixed(1)+' W';$('#cost').textContent=(pin*8/1000).toFixed(3)+' 度'}$('#shaftPower').oninput=$('#efficiency').oninput=energy;
