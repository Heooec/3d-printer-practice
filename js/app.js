// 앱: 라우터 + 화면 (첫 화면·목록 / 도면 / 끼워맞춤 연습 / 출력 준비)
import { DRAWINGS } from './data/drawings.js';
import { mountInventor, mountInvDemo, invProgress, invInfo } from './inv.js';
import { mountFit, fitDone, fitIntroHtml } from './fit.js';
import { printPageHtml } from './print.js';

const LATHE_URL = 'https://heooec.github.io/cnc-lathe-practice/';
const MILL_URL = 'https://heooec.github.io/cnc-milling-practice/';
const app = document.getElementById('app');
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const p2 = (n) => String(n).padStart(2, '0');

DRAWINGS.forEach((d) => { d.key = 'p' + d.no; d.img = `img/dwg/${p2(d.no)}.webp`; d.thumb = `img/thumb/${p2(d.no)}.webp`; });
const dHref = (d, tab) => `#/d/${d.no}${tab && tab !== 'dwg' ? '/' + tab : ''}`;
const fitSyms = (d) => d.fits.map((f) => f.sym).join('·');

// ---------- 저장소 (선반 cnc: · 밀링 mct: 와 같은 주소라 접두사를 따로)
export const store = {
  get(k, d) { try { const v = localStorage.getItem('p3d:' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('p3d:' + k, JSON.stringify(v)); } catch { /* 저장 불가 */ } },
};

// ---------- 공통 UI
function openModal(html, { wide = false } = {}) {
  const m = $('#modal');
  $('.modal-body', m).innerHTML = html;
  $('.modal-box', m).classList.toggle('wide', wide);
  m.hidden = false;
  const close = () => { m.hidden = true; $('.modal-body', m).innerHTML = ''; document.removeEventListener('keydown', key); };
  const key = (e) => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', key);
  $('.modal-x', m).onclick = close;
  m.onclick = (e) => { if (e.target === m) close(); };
  return close;
}

function progressBadges(d) {
  let h = '';
  if (fitDone(store, d)) h += `<span class="tag ok">${fitSyms(d)} 정답</span>`;
  const iv = invProgress(store, d);
  if (iv && iv.started) h += `<span class="tag${iv.done >= iv.n ? ' ok' : ''}">인벤터 ${iv.done >= iv.n ? '완료' : `${iv.done}/${iv.n}`}</span>`;
  return h || '<span class="tag">시작 전</span>';
}

let cleanup = null;
function route() {
  if (cleanup) { try { cleanup(); } catch { /* */ } cleanup = null; }
  $('#modal').hidden = true;
  const h = location.hash || '#/';
  const m = h.match(/^#\/d\/(\d+)(?:\/(\w+))?/);
  app.className = '';
  let nav = '';
  if (/^#\/fit/.test(h)) { nav = 'fit'; cleanup = pageFit(); }
  else if (/^#\/print/.test(h)) { nav = 'print'; cleanup = pagePrint(); }
  else if (/^#\/list/.test(h)) { cleanup = pageHome(); markNav('list'); requestAnimationFrame(() => $('#list')?.scrollIntoView()); app.focus({ preventScroll: true }); return; }
  else if (m && DRAWINGS[+m[1] - 1]) {
    const d = DRAWINGS[+m[1] - 1];
    nav = 'list';
    const sm = h.match(/^#\/d\/\d+\/inv\/(\d+)/);
    cleanup = pageDrawing(d, m[2], sm ? +sm[1] : 0);
  } else cleanup = pageHome();
  markNav(nav);
  window.scrollTo(0, 0);
  app.focus({ preventScroll: true });
}
function markNav(nav) { $$('.nav a').forEach((a) => a.classList.toggle('on', !!nav && a.dataset.nav === nav)); }
window.addEventListener('hashchange', route);

const WAVE = `<svg class="wave" viewBox="0 0 1440 150" preserveAspectRatio="none" aria-hidden="true"><path d="M0,70 C220,140 430,30 720,62 C1010,94 1190,150 1440,48 L1440,150 L0,150 Z" style="fill:var(--bg)"/></svg>`;
const LEAVES = '<i class="leaf l1" aria-hidden="true"></i><i class="leaf l2" aria-hidden="true"></i><i class="leaf l3" aria-hidden="true"></i>';
const STEPS = `<div class="steps">
        <div class="step dark"><span class="rule"></span><small>STEP 01</small><h3>도면 읽기</h3><p>부품①·② 와 조립 모양, 도면에 없는 치수를 확인합니다.</p></div>
        <div class="step"><span class="rule"></span><small>STEP 02</small><h3>끼워맞춤 A·B</h3><p>한쪽 틈 0.5 로 움직이는 치수를 정합니다.</p></div>
        <div class="step"><span class="rule"></span><small>STEP 03</small><h3>인벤터 모델링</h3><p>스케치 → 돌출 → 모깎기, 조립 메이트와 간섭 검사.</p></div>
        <div class="step"><span class="rule"></span><small>STEP 04</small><h3>STL · 출력</h3><p>STL 내보내기, 3DWOX 슬라이싱, 출력과 후처리.</p></div>
      </div>`;
// 출력 방향 추천 (tools/p3d/orient.py 계산 결과)
function orientHtml(d) {
  const o = d.orient;
  if (!o) return '';
  const q = o.pose, li = (x) => `<li>${x}</li>`;
  const pose = q ? `<div class="p3-pose"><h4>${q.moved ? `출력 자세 — ${q.move} 출력` : '출력 자세 — 조립 모양 그대로 출력'}</h4>
      <ul class="p3-orsn">${q.lines.map(li).join('')}</ul>
      ${q.moved ? `<div class="ibox tip"><h4>인벤터에서 출력 자세로 바꾸기 (STL 내보내기 전에)</h4><div><ol>${q.inv.map(li).join('')}</ol></div></div>` : ''}
      <div class="p3-simrow${q.simAsm ? '' : ' one'}">${q.simAsm ? `<figure><img src="${q.simAsm}" alt="조립 모양 그대로 출력한 시뮬레이션" loading="lazy"><figcaption>조립 모양 그대로 출력하면</figcaption></figure>` : ''}
        <figure><img src="${q.sim}" alt="추천 출력 자세 시뮬레이션" loading="lazy"><figcaption><b>${q.moved ? '출력 자세 (추천)' : '조립 모양 그대로 (추천)'}</b></figcaption></figure></div>
      <p class="small muted" style="text-align:center">${q.legend}</p>
      <div class="p3-otab">${q.table}</div>
      <p class="small muted">${q.method}</p></div>` : '';
  return `<div class="card p3-orient"><h3>출력 자세 · 방향 추천 — ${o.desc}</h3>
    ${pose}
    <p class="muted">${o.principle}</p>
    <div class="p3-orow"><figure><img src="${o.img}" alt="추천 출력 방향" loading="lazy">
      <figcaption>왼쪽: 바닥에 놓은 모습 · 오른쪽: 아래에서 본 모습<br>
      <span class="olg g">부품①</span> <span class="olg y">부품②</span> <span class="olg r">서포트가 생기는 면</span> <span class="olg p">가로로 눕는 틈(0.5)</span></figcaption></figure>
      <div><ul class="p3-orsn">${o.reasons.map((x) => `<li>${x}</li>`).join('')}</ul>
      <a class="btn sm" href="${dHref(d, '3d')}">3D 모델에서 '출력 방향' 눌러 보기 →</a></div></div>
    <div class="p3-otab">${o.table}</div>
    <p class="small muted">${o.method}</p></div>`;
}

const invDone = (d) => { const p = invProgress(store, d); return !!p && p.done >= p.n; };

// ---------- 첫 화면 (목록)
function pageHome() {
  document.title = '3D프린터운용기능사 실기 연습실';
  app.className = 'home';
  const invN = DRAWINGS.filter(invDone).length;
  const fitN = DRAWINGS.filter((d) => fitDone(store, d)).length;
  const next = DRAWINGS.find((d) => !invDone(d)) || DRAWINGS[0];
  const fitNext = DRAWINGS.find((d) => !fitDone(store, d)) || DRAWINGS[0];
  app.innerHTML = `
  <section class="hx">
    <div class="hx-in">
      <div class="hx-txt">
        <span class="rule"></span>
        <h1>3D프린터운용기능사<br>실기 연습실</h1>
        <p class="hx-lead">공개도면 27개로 <b>도면 읽기 → 끼워맞춤 치수(A·B) 정하기 → 인벤터 모델링·조립 → STL · 3DWOX 출력 준비</b>까지 단계별로 연습합니다. 진행 상황은 이 기기의 브라우저에 저장됩니다.</p>
        <div class="hx-cta">
          <button class="btn primary lg" id="goList">도면 고르기</button>
          <a class="btn ghost lg" href="#/fit">끼워맞춤 연습</a>
        </div>
        <p class="hx-prog">진행: 인벤터 완료 <b>${invN}</b> / ${DRAWINGS.length} · 끼워맞춤 정답 <b>${fitN}</b> / ${DRAWINGS.length}</p>
      </div>
      <a class="hx-art p3" href="${dHref(next, 'inv')}" aria-label="다음 도전: 도면 ${next.no} 열기">
        <span class="capsule p3"><img src="${next.thumb}" alt=""><span class="cap-lbl"><small>다음 도전</small>도면 ${next.no} →</span></span>
      </a>
    </div>
    ${LEAVES}
  </section>
  ${WAVE}
  <div class="wrap">
    <section class="sec">
      <div class="sec-h"><span class="rule"></span><h2>이렇게 연습해요</h2></div>
      ${STEPS}
    </section>
    <section class="sec" id="fitSec">
      <div class="sec-h"><span class="rule"></span><h2>끼워맞춤 — A · B 치수 정하기</h2><p class="muted">시험 도면에는 두 부품이 끼워지는 곳이 숫자 대신 <b>A, B</b> 로 적혀 있습니다. 출력한 뒤 <b>움직이도록</b> 틈을 생각해 수험자가 정하는 치수입니다.</p></div>
      ${fitIntroHtml()}
      <div class="row"><a class="btn primary" href="${dHref(fitNext, 'fit')}">도면 ${fitNext.no} 문제 풀기 →</a><a class="btn" href="#/fit">27개 도면 모두 보기</a></div>
    </section>
    <section class="sec" id="invSec">
      <div class="sec-h"><span class="rule"></span><h2>인벤터로 따라 그리기</h2><p class="muted">Autodesk Inventor 2026(한국어판)으로 부품①·② 를 모델링하고 조립합니다. 스케치가 그려지는 순서를 보며 한 단계씩 따라 하고, 마친 단계는 '했어요'로 체크합니다.</p></div>
      <div class="invsec">
        <div class="inv-demo" id="invDemo" aria-hidden="true"></div>
        <div>
          <ol>
            <li>새 부품은 꼭 <b>Metric › Standard (mm).ipt</b></li>
            <li>스케치는 <b>대충 그리고 → 치수로 정확하게</b>, “완전히 구속됨” 확인</li>
            <li>돌출 · 모깎기 뒤에는 <b>인벤터 화면</b> 그림과 내 모델을 비교</li>
            <li>조립품에서 <b>메이트 간격 0.5</b>, 간섭 검사 → STL</li>
            <li>같은 내용의 <b>PDF 설명서</b>도 도면마다 내려받을 수 있어요</li>
          </ol>
          <p class="muted">진행: 인벤터 완료 <b>${invN}</b> / ${DRAWINGS.length} 도면</p>
          <div class="row"><a class="btn primary" href="${dHref(next, 'inv')}">도면 ${next.no} 따라 그리기 →</a>
            <a class="btn" href="inv/pdf/01.pdf" download="3D프린터도면01_인벤터_따라하기.pdf" title="처음이면 — 화면 그림과 함께 자세히">1번 PDF (기초 자세히)</a></div>
        </div>
      </div>
    </section>
    <section class="panel">
      <div class="panel-txt">
        <span class="rule"></span>
        <h2>모델링 기준 <small>(이 사이트)</small></h2>
        <ul class="facts">
          <li>끼워맞춤: 한쪽 틈 <b>0.5</b> — 들어가는 쪽 = 짝 − 1, 감싸는 쪽 = 짝 + 1</li>
          <li>도면에 없는 치수는 적당한 값으로 보충하고 도면마다 <b>“도면에 없는 치수”</b> 표에 적었습니다</li>
          <li>비번호 <b>01</b>: 도면에 표시된 면에 Arial 굵게, <b>깊이 1 음각</b> (시험에서는 받은 비번호로)</li>
          <li>두 부품은 <b>조립한 상태 그대로</b> 한 번에 출력 · 슬라이서 3DWOX Desktop</li>
        </ul>
      </div>
      <div class="arches">
        <div class="arch"><b>${invN}<span> / ${DRAWINGS.length}</span></b><small>인벤터 완료</small></div>
        <div class="arch"><b>${fitN}<span> / ${DRAWINGS.length}</span></b><small>끼워맞춤 정답</small></div>
      </div>
    </section>
    <section class="sec" id="list">
      <div class="sec-h"><span class="rule"></span><h2>공개도면 도전하기!</h2><p class="muted">공개도면 ${DRAWINGS.length}개 — 도면을 누르면 도면 · 3D 모델 · 인벤터 따라하기 · 끼워맞춤 · 출력 정보로 들어갑니다.</p></div>
      <div class="grid">${DRAWINGS.map((d) => `<a class="dcard pcard" href="${dHref(d)}">
          <h3>도면 ${d.no}<span class="meta">${d.size}</span></h3>
          <img class="pthumb" src="${d.thumb}" alt="" loading="lazy">
          <div class="meta">${d.p1.name} + ${d.p2.name}</div>
          <div class="badges">${progressBadges(d)}</div></a>`).join('')}</div>
    </section>
    <section class="sec">
      <div class="card basic-end"><b>CNC 선반 · 밀링도 연습하나요?</b> 같은 방식의 연습실이 있습니다.
        <span class="row"><a class="btn" href="${LATHE_URL}" target="_blank" rel="noopener">CNC 선반 ↗</a><a class="btn" href="${MILL_URL}" target="_blank" rel="noopener">밀링 ↗</a></span></div>
    </section>
  </div>`;
  $('#goList').onclick = () => $('#list').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  return mountInvDemo($('#invDemo'), next.no);
}

// ---------- 끼워맞춤 연습 (모든 도면)
function pageFit() {
  document.title = '끼워맞춤 A·B · 3D프린터운용기능사 실기 연습실';
  app.className = 'home';
  const n = DRAWINGS.filter((d) => fitDone(store, d)).length;
  const nx = DRAWINGS.find((d) => !fitDone(store, d)) || DRAWINGS[0];
  app.innerHTML = `
  <section class="hx basic">
    <div class="hx-in">
      <div class="hx-txt">
        <a class="hx-back" href="#/">← 첫 화면</a>
        <span class="rule"></span>
        <h1>끼워맞춤<br>A · B 정하기</h1>
        <p class="hx-lead">두 부품을 조립한 채로 출력해도 <b>움직이도록</b> 끼워지는 곳에 틈을 둡니다. 도면마다 A, B 가 어디의 치수인지 찾고, <b>짝이 되는 치수</b>에서 틈을 빼거나 더해 값을 정합니다.</p>
        <div class="hx-cta"><a class="btn primary lg" href="${dHref(nx, 'fit')}">도면 ${nx.no} 풀기 →</a></div>
        <p class="hx-prog">진행: 정답 <b>${n}</b> / ${DRAWINGS.length} 도면</p>
      </div>
      <ol class="hx-how">
        <li><b>어디의 치수?</b><span>A·B 가 핀 지름인지, 홈 폭인지, 다리 사이인지 도면에서 찾습니다.</span></li>
        <li><b>들어가나, 감싸나?</b><span>들어가는 쪽(핀, 판)은 작게, 감싸는 쪽(구멍, 포크)은 크게.</span></li>
        <li><b>틈 0.5 씩</b><span>양쪽에 0.5 → 짝 − 1 또는 짝 + 1.</span></li>
        <li><b>확인</b><span>단면 그림과 설명으로 맞았는지 봅니다.</span></li>
      </ol>
    </div>
    ${LEAVES}
  </section>
  ${WAVE}
  <div class="wrap">
    <section class="sec">
      <div class="sec-h"><span class="rule"></span><h2>왜 틈이 필요할까요?</h2></div>
      ${fitIntroHtml(true)}
    </section>
    <section class="sec">
      <div class="sec-h"><span class="rule"></span><h2>도면별 문제</h2><p class="muted">카드를 누르면 그 도면의 끼워맞춤 문제가 열립니다.</p></div>
      <div class="grid">${DRAWINGS.map((d) => `<a class="dcard pcard" href="${dHref(d, 'fit')}">
          <h3>도면 ${d.no}<span class="meta">${d.fits.map((f) => f.sym).join(', ')}</span></h3>
          <img class="pthumb" src="${d.thumb}" alt="" loading="lazy">
          <div class="meta">${d.fits.map((f) => `${f.sym}: ${strip(f.where)}`).join('<br>')}</div>
          <div class="badges">${fitDone(store, d) ? '<span class="tag ok">정답</span>' : '<span class="tag">풀기 전</span>'}</div></a>`).join('')}</div>
    </section>
  </div>`;
  return null;
}
const strip = (s) => String(s).replace(/<[^>]+>/g, '');

// ---------- 출력 준비
function pagePrint() {
  document.title = '출력 준비 · 3D프린터운용기능사 실기 연습실';
  app.className = 'home';
  app.innerHTML = printPageHtml({ wave: WAVE, leaves: LEAVES });
  return null;
}

// ---------- 도면
function pageDrawing(d, tab0, invStep = 0) {
  document.title = `도면 ${d.no} · 3D프린터운용기능사 실기 연습실`;
  const tabs = [['dwg', '도면'], ['3d', '3D 모델'], ['inv', '인벤터 따라하기'], ['fit', `끼워맞춤 ${fitSyms(d)}`], ['out', '출력 정보']];
  let tab = tabs.some((t) => t[0] === tab0) ? tab0 : 'dwg';
  let cl = null;
  const prev = DRAWINGS[d.no - 2], next = DRAWINGS[d.no];
  const pdf = `inv/pdf/${p2(d.no)}.pdf`, pdfName = `3D프린터도면${p2(d.no)}_인벤터_따라하기.pdf`;
  app.innerHTML = `
    <div class="dhead">
      <a class="btn sm" href="#/list">← 목록</a>
      <h1>도면 ${d.no}</h1>
      <span class="row">${prev ? `<a class="btn sm" id="dPrev" href="${dHref(prev, tab)}">◀ 이전</a>` : ''}${next ? `<a class="btn sm" id="dNext" href="${dHref(next, tab)}">다음 ▶</a>` : ''}</span>
      <a class="btn primary" href="${pdf}" download="${pdfName}">PDF 설명서 ⬇</a>
    </div>
    <div class="tabs" role="tablist">${tabs.map(([k, l]) => `<button role="tab" data-t="${k}">${l}</button>`).join('')}</div>
    <div id="tabbody"></div>`;
  const body = $('#tabbody');
  const show = (k) => {
    tab = k;
    if (cl) { try { cl(); } catch { /* */ } cl = null; }
    $$('.tabs button').forEach((b) => b.classList.toggle('on', b.dataset.t === k));
    if (!(k === 'inv' && /\/inv\/\d+/.test(location.hash))) history.replaceState(null, '', dHref(d, k));
    if ($('#dPrev')) $('#dPrev').href = dHref(prev, k);
    if ($('#dNext')) $('#dNext').href = dHref(next, k);
    if (k === 'dwg') {
      body.innerHTML = `<div class="p3-dwg">
        <figure class="p3-dwgimg"><img src="${d.img}" alt="3D프린터 공개도면 ${d.no}"><figcaption class="small muted">그림을 누르면 크게 볼 수 있습니다.</figcaption></figure>
        <div class="p3-dwgtxt">
          <table class="kv">${d.dwg.map(([a, b]) => `<tr><th>${a}</th><td>${b}</td></tr>`).join('')}</table>
          <div class="card p3-mini"><h3>조립 모양</h3><p>${d.asm}</p></div>
          ${d.suppl.length ? `<div class="card p3-mini p3-warn"><h3>도면에 없는 치수 — 이 사이트에서 정한 값</h3><table class="kv">${d.suppl.map(([a, b, c]) => `<tr><th>${a}</th><td><b>${b}</b><br><span class="small muted">${c}</span></td></tr>`).join('')}</table></div>` : ''}
          <div class="row"><a class="btn primary" href="${dHref(d, 'fit')}">${fitSyms(d)} 치수 정하기 →</a><a class="btn" href="${dHref(d, 'inv')}">인벤터 따라하기</a></div>
        </div></div>`;
      $('.p3-dwgimg img', body).onclick = () => openModal(`<div class="p3-zoom"><img src="${d.img}" alt="공개도면 ${d.no}"></div>`, { wide: true });
    } else if (k === '3d') {
      body.innerHTML = `<div id="v3host"><div class="v3d" style="display:flex;align-items:center;justify-content:center"><span class="muted">3D 모델 불러오는 중…</span></div></div>
        <div class="two" style="margin-top:12px">
          <div class="card p3-mini"><h3>부품① ${d.p1.name}</h3><img class="pthumb big" src="img/thumb/${p2(d.no)}_1.webp" alt=""><p class="small muted">크기 ${d.p1.size} mm</p></div>
          <div class="card p3-mini"><h3>부품② ${d.p2.name}</h3><img class="pthumb big" src="img/thumb/${p2(d.no)}_2.webp" alt=""><p class="small muted">크기 ${d.p2.size} mm</p></div></div>`;
      let un = null, alive = true;
      import('./viewer.js').then((mod) => { if (alive && tab === '3d') un = mod.mountViewer($('#v3host'), d); }).catch(() => {
        const h = $('#v3host');
        if (h) h.innerHTML = '<div class="card">3D 보기를 불러오지 못했습니다. (three.js 를 인터넷에서 불러옵니다 — 연결을 확인하세요.) 아래 그림을 참고하세요.</div>';
      });
      cl = () => { alive = false; if (un) un(); };
    } else if (k === 'inv') {
      body.innerHTML = '<div id="invhost"></div>';
      cl = mountInventor($('#invhost'), d, { store, start: invStep, links: { d3: dHref(d, '3d'), fit: dHref(d, 'fit'), next: next ? dHref(next, 'inv') : null } });
      invStep = 0;
    } else if (k === 'fit') {
      body.innerHTML = '<div id="fithost"></div>';
      cl = mountFit($('#fithost'), d, { store, next: next ? dHref(next, 'fit') : null, inv: dHref(d, 'inv') });
    } else {
      body.innerHTML = `<div class="two">
        <div class="card"><h3>출력 정보</h3><table class="kv">
          <tr><th>전체 크기</th><td>${d.size} mm (조립 상태, X × Y × Z)</td></tr>
          <tr><th>부품①</th><td>${d.p1.name} — ${d.p1.size}</td></tr>
          <tr><th>부품②</th><td>${d.p2.name} — ${d.p2.size}</td></tr>
          <tr><th>끼워맞춤</th><td>${d.fits.map((f) => `<b>${f.sym}</b> = ${f.val}`).join(', ')} (한쪽 틈 ${d.gap})</td></tr>
          <tr><th>비번호</th><td>${d.engrave}, 깊이 1</td></tr>
          <tr><th>출력 방향</th><td>${d.print}</td></tr></table></div>
        <div class="card"><h3>출력 전에 확인</h3><ol class="isteps">
          <li>STL 단위 <b>밀리미터</b>, 구조 <b>하나의 파일</b> — 3DWOX 에서 크기가 ${d.size} 쯤인지</li>
          <li>슬라이싱 미리보기에서 <b>${d.gap} 틈</b>이 막히지 않았는지 층을 넘겨 확인</li>
          <li>고급 모드: 서포트 <b>생성 위치</b> 켜기 · 베드 고정 <b>래프트</b> · 레이어 0.20 · 채움 15 %</li>
          <li>예상 출력 시간이 시험 시간 안에 드는지</li>
          <li>출력 후 서포트 제거 → 부품② 를 살살 움직여 보기</li></ol>
          <a class="btn" href="#/print">출력 준비 · 점검표 전체 보기 →</a></div></div>${orientHtml(d)}`;
    }
  };
  $$('.tabs button').forEach((b) => b.onclick = () => show(b.dataset.t));
  show(tab);
  return () => { if (cl) cl(); };
}

route();
