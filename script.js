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

// ===== 식단표 =====
const DAY = ['일', '월', '화', '수', '목', '금', '토'];
const pad = (n) => String(n).padStart(2, '0');
const keyOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const todayKey = keyOf(new Date());
const body = document.getElementById('menuBody');
let menu = {};
let view; // { y, m } (m: 0~11)

fetch('menu.json', { cache: 'no-store' })
  .then((r) => r.json())
  .then((data) => {
    menu = data;
    view = initialMonth();
    render();
    if (location.hash === '#menu') scrollToThisWeek();
  })
  .catch(() => {
    body.innerHTML = '<p class="menu-empty">식단을 불러오지 못했어요. (menu.json 형식을 확인해 주세요)</p>';
  });

// 이번 달 식단이 있으면 이번 달, 없으면 가장 가까운 다음 달
function initialMonth() {
  const now = new Date();
  const cur = `${now.getFullYear()}-${pad(now.getMonth() + 1)}`;
  const months = [...new Set(Object.keys(menu).map((k) => k.slice(0, 7)))].sort();
  const pick = months.includes(cur) ? cur : months.find((m) => m > cur) || months.at(-1) || cur;
  const [y, m] = pick.split('-').map(Number);
  return { y, m: m - 1 };
}

// 월요일 시작 주 단위로 나누기. 토요일 식단이 하나라도 있으면 토요일 열 추가
function buildWeeks(y, m) {
  const prefix = `${y}-${pad(m + 1)}`;
  const hasSat = Object.keys(menu).some((k) => k.startsWith(prefix) && new Date(k + 'T00:00').getDay() === 6);
  const cols = hasSat ? 6 : 5;
  const first = new Date(y, m, 1);
  const last = new Date(y, m + 1, 0);
  const start = new Date(y, m, 1 - ((first.getDay() + 6) % 7));
  const weeks = [];
  for (const d = new Date(start); d <= last; d.setDate(d.getDate() + 7)) {
    const days = Array.from({ length: cols }, (_, i) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + i));
    if (days.some((x) => x.getMonth() === m)) weeks.push(days);
  }
  return { weeks, cols };
}

function cellInfo(d) {
  const k = keyOf(d);
  const v = menu[k];
  return {
    d, k,
    out: d.getMonth() !== view.m,
    today: k === todayKey,
    off: typeof v === 'string',
    items: Array.isArray(v) ? v : typeof v === 'string' ? [v] : [],
  };
}

// 첫 번째(국)는 굵게 한 줄, 나머지 반찬은 이어서 표시
function itemsHTML(items) {
  const line = (arr) => arr.map((it) => `<span>${esc(it)}</span>`).join(' ');
  if (items.length <= 1) return `<p class="main">${line(items)}</p>`;
  return `<p class="main">${line(items.slice(0, 1))}</p><p class="sides">${line(items.slice(1))}</p>`;
}

function render() {
  const { y, m } = view;
  document.getElementById('menuTitle').textContent = `${y}년 ${m + 1}월 식단표`;
  const prefix = `${y}-${pad(m + 1)}`;
  if (!Object.keys(menu).some((k) => k.startsWith(prefix))) {
    body.innerHTML = '<p class="menu-empty">아직 등록된 식단이 없어요.</p>';
    return;
  }

  const { weeks, cols } = buildWeeks(y, m);
  const cls = (c) => [c.today && 'is-today', c.off && 'is-off', c.out && 'is-out'].filter(Boolean).join(' ');
  const todayBadge = '<span class="badge">오늘</span>';

  // 데스크톱 표
  let table = '<table class="menu-table"><thead><tr><th></th>';
  for (let i = 0; i < cols; i++) table += `<th>${DAY[i + 1]}</th>`;
  table += '</tr></thead><tbody>';

  // 모바일 카드
  let cards = '<div class="cards">';

  weeks.forEach((days, i) => {
    const cells = days.map(cellInfo);
    const current = cells.some((c) => c.today);
    const inMonth = cells.filter((c) => !c.out);

    table += `<tr class="${current ? 'is-current' : ''}"><th>${i + 1}주차</th>`;
    cells.forEach((c) => {
      table += `<td class="${cls(c)}">`;
      if (!c.out) {
        table += `<span class="date">${c.d.getDate()}${c.today ? todayBadge : ''}</span>`;
        table += itemsHTML(c.items);
      }
      table += '</td>';
    });
    table += '</tr>';

    const a = inMonth[0].d, b = inMonth.at(-1).d;
    cards += `<article class="week-card${current ? ' is-current' : ''}">
      <h3>${i + 1}주차${current ? '<span class="badge">이번 주</span>' : ''}<span class="range">${m + 1}.${a.getDate()} – ${m + 1}.${b.getDate()}</span></h3>`;
    inMonth.forEach((c) => {
      cards += `<div class="day-row ${cls(c)}">
        <div class="day">${DAY[c.d.getDay()]}${c.today ? todayBadge : ''}<small>${m + 1}/${c.d.getDate()}</small></div>
        <div>${c.items.length ? itemsHTML(c.items) : '<span class="muted">-</span>'}</div>
      </div>`;
    });
    cards += '</article>';
  });

  body.innerHTML = table + '</tbody></table>' + cards + '</div>';
}

function changeMonth(diff) {
  const d = new Date(view.y, view.m + diff, 1);
  view = { y: d.getFullYear(), m: d.getMonth() };
  render();
}
document.getElementById('prevMonth').addEventListener('click', () => changeMonth(-1));
document.getElementById('nextMonth').addEventListener('click', () => changeMonth(1));
document.getElementById('printBtn').addEventListener('click', () => window.print());

// 모바일에서 식단표로 이동하면 이번 주 카드가 바로 보이게
function scrollToThisWeek() {
  const card = document.querySelector('.week-card.is-current');
  if (!card || !card.offsetParent) return false; // 데스크톱(카드 숨김)이면 섹션 상단으로
  card.scrollIntoView({ behavior: 'smooth' });
  return true;
}
document.querySelectorAll('a[href="#menu"]').forEach((a) =>
  a.addEventListener('click', (e) => {
    if (!view) return;
    const init = initialMonth();
    if (init.y !== view.y || init.m !== view.m) { view = init; render(); }
    if (scrollToThisWeek()) {
      e.preventDefault();
      history.replaceState(null, '', '#menu');
    }
  })
);
