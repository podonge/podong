// ===== 오시는길: 지도 링크 · 주소 복사 =====
const addrEl = document.getElementById('address');
const address = addrEl.textContent.trim(); // 복사용 (층수 포함)
const query = encodeURIComponent(addrEl.dataset.search || address); // 지도 검색용
document.getElementById('kakaoLink').href = 'https://map.kakao.com/link/search/' + query;
document.getElementById('naverLink').href = 'https://map.naver.com/p/search/' + query;

document.getElementById('copyAddress').addEventListener('click', async (e) => {
  const btn = e.currentTarget;
  try {
    await navigator.clipboard.writeText(address);
  } catch {
    const t = Object.assign(document.createElement('textarea'), { value: address });
    document.body.append(t); t.select(); document.execCommand('copy'); t.remove();
  }
  btn.textContent = '복사됨';
  setTimeout(() => (btn.textContent = '복사'), 1500);
});

// ===== 식단표 (이번 주) =====
const DAYS = ['월', '화', '수', '목', '금', '토'];
const today = DAYS[new Date().getDay() - 1]; // 일요일이면 강조 없음
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const body = document.getElementById('menuBody');

fetch('menu.json', { cache: 'no-store' })
  .then((r) => r.json())
  .then(render)
  .catch(() => {
    body.innerHTML = '<p class="menu-empty">식단을 불러오지 못했어요. (menu.json 형식을 확인해 주세요)</p>';
  });

// 첫 번째(국)는 굵게, 나머지는 반찬
function itemsHTML(v) {
  const items = Array.isArray(v) ? v : [v];
  const line = (arr) => arr.map((it) => `<span>${esc(it)}</span>`).join(' ');
  if (items.length <= 1) return `<p class="main">${line(items)}</p>`;
  return `<p class="main">${line(items.slice(0, 1))}</p><p class="sides">${line(items.slice(1))}</p>`;
}

function render(menu) {
  const days = DAYS.filter((d) => menu[d]); // menu.json에 있는 요일만 (토요일은 넣을 때만 표시)
  if (!days.length) {
    body.innerHTML = '<p class="menu-empty">아직 등록된 식단이 없어요.</p>';
    return;
  }
  const cls = (d) => [d === today && 'is-today', typeof menu[d] === 'string' && 'is-off'].filter(Boolean).join(' ');
  const badge = (d) => (d === today ? '<span class="badge">오늘</span>' : '');

  const table = `<table class="menu-table">
    <thead><tr>${days.map((d) => `<th class="${cls(d)}">${d}${badge(d)}</th>`).join('')}</tr></thead>
    <tbody><tr>${days.map((d) => `<td class="${cls(d)}">${itemsHTML(menu[d])}</td>`).join('')}</tr></tbody>
  </table>`;

  const cards = `<div class="cards"><article class="week-card">${days
    .map((d) => `<div class="day-row ${cls(d)}"><div class="day">${d}${badge(d)}</div><div>${itemsHTML(menu[d])}</div></div>`)
    .join('')}</article></div>`;

  body.innerHTML = table + cards;
}

document.getElementById('printBtn').addEventListener('click', () => window.print());
