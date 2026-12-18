// Same ranking rule as the table: tied totals share a place.
const personal = q('#personal');
const preview = q('#preview');
const statusLine = q('#cardStatus');
const save = q('#save'), share = q('#share'), sendLink = q('#sendLink');
const copyLink = q('#copyLink'), manualLink = q('#manualLink');
const labels = ['Сообщения','Активные дни','Реакции','Ответы другим','Ответы мне','Адресаты'];
const categories = ['по сообщениям','по активным дням','по реакциям','по ответам другим','по ответам мне','по числу адресатов'];
const cardBase = 'https://frontendkz.github.io/wrapped-2026/#card/';
let activeFile, activeUrl, revision = 0;
const logo = q('nav img');

function highlight(row) {
  if (row[1] === 1) return row[3] >= 5 ? 'Камео года' : 'Одно сообщение за год';
  const ranks = categories.map((_,i)=>1+people.filter(other=>other[i+1]>row[i+1]).length);
  const best = Math.min(...ranks);
  const category = ranks.indexOf(best);
  if (best <= 100) return '№' + best + ' ' + categories[category];
  if (row[3] >= row[1]) return 'Реакций не меньше, чем сообщений';
  if (row[5] > row[1]) return 'Ответов больше, чем сообщений';
  if (row[4] > row[1]/2) return 'Больше половины реплик — ответы';
  if (row[2] === 1) return 'Весь год за один день';
  return 'Мой год в чате';
}

async function makeCard(row) {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext('2d');
  const ink = '#201c2b', lime = '#d7fc62', purple = '#5634e7', paper = '#f7f4ea';
  await Promise.all([document.fonts.load('800 72px "Manrope Variable"', 'Мой Wrapped '+row[0]),logo.decode()]);
  function rect(x,y,w,h,r,color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x,y,w,h,r);
    ctx.fill();
  }
  function text(value,x,y,size,color,width=948,weight=800) {
    ctx.fillStyle = color;
    do {
      ctx.font = weight+' '+size+'px "Manrope Variable", sans-serif';
      size--;
    } while (ctx.measureText(value).width>width && size>24);
    ctx.fillText(value,x,y,width);
  }
  rect(0,0,1080,1350,0,purple);
  ctx.save();
  rect(62,56,88,88,20,ink);
  ctx.clip();
  ctx.drawImage(logo,62,56,88,88);
  ctx.restore();
  text('Frontend KZ',172,116,46,paper);
  ctx.textAlign='right';
  text('01.01 — 17.12',1016,112,34,paper,360,700);
  ctx.textAlign='left';
  text('Wrapped',58,324,140,paper,605);
  text('2026',58,472,158,lime);
  // The same two speech bubbles as the cover, drawn at export resolution.
  ctx.save();
  ctx.translate(728,218);
  ctx.rotate(.15);
  ctx.scale(.93,.93);
  ctx.translate(0,-44);
  for (const [color,path] of [
    ['#ff7249','M90 65H325V225H290V265L235 225H90Z'],
    [ink,'M25 28H275V195H120L65 239V195H25Z'],
    [lime,'M15 18H265V185H110L55 229V185H15Z']
  ]) {
    ctx.fillStyle=color;
    ctx.fill(new Path2D(path));
  }
  ctx.strokeStyle=ink;
  ctx.lineWidth=16;
  ctx.stroke(new Path2D('M62 91l24-24 24 24m56 0 24-24 24 24M80 114v18h18v15h78v-15h18v-18'));
  ctx.restore();
  rect(0,548,1080,802,0,paper);
  text(row[0],60,680,87,ink);
  text(highlight(row),64,750,46,purple);
  rect(64,806,952,3,0,ink);
  labels.forEach((label,i)=>{
    const x=64+(i%3)*326,y=937+Math.floor(i/3)*191;
    text(row[i+1],x,y,102,ink,295);
    text(label,x,y+52,34,ink,295,650);
  });
  rect(0,1238,1080,112,0,lime);
  text('frontendkz.github.io/wrapped-2026',64,1309,40,ink);
  return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob ? resolve(blob) : reject(new Error('PNG')), 'image/png'));
}

function releasePreview() {
  if (preview.src) URL.revokeObjectURL(preview.src);
  preview.removeAttribute('src');
  preview.hidden=true;
  save.removeAttribute('href');
  activeFile=null;
}

async function openCard(row) {
  const current = ++revision;
  releasePreview();
  activeUrl=cardBase+encodeURIComponent(row[0]);
  manualLink.hidden=true;
  q('.cardActions').hidden=true;
  statusLine.textContent='Готовим карточку…';
  personal.showModal();
  personal.scrollTop=0;
  try {
    const blob=await makeCard(row);
    if (current!==revision) return;
    save.download='Frontend-KZ-2026-'+row[0].replace(/[^\p{L}\p{N}_-]+/gu,'')+'.png';
    save.href=preview.src=URL.createObjectURL(blob);
    preview.alt=[row[0],highlight(row),...labels.map((label,i)=>label+' '+row[i+1])].join('. ');
    preview.hidden=false;
    if (navigator.share && navigator.canShare && typeof File==='function') {
      const file=new File([blob],save.download,{type:'image/png'});
      if (navigator.canShare({files:[file]})) activeFile=file;
    }
    share.hidden=!activeFile;
    sendLink.hidden=!!activeFile;
    sendLink.href='https://t.me/share/url?'+new URLSearchParams({url:activeUrl,text:'Мой Frontend KZ Wrapped 2026'});
    q('.cardActions').hidden=false;
    statusLine.textContent='';
  } catch {
    if (current===revision) statusLine.textContent='Не удалось собрать PNG. Открой ссылку в браузере и попробуй ещё раз.';
  }
}
share.onclick=async()=>{
  try {
    await navigator.share({files:[activeFile]});
  } catch (error) {
    if (error.name!=='AbortError') {
      statusLine.textContent='Скачай PNG или отправь ссылку через Telegram.';
      share.hidden=true;
      sendLink.hidden=false;
    }
  }
};
copyLink.onclick=async()=>{
  try {
    await navigator.clipboard.writeText(activeUrl);
    statusLine.textContent='Ссылка скопирована';
  } catch {
    manualLink.value=activeUrl;
    manualLink.hidden=false;
    manualLink.select();
  }
};
q('#dismiss').onclick=()=>personal.close();
personal.onclose=()=>{
  if (personal.open) return;
  revision++;
  releasePreview();
  if(location.hash.startsWith('#card/')) history.replaceState(null,'','#mine');
};
function fromLink() {
  if (!location.hash.startsWith('#card/')) return;
  let name;
  try { name=decodeURIComponent(location.hash.slice(6)); } catch { return; }
  const row=people.find(person=>person[0]===name);
  if (row) openCard(row);
  else q('#mine').scrollIntoView();
}
addEventListener('hashchange',fromLink);
fromLink();
