// Same ranking rule as the table: tied totals share a place.
const personal = q('#personal');
const preview = q('#preview');
const statusLine = q('#cardStatus');
const save = q('#save'), share = q('#share'), sendLink = q('#sendLink');
const copyLink = q('#copyLink'), manualLink = q('#manualLink');
const labels = ['Сообщения','Активные дни','Реакции','Ответы другим','Ответы мне','Адресаты'];
const categories = ['по сообщениям','по активным дням','по реакциям','по ответам другим','по ответам мне','по числу адресатов'];
const {edition='',name:chatName='Frontend KZ',chat:chatSlug='frontendkz',end:editionEnd='17.12'} = document.documentElement.dataset;
const editionPath = 'frontendkz.github.io/wrapped-2026' + (edition ? '/'+edition : '');
const cardBase = 'https://'+editionPath+'/#card/';
let activeFile, activeUrl, revision = 0;
const logo = q('nav img');

// Fetch the quote collection only when someone heads for the ranking.
// Self-contained offline copies already include it.
let quotesReady;
function loadQuotes() {
  if (typeof cardQuotes !== 'undefined') return Promise.resolve(cardQuotes);
  if (!quotesReady) {
    quotesReady = new Promise(resolve => {
      const script = document.createElement('script');
      script.src = 'quotes.js';
      script.onload = () => resolve(typeof cardQuotes === 'undefined' ? null : cardQuotes);
      script.onerror = () => {
        quotesReady = null;
        script.remove();
        resolve(null);
      };
      document.head.append(script);
    });
  }
  return quotesReady;
}
for (const link of document.querySelectorAll('.myCard, a[href="#rank"]')) {
  link.addEventListener('click',loadQuotes);
  link.addEventListener('pointerenter',loadQuotes,{once:true});
}
q('#rank').addEventListener('focusin',loadQuotes,{once:true});
if (location.hash === '#mine' || location.hash === '#rank') loadQuotes();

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

const variants = q('#variants'), original = q('#original');
const modes = { popular:'По реакциям', replies:'По ответам', fun:'Юмор', stats:'Без цитаты' };
function caption(quote) {
  if (quote.kind === 'fun') return '😁  🤣   ·   ' + quote.fun;
  if (quote.kind === 'replies') return 'Ответов: ' + quote.replies;
  return 'Реакций: ' + quote.reactions;
}

// Keep complete words and shrink only until the entire quote fits.
function wrapQuote(ctx, message) {
  const words = message.split(' ');
  for (let size=66; size>=24; size-=2) {
    ctx.font = '800 '+size+'px "Manrope Variable",sans-serif';
    const lines = [''];
    for (const word of words) {
      const current = lines.at(-1);
      const next = current ? current+' '+word : word;
      if (current && ctx.measureText(next).width>862) lines.push(word);
      else lines[lines.length-1] = next;
    }
    if (lines.length*size*1.24<=250 && lines.every(l=>ctx.measureText(l).width<=862)) return {lines,size};
  }
  throw new Error('Quote exceeds card');
}

async function makeCard(row, quote) {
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
  text(chatName,172,116,46,paper,545);
  ctx.textAlign='right';
  text('01.01 — '+editionEnd,1016,112,34,paper,360,700);
  ctx.textAlign='left';
  if (quote) {
    text('Wrapped',60,267,108,paper,474);
    text('2026',550,267,108,lime,257);
  } else {
    text('Wrapped',58,324,140,paper,605);
    text('2026',58,472,158,lime);
  }
  // The same two speech bubbles as the cover, drawn at export resolution.
  ctx.save();
  ctx.translate(quote?837:728,quote?178:218);
  ctx.rotate(.15);
  const scale=quote ? 0.56 : 0.93;
  ctx.scale(scale,scale);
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
  if (quote) {
    rect(0,338,1080,1012,0,paper);
    text(row[0],60,438,78,ink);
    text(highlight(row),64,503,42,purple);
    rect(60,550,960,366,38,ink);
    ctx.fill(new Path2D('M96 903L96 950L165 903Z'));
    const {lines,size} = wrapQuote(ctx,quote.text);
    const step = size*1.24;
    const first = 691-(lines.length-1)*step/2+size*0.32;
    lines.forEach((line,i)=>text(line,106,first+i*step,size,paper,868));
    text(quote.date+'  /  2026',106,871,32,lime,395,700);
    ctx.textAlign='right';
    text(caption(quote),974,871,36,lime,432);
    ctx.textAlign='left';
  } else {
    rect(0,548,1080,802,0,paper);
    text(row[0],60,680,87,ink);
    text(highlight(row),64,750,46,purple);
    rect(64,806,952,3,0,ink);
  }
  labels.forEach((label,i)=>{
    const x=64+(i%3)*326,y=quote ? 1028+Math.floor(i/3)*130 : 937+Math.floor(i/3)*191;
    text(row[i+1],x,y,quote ? 74 : 102,ink,295);
    text(label,x,y+(quote ? 43 : 52),34,ink,295,650);
  });
  rect(0,1238,1080,112,0,lime);
  text(editionPath,64,1309,40,ink);
  // Chrome can defer the first HTMLCanvasElement.toBlob until an idle period.
  // Keep text rendering on the document canvas for consistent font metrics.
  if (typeof OffscreenCanvas !== 'undefined' && OffscreenCanvas.prototype.convertToBlob) {
    const encoder = new OffscreenCanvas(canvas.width,canvas.height);
    const context = encoder.getContext('2d');
    if (context) {
      context.drawImage(canvas,0,0);
      return encoder.convertToBlob({type:'image/png'});
    }
  }
  return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob ? resolve(blob) : reject(new Error('PNG')), 'image/png'));
}

// Keep only the current dialog’s variants. Object URLs still belong to the preview.
const cardBlobs = new Map();

function releasePreview() {
  if (preview.src) URL.revokeObjectURL(preview.src);
  preview.removeAttribute('src');
  preview.hidden=true;
  save.removeAttribute('href');
  activeFile=null;
}

async function openCard(row, mode) {
  const request = ++revision;
  cardBlobs.clear();
  releasePreview();
  variants.hidden=original.hidden=copyLink.hidden=manualLink.hidden=true;
  q('.cardActions').hidden=true;
  statusLine.textContent='Готовим карточку…';
  if (!personal.open) personal.showModal();
  personal.scrollTop=0;
  const quotes = await loadQuotes();
  if (request!==revision || !personal.open) return;
  copyLink.hidden=false;
  const options = [...(quotes?.get(row[0]) || []),null];
  const selected = options.find(item=>(item?.kind || 'stats')===mode);
  variants.replaceChildren();
  variants.hidden=options.length===1;
  for (const item of options) {
    const button=document.createElement('button');
    button.value=item?.kind || 'stats';
    button.textContent=modes[button.value];
    button.onclick=()=>renderCard(row,item,options[0]);
    variants.append(button);
  }
  await renderCard(row,selected===undefined ? options[0] : selected,options[0],!quotes);
}

async function renderCard(row,quote,primary,offline=false) {
  const current = ++revision;
  releasePreview();
  const mode=quote?.kind || 'stats';
  for (const button of variants.children) button.setAttribute('aria-pressed',button.value===mode);
  activeUrl=cardBase+encodeURIComponent(row[0]);
  if (offline || mode!==(primary?.kind || 'stats')) activeUrl+='/'+mode;
  original.hidden=!quote;
  if (quote) original.href='https://t.me/'+chatSlug+'/'+quote.id;
  if (location.hash.startsWith('#card/')) history.replaceState(null,'','#card/'+activeUrl.slice(cardBase.length));
  manualLink.hidden=true;
  q('.cardActions').hidden=true;
  statusLine.textContent='Готовим карточку…';
  try {
    const blob=cardBlobs.get(mode) || await makeCard(row,quote);
    if (current!==revision) return;
    cardBlobs.set(mode,blob);
    save.download='Frontend-KZ-2026-'+(edition ? edition+'-' : '')+row[0].replace(/[^\p{L}\p{N}_-]+/gu,'')+'.png';
    save.href=preview.src=URL.createObjectURL(blob);
    preview.alt=[row[0],highlight(row),...(quote?[quote.text,caption(quote)]:[]),...labels.map((label,i)=>label+' '+row[i+1])].join('. ');
    preview.hidden=false;
    if (navigator.share && navigator.canShare && typeof File==='function') {
      const file=new File([blob],save.download,{type:'image/png'});
      if (navigator.canShare({files:[file]})) activeFile=file;
    }
    share.hidden=!activeFile;
    sendLink.hidden=!!activeFile;
    sendLink.href='https://t.me/share/url?'+new URLSearchParams({url:activeUrl,text:'Мой '+chatName+' Wrapped 2026'});
    q('.cardActions').hidden=false;
    statusLine.textContent=offline ? 'Цитаты не загрузились. Доступна карточка со статистикой.' : '';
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
  cardBlobs.clear();
  releasePreview();
  if(location.hash.startsWith('#card/')) history.replaceState(null,'','#mine');
};
function fromLink() {
  if (!location.hash.startsWith('#card/')) return;
  const [key,mode]=location.hash.slice(6).split('/');
  let name;
  try { name=decodeURIComponent(key); } catch { return; }
  const row=people.find(person=>person[0]===name);
  if (row) openCard(row,mode);
  else q('#mine').scrollIntoView();
}
addEventListener('hashchange',fromLink);
fromLink();
