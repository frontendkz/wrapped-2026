const columns = Array.from(document.querySelectorAll('th'));
const compact = q('#compact');
const node = (tag, text) => {
  const element = document.createElement(tag);
  element.textContent = text;
  return element;
};

const narrow = matchMedia('(max-width:960px)');
const body = q('tbody');
let results = [];

function cardButton(row) {
  const button = node('button', 'Карточка');
  button.className = 'openCard';
  button.setAttribute('aria-label', 'Карточка ' + row[0]);
  button.onclick = () => openCard(row);
  return button;
}

function compactEntry(row, position, metric) {
  const details = document.createElement('details');
  const summary = document.createElement('summary');
  summary.append(node('span', position), node('b', row[0]), node('strong',row[metric]));
  details.append(summary);
  details.addEventListener('toggle', () => {
    const list = document.createElement('dl');
    row.slice(1).forEach((n,j) => list.append(node('dt', columns[j+2].textContent),node('dd',n)));
    details.append(list);
  }, {once:true});
  const entry = document.createElement('div');
  entry.className = 'entry';
  entry.append(details,cardButton(row));
  return entry;
}

function tableEntry(row, position, metric) {
  const tr = document.createElement('tr');
  [position,...row].forEach((text,j) => {
    const cell = tr.insertCell();
    cell.textContent = text;
    if (j === metric+1) cell.className = 'on';
  });
  tr.insertCell().append(cardButton(row));
  return tr;
}

function appendPage(start) {
  const metric = sort.selectedIndex+1;
  const total = results.length;
  const container = narrow.matches ? compact : body;
  const entry = narrow.matches ? compactEntry : tableEntry;
  for (const {row,position} of results.slice(start,limit)) {
    container.append(entry(row,position,metric));
  }
  q('#matches').textContent = total
    ? columns[metric+1].textContent + ' · ' + Math.min(limit,total) + ' из ' + total
    : 'Совпадений нет. Попробуй часть ника или имени.';
  q('#full').hidden = !total;
  more.hidden = total <= limit;
  more.textContent = 'Ещё ' + Math.min(20,Math.max(0,total-limit));
}

function draw() {
  const metric = sort.selectedIndex+1;
  const query = find.value.trim().toLowerCase();
  const rows = [...people].sort((a,b) => b[metric] - a[metric]);
  body.replaceChildren();
  compact.replaceChildren();
  columns.forEach(col => col.removeAttribute('aria-sort'));
  columns[metric+1].setAttribute('aria-sort', 'descending');
  results = [];
  let position = 0;
  rows.forEach((row,i) => {
    if (!i || row[metric]!==rows[i-1][metric]) position=i+1;
    if (row[0].toLowerCase().includes(query)) results.push({row,position});
  });
  appendPage(0);
}
find.oninput = sort.onchange = () => {limit=20; draw()};
more.onclick = () => {
  const first = limit;
  limit+=20;
  appendPage(first);
  if (narrow.matches) compact.children[first].querySelector('summary').focus();
  else {
    const row = body.rows[first];
    row.tabIndex = -1;
    row.focus();
  }
};
narrow.addEventListener('change',draw);
draw();

const mobile = matchMedia('(max-width:800px),(pointer:coarse)');
const calendar = q('#calendar'), month = q('#month'), axis = q('#axis');
const dates = days.map((_,i) => new Date(2026,0,i+1));
const mondayIndex = date => (date.getDay()+6)%7;
const monthNames = Array.from({length:12},(_,m) => new Date(2026,m,1).toLocaleString('ru',{month:'long'}));
monthNames.forEach((name,i) => month.add(new Option(name[0].toUpperCase()+name.slice(1),i)));
const thresholds = {bar:[1,30,100,200,400], juniors:[1,3,6,12,20]}[document.documentElement.dataset.edition] || [1,10,30,75,150];
const peak = Math.max(...days.map(d=>d[0]));
let selected = days.findIndex(([n]) => n === peak);
const dateFormat = new Intl.DateTimeFormat("ru",{day:"numeric",month:"long"});
function stats(i) {
  const [n,u] = days[i];
  return dateFormat.format(dates[i])+' · сообщений '+n+' · авторов '+u;
}
function selectDay(i) {
  const old = calendar.querySelector('[aria-pressed="true"]');
  if (old) {
    old.tabIndex = -1;
    old.setAttribute('aria-pressed','false');
  }
  selected = i;
  const current = calendar.querySelector('[value="'+i+'"]');
  current.tabIndex = 0;
  current.setAttribute('aria-pressed','true');
  q('#date').textContent = stats(i);
}
function renderCalendar() {
  const m = dates[selected].getMonth();
  month.value = m;
  q('#prev').disabled = m===0;
  q('#next').disabled = m===11;
  axis.replaceChildren();
  calendar.replaceChildren();
  if (mobile.matches) {
    for (const day of ['Пн','Вт','Ср','Чт','Пт','Сб','Вс']) axis.append(node('span',day));
  }
  days.forEach(([n],i) => {
    const date = dates[i];
    if (mobile.matches && date.getMonth() !== m) return;
    if (!mobile.matches && date.getDate() === 1) {
      const label = node('span', monthNames[date.getMonth()].slice(0,3));
      label.style.gridColumn = (Math.floor((i+3)/7)+1)+' / span 2';
      axis.append(label);
    }
    const b = node('button',date.getDate());
    b.value = i;
    b.tabIndex = -1;
    b.setAttribute('aria-pressed','false');
    b.title = stats(i);
    b.setAttribute('aria-label',b.title);
    const level = thresholds.filter(x=>n>=x).length;
    b.style.background = ['#e2dfd7','#d9d0fd','#b8a8fb','#6945df','#4921d9','#ff7249'][level];
    if (level===3 || level===4) b.className = 'deep';
    if (mobile.matches && date.getDate()===1) b.style.gridColumn = mondayIndex(date)+1;
    b.onclick = b.onfocus = () => selectDay(i);
    b.onpointerenter = () => {if (!mobile.matches && !calendar.matches(':focus-within')) q('#date').textContent = b.title};
    calendar.append(b);
  });
  selectDay(selected);
}
calendar.onmouseleave = () => q('#date').textContent = stats(selected);
calendar.onkeydown = e => {
  const steps = mobile.matches ? [-1,1,-7,7] : [-7,7,-1,1];
  const step = steps[['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].indexOf(e.key)];
  if (!step) return;
  e.preventDefault();
  const next = Math.min(days.length-1, Math.max(0,selected+step));
  if (mobile.matches && dates[next].getMonth()!==dates[selected].getMonth()) {
    selected = next;
    renderCalendar();
  }
  calendar.querySelector('[value="'+next+'"]').focus();
};
function setMonth(m) {
  selected = dates.findIndex(d=>d.getMonth()===m);
  renderCalendar();
}
month.onchange = () => setMonth(Number(month.value));
q('#prev').onclick = () => setMonth(Number(month.value)-1);
q('#next').onclick = () => setMonth(Number(month.value)+1);
mobile.addEventListener('change',renderCalendar);
renderCalendar();
