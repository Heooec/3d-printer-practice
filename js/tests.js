// 자료 자동 점검: tests.html 에서 실행
import { DRAWINGS } from './data/drawings.js';
import { INV } from './data/inv_index.js';

const tb = document.querySelector('#t tbody');
const cell = (ok, txt) => `<td class="${ok ? 'ok' : 'ng'}">${ok ? '통과' : '실패'}${txt ? ' · ' + txt : ''}</td>`;
const exists = async (u) => { try { const r = await fetch(u, { method: 'HEAD', cache: 'no-store' }); return r.ok; } catch { return false; } };
const pad = (n) => String(n).padStart(2, '0');
const near = (a, b) => Math.abs(a - b) < 1e-6;

let bad = 0;
const nos = DRAWINGS.map((d) => d.no);
const listOk = DRAWINGS.length === 27 && nos.every((n, i) => n === i + 1);
if (!listOk) bad++;

for (const d of DRAWINGS) {
  const memo = [];
  // 1) 끼워맞춤: 들어가는 쪽 = 짝 − 틈 × 면 수, 감싸는 쪽 = 짝 + 틈 × 면 수
  let fitOk = d.fits.length > 0;
  for (const f of d.fits) {
    const want = f.kind === 'in' ? f.base - d.gap * f.sides : f.base + d.gap * f.sides;
    if (!near(want, f.val)) { fitOk = false; memo.push(`${f.sym}: ${f.val} ≠ ${want}`); }
  }
  // 2) 따라하기 JSON
  let invOk = false, steps = 0, imgs = [];
  try {
    const j = await (await fetch(`inv/${pad(d.no)}.json`, { cache: 'no-store' })).json();
    steps = j.steps.length;
    const chk = j.steps.filter((s) => s.check !== 'none').length;
    invOk = j.no === d.no && steps >= 8 && INV[d.no]?.n === chk;
    if (!invOk) memo.push(`확인 단계 ${chk} / 목록 ${INV[d.no]?.n}`);
    imgs = [...new Set(j.steps.filter((s) => s.img).map((s) => s.img.src)), j.pdf];
  } catch (e) { memo.push('JSON 없음'); }
  // 3) 그림·PDF·썸네일
  const extra = [`img/dwg/${pad(d.no)}.webp`, `img/thumb/${pad(d.no)}.webp`];
  const miss = [];
  for (const u of [...imgs, ...extra]) if (!(await exists(u))) miss.push(u);
  const fileOk = imgs.length > 0 && miss.length === 0;
  if (miss.length) memo.push('없음: ' + miss.join(', '));
  // 4) STL 두 개
  const stlOk = (await exists(`stl/${pad(d.no)}_1.stl`)) && (await exists(`stl/${pad(d.no)}_2.stl`));
  if (!stlOk) memo.push('STL 없음');
  if (!(fitOk && invOk && fileOk && stlOk)) bad++;
  tb.insertAdjacentHTML('beforeend', `<tr><td>${d.no}</td>${cell(fitOk, d.fits.map((f) => `${f.sym}=${f.val}`).join(' '))}${cell(invOk, steps + '단계')}${cell(fileOk, imgs.length + '개')}${cell(stlOk)}<td>${memo.join('<br>')}</td></tr>`);
}
const sum = document.getElementById('sum');
sum.className = bad ? 'ng' : 'ok';
sum.textContent = bad ? `실패 ${bad}건${listOk ? '' : ' (도면 목록 27개가 아님)'}` : `모두 통과 — 도면 ${DRAWINGS.length}개`;
document.title = (bad ? '실패' : '통과') + ' — 자료 자동 점검';
