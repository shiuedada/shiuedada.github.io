'use strict';
const $ = selector => document.querySelector(selector);
const trips = window.TRIPS;
const menu = $('.menu');
const nav = $('#navigation');
function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? '關閉選單' : '開啟選單');
  nav.classList.toggle('open', open);
}
menu.onclick = () => setMenu(!nav.classList.contains('open'));
document.addEventListener('click', e => {
  if (!menu.contains(e.target)) setMenu(false);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && nav.classList.contains('open')) {
    setMenu(false);
    menu.focus();
  }
});
const sections = [...document.querySelectorAll('main section')];
function markSection() {
  const current = sections.filter(el => el.getBoundingClientRect().top <= 115).pop() || sections[0];
  document.querySelectorAll('nav a').forEach(a => {
    if (a.hash === '#' + current.id) a.setAttribute('aria-current', 'location');
    else a.removeAttribute('aria-current');
  });
}
window.addEventListener('scroll', markSection, {passive:true});
window.addEventListener('resize', markSection);

const filters = $('.filters');
const grid = $('.cards');
function displayTrips(group) {
  grid.replaceChildren();
  for (const trip of trips) {
    if (group && trip.category !== group) continue;
    const card = document.createElement('article');
    card.className = 'card';
    card.innerHTML = '<div class="cover"><img alt="" loading="lazy"></div>' +
      '<div class="info"><p class="date"><svg aria-hidden="true"><use href="#calendar"/></svg></p>' +
      '<h3></h3><p class="highlights"></p><button type="button" class="view">查看行程 DM <svg aria-hidden="true"><use href="#arrow"/></svg></button></div>';
    const image = card.querySelector('img');
    image.onerror = () => {
      image.onerror = null;
      image.src = trip.dm;
      image.classList.add('fallback');
    };
    if (!trip.cover) image.classList.add('fallback');
    image.src = trip.cover || trip.dm;
    card.querySelector('h3').textContent = trip.title;
    card.querySelector('.date').append(trip.dates || '出發日期歡迎洽詢');
    card.querySelector('.highlights').textContent = trip.highlights || trip.category;
    const button = card.querySelector('button');
    button.setAttribute('aria-label', '查看' + trip.title + '行程 DM');
    button.setAttribute('aria-haspopup','dialog');
    button.onclick = () => openTrip(trip);
    grid.append(card);
  }
}
for (const group of ['', ...new Set(trips.map(t => t.category).filter(Boolean))]) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = group || '全部';
  button.setAttribute('aria-pressed', String(!group));
  button.onclick = () => {
    for (const el of filters.children) el.setAttribute('aria-pressed', String(el === button));
    displayTrips(group);
  };
  filters.append(button);
}
displayTrips('');
markSection();

const viewer = $('#viewer'), sheet = $('.sheet'), poster = $('#poster');
const levels = [1, 1.25, 1.5, 2, 2.5, 3, 4];
let level = 0;
function zoomTo(next, x = sheet.clientWidth / 2, y = sheet.clientHeight / 2) {
  next = Math.max(0, Math.min(next, levels.length - 1));
  const ratio = levels[next] / levels[level];
  const left = (sheet.scrollLeft + x) * ratio - x;
  const top = (sheet.scrollTop + y) * ratio - y;
  level = next;
  poster.style.width = levels[level] * 100 + '%';
  $('#scale').textContent = poster.style.width;
  $('#minus').disabled = level === 0;
  $('#plus').disabled = level === levels.length - 1;
  sheet.classList.toggle('magnified', level > 0);
  sheet.scrollTo(left, top);
}
function openTrip(trip) {
  $('#dm-title').textContent = trip.title;
  poster.alt = trip.title + '行程 DM，' + trip.dates + '。' + trip.highlights + '。報價僅供參考。';
  poster.src = trip.dm;
  $('#download').href = trip.dm;
  document.body.classList.add('reading');
  viewer.showModal();
  zoomTo(0);
  sheet.scrollTo(0,0);
}
$('#plus').onclick = () => zoomTo(level + 1);
$('#minus').onclick = () => zoomTo(level - 1);
$('#scale').onclick = () => zoomTo(0);
$('#dismiss').onclick = $('#inquire').onclick = () => viewer.close();
viewer.addEventListener('close', () => document.body.classList.remove('reading'));
viewer.onclick = e => {
  if (e.target === viewer) viewer.close();
};
viewer.onkeydown = e => {
  if (e.ctrlKey || e.metaKey) return;
  if (e.key === '+' || e.key === '=') zoomTo(level+1);
  if (e.key === '-') zoomTo(level-1);
  if (e.key === '0') zoomTo(0);
};
poster.ondblclick = e => {
  const rect = sheet.getBoundingClientRect();
  zoomTo(level ? 0 : 3, e.clientX - rect.left, e.clientY - rect.top);
};
let drag;
poster.onpointerdown = e => {
  if (e.pointerType !== 'mouse' || e.button !== 0 || !level) return;
  poster.setPointerCapture(e.pointerId);
  drag = { x:e.clientX+sheet.scrollLeft, y:e.clientY+sheet.scrollTop };
};
poster.onpointermove = e => {
  if (drag) sheet.scrollTo(drag.x-e.clientX, drag.y-e.clientY);
};
poster.onlostpointercapture = () => { drag = null; };

let timer;
function announce(message) {
  const notice = $('#notice');
  notice.textContent = message;
  notice.classList.add('active');
  clearTimeout(timer);
  timer = setTimeout(() => notice.classList.remove('active'), 3300);
}
$('#line').onclick = async () => {
  const id = $('#line b');
  try {
    await navigator.clipboard.writeText(id.textContent);
  } catch {
    const selection = window.getSelection();
    selection.selectAllChildren(id);
    try {
      if (!document.execCommand('copy')) throw new Error();
      selection.removeAllRanges();
    } catch {
      announce('請手動複製 LINE ID　' + id.textContent);
      return;
    }
  }
  announce('已複製 ' + id.textContent + '，請到 LINE 以 ID 搜尋好友');
};
