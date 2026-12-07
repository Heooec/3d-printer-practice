// 끼워맞춤 문제: 도면의 A·B 가 들어가는 쪽인지 감싸는 쪽인지 고르고, 틈을 생각해 값을 넣는다
import { INV } from './data/inv_index.js';

const $ = (s, r = document) => r.querySelector(s);
const p2 = (n) => String(n).padStart(2, '0');
const strip = (s) => String(s).replace(/<[^>]+>/g, '');
const nf = (v) => String(parseFloat((+v).toFixed(3)));

export const fitDone = (store, d) => !!(store.get(`fit:${d.key}`, null) || {}).ok;

/** 끼워맞춤 설명 (첫 화면 · 끼워맞춤 화면) */
export function fitIntroHtml(full = false) {
  const pin = `<svg viewBox="0 0 220 130" class="p3-fitsvg" aria-hidden="true">
    <rect x="20" y="20" width="60" height="90" class="g1"/><rect x="140" y="20" width="60" height="90" class="g1"/>
    <rect x="92" y="10" width="36" height="110" class="g2"/>
    <path d="M80 70h12M128 70h12" class="gp"/><text x="110" y="70" class="gt">A</text>
    <text x="110" y="128" class="gs">짝(구멍·홈) − 1</text></svg>`;
  const fork = `<svg viewBox="0 0 220 130" class="p3-fitsvg" aria-hidden="true">
    <rect x="92" y="10" width="36" height="110" class="g1"/>
    <rect x="44" y="20" width="36" height="90" class="g2"/><rect x="140" y="20" width="36" height="90" class="g2"/>
    <path d="M80 70h12M128 70h12" class="gp"/><text x="110" y="70" class="gt dk">짝</text>
    <text x="110" y="128" class="gs">B = 짝(판·몸체) + 1</text></svg>`;
  return `<div class="p3-fitintro">
    <div class="card p3-mini"><h3>들어가는 쪽 — 작게</h3>${pin}<p class="small">핀 · 판 · 혀처럼 <b>안으로 들어가는</b> 치수는 짝(구멍 지름 · 홈 폭)보다 <b>1 작게</b> (양쪽 0.5 씩).</p></div>
    <div class="card p3-mini"><h3>감싸는 쪽 — 크게</h3>${fork}<p class="small">구멍 · 포크 · 다리 사이처럼 <b>바깥에서 감싸는</b> 치수는 짝(핀 지름 · 판 두께)보다 <b>1 크게</b>.</p></div>
    <div class="card p3-mini"><h3>왜 0.5 일까?</h3><p class="small">FDM 프린터는 녹인 필라멘트를 쌓아서 벽이 도면보다 조금 두꺼워집니다. 틈이 너무 작으면 두 부품이 <b>붙어서</b> 움직이지 않고, 너무 크면 덜걱거립니다. 이 사이트는 한쪽 <b>0.5</b> 를 씁니다.</p>
    ${full ? '<p class="small muted">틈 하나만 있는 곳(한쪽만 닿는 곳)은 0.5 만 더하거나 뺍니다. 그런 곳은 문제에 따로 적어 두었습니다.</p>' : ''}</div>
  </div>`;
}

let figCache = new Map();
function fitFigs(no) {
  if (!INV[no]) return Promise.resolve('');
  if (!figCache.has(no)) {
    figCache.set(no, fetch(`inv/${p2(no)}.json?v=${INV[no].v}`).then((r) => r.json()).then((j) => (j.steps.find((s) => s.id === 'fit') || {}).fig || '').catch(() => ''));
  }
  return figCache.get(no);
}

/** 도면 페이지의 '끼워맞춤' 탭 */
export function mountFit(host, d, { store, next, inv }) {
  const key = `fit:${d.key}`;
  const st = store.get(key, { ok: false, done: {} });
  const save = () => store.set(key, st);
  const gap = d.gap;
  const lines = d.fits.map((f, i) => {
    const sides = f.sides || 2;
    const g = gap * sides;
    return `<div class="card p3-q" data-i="${i}">
      <h3><span class="p3-sym">${f.sym}</span> ${f.where}</h3>
      <p>짝이 되는 치수: <b>${f.mate}</b>${sides === 1 ? ' <span class="tag">틈은 한쪽만</span>' : ''}</p>
      <div class="p3-q1"><span class="small muted">① 이 치수는?</span>
        <button class="btn sm" data-k="in">들어가는 쪽 (작게)</button><button class="btn sm" data-k="out">감싸는 쪽 (크게)</button>
        <span class="p3-r1"></span></div>
      <div class="p3-q2"><span class="small muted">② 값은?</span>
        <label class="p3-inp"><b>${f.sym}</b> = <input type="number" step="0.1" inputmode="decimal" aria-label="${f.sym} 값"></label>
        <button class="btn sm primary" data-a="chk">확인</button><button class="btn sm" data-a="hint">힌트</button>
        <span class="p3-r2"></span></div>
      <div class="p3-exp" hidden>${f.mate} → <b>${nf(f.base)}</b> ${f.kind === 'in' ? '−' : '+'} ${sides === 1 ? '' : '2 × '}${gap} → <b>${f.sym} = ${nf(f.val)}</b>
        — ${f.kind === 'in' ? '들어가는 쪽이라 짝보다 작게' : '감싸는 쪽이라 짝보다 크게'} (${sides === 1 ? '한쪽' : '양쪽'} 틈 ${gap}). 틈 합계 ${nf(g)}.</div>
    </div>`;
  }).join('');
  host.innerHTML = `<div class="p3-fit">
    <div class="p3-fitq">
      <p class="muted">도면의 <b>${d.fits.map((f) => f.sym).join(', ')}</b> 는 두 부품이 끼워지는 곳입니다. 한쪽 틈 <b>${gap}</b> 로 값을 정해 보세요. (도면 탭에서 위치를 확인할 수 있어요.)</p>
      ${lines}
      <div class="p3-done card" hidden><b>모두 맞았습니다! 🎉</b> 인벤터에서 스케치 치수에 이 숫자를 그대로 넣습니다.
        <div class="row">${inv ? `<a class="btn primary" href="${inv}">인벤터 따라하기 →</a>` : ''}${next ? `<a class="btn" href="${next}">다음 도면 문제 →</a>` : ''}</div></div>
    </div>
    <div class="p3-fitside">
      <figure class="card p3-mini"><img src="${d.img}" alt="공개도면 ${d.no}" class="p3-fitdwg"><figcaption class="small muted">공개도면 ${d.no} — ${d.fits.map((f) => f.sym).join(', ')} 를 찾아보세요</figcaption></figure>
      <div class="card p3-mini p3-fitfig" hidden><h3>단면 그림 <span class="small muted">(틈은 크게 그림, 회색 부품① · 파랑 부품②)</span></h3><div class="invfig"></div></div>
    </div>
  </div>`;
  const qs = [...host.querySelectorAll('.p3-q')];
  const showFig = () => fitFigs(d.no).then((svg) => {
    if (!svg) return;
    const box = $('.p3-fitfig', host); if (!box) return;
    $('.invfig', box).innerHTML = svg; box.hidden = false;
  });
  const finish = (i, silent) => {
    const q = qs[i], f = d.fits[i];
    q.classList.add('ok');
    $('.p3-exp', q).hidden = false;
    $('input', q).value = nf(f.val);
    $('.p3-r2', q).innerHTML = '<span class="tag ok">정답</span>';
    $(`[data-k="${f.kind}"]`, q).classList.add('on');
    if (!silent) { st.done[f.sym] = true; save(); }
    if (d.fits.every((x) => st.done[x.sym])) {
      if (!st.ok) { st.ok = true; save(); }
      $('.p3-done', host).hidden = false;
      showFig();
    }
  };
  d.fits.forEach((f, i) => { if (st.done[f.sym]) finish(i, true); });
  const hints = new Map();
  qs.forEach((q, i) => {
    const f = d.fits[i];
    const sides = f.sides || 2;
    q.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.k) {
        q.querySelectorAll('[data-k]').forEach((x) => x.classList.toggle('on', x === b));
        const ok = b.dataset.k === f.kind;
        $('.p3-r1', q).innerHTML = ok ? '<span class="tag ok">맞아요</span>' : `<span class="tag ng">다시</span> <span class="small">${f.kind === 'in' ? '이 부분은 짝 안으로 들어갑니다.' : '이 부분이 짝을 바깥에서 감쌉니다.'}</span>`;
        if (ok) $('input', q).focus();
      } else if (b.dataset.a === 'hint') {
        const h = (hints.get(i) || 0) + 1; hints.set(i, h);
        const H = [`짝이 되는 치수는 <b>${nf(f.base)}</b> 입니다.`,
          f.kind === 'in' ? '들어가는 쪽 → 짝보다 <b>작게</b>.' : '감싸는 쪽 → 짝보다 <b>크게</b>.',
          sides === 1 ? `틈이 한쪽만 → ${gap} 만큼.` : `틈이 양쪽에 ${gap} 씩 → 모두 ${nf(gap * 2)}.`];
        $('.p3-r2', q).innerHTML = `<span class="small">힌트: ${H.slice(0, h).join(' ')}</span>`;
      } else if (b.dataset.a === 'chk') check();
    });
    const inp = $('input', q);
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') check(); });
    function check() {
      const v = parseFloat(inp.value);
      const r = $('.p3-r2', q);
      if (!isFinite(v)) { r.innerHTML = '<span class="small">숫자를 넣어 주세요.</span>'; return; }
      if (Math.abs(v - f.val) < 1e-6) { finish(i); return; }
      let why;
      if (Math.abs(v - f.base) < 1e-6) why = '짝과 똑같으면 틈이 없어서 출력하면 <b>붙어</b> 버립니다.';
      else if ((f.kind === 'in' && v > f.base) || (f.kind === 'out' && v < f.base)) why = f.kind === 'in' ? '들어가는 쪽은 짝보다 <b>작아야</b> 합니다.' : '감싸는 쪽은 짝보다 <b>커야</b> 합니다.';
      else if (sides === 2 && Math.abs(Math.abs(v - f.base) - gap) < 1e-6) why = `틈은 <b>양쪽</b>에 ${gap} 씩 생깁니다 → 모두 ${nf(gap * 2)}.`;
      else why = `한쪽 틈 ${gap} 기준으로 다시 계산해 보세요.`;
      r.innerHTML = `<span class="tag ng">아니에요</span> <span class="small">${why}</span>`;
    }
  });
  return () => {};
}
