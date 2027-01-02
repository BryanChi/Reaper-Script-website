'use strict';
// Keep the same FXD draw-list renderer as the January gallery.
  const color = n => '#' + (n >>> 0).toString(16).padStart(8, '0');
  function draw(ctx, [op, ...a]) {
    const [x,y,u,v,c,r,t,k,l,m] = a;
    function paint(ink, thickness) {
      if (op.endsWith('Filled')) {
        ctx.fillStyle = color(ink);
        ctx.fill();
      } else {
        ctx.strokeStyle = color(ink);
        ctx.lineWidth = thickness || 1;
        ctx.stroke();
      }
    }
    function text(x, y, size, ink, label) {
      ctx.font = '500 ' + size + 'px Arial, sans-serif';
      ctx.fillStyle = color(ink);
      ctx.textBaseline = 'top';
      ctx.fillText(label, x, y + size * .07);
    }
    ctx.beginPath();
    switch (op) {
      case 'PushClipRect': ctx.save(); ctx.rect(x,y,u-x,v-y); ctx.clip(); break;
      case 'PopClipRect': ctx.restore(); break;
      case 'Line': ctx.moveTo(x,y); ctx.lineTo(u,v); paint(c,r); break;
      case 'Rect': case 'RectFilled':
        ctx.roundRect(x,y,u-x,v-y,Math.max(0,r||0)); paint(c,k); break;
      case 'RectFilledMultiColor': {
        const vertical = c === r || k === t;
        const gradient = ctx.createLinearGradient(x,y,vertical ? x : u,vertical ? v : y);
        gradient.addColorStop(0,color(c)); gradient.addColorStop(1,color(vertical ? k : r));
        ctx.fillStyle = gradient; ctx.fillRect(x,y,u-x,v-y); break;
      }
      case 'Circle': case 'CircleFilled':
        ctx.arc(x,y,Math.abs(u),0,Math.PI*2); paint(v,r); break;
      case 'Text': text(x,y,12,u,v); break;
      case 'TextEx': text(u,v,y,c,r); break;
      case 'Triangle': case 'TriangleFilled':
        ctx.moveTo(x,y); ctx.lineTo(u,v); ctx.lineTo(c,r); ctx.closePath(); paint(t,k); break;
      case 'Quad': case 'QuadFilled':
        ctx.moveTo(x,y); ctx.lineTo(u,v); ctx.lineTo(c,r); ctx.lineTo(t,k); ctx.closePath(); paint(l,m); break;
      case 'BezierCubic':
        ctx.moveTo(x,y); ctx.bezierCurveTo(u,v,c,r,t,k); paint(l,m); break;
    }
  }
const $ = selector => document.querySelector(selector);
const catalog = new Map();
const query = $('#query'), maker = $('#maker'), fresh = $('#fresh');
const dialog = $('dialog');
const normalize = text => text.toLowerCase().replace(/[^a-z0-9]/g,'');
const collator = new Intl.Collator('en',{numeric:true,sensitivity:'base'});
let onlyNew = location.hash === '#new';
$('#close').onclick = () => dialog.close();
dialog.onclick = e => { if(e.target === dialog) dialog.close(); };

async function preview(item, full) {
  if(item.image) {
    const img = new Image();
    img.alt = item.name;
    img.src = item.image;
    await img.decode();
    return img;
  }
  const response = await fetch('/fx-devices/gallery/'+item.id+'.json');
  if(!response.ok) throw Error('Missing preview');
  const data = await response.json();
  if(data.controls) {
    const list = document.createElement('span');
    list.className = 'map';
    for(const [name] of data.controls.slice(0,full ? data.controls.length : 6)) {
      const tag = document.createElement('span');
      tag.textContent = name;
      list.append(tag);
    }
    return list;
  }
  const canvas = document.createElement('canvas');
  canvas.width = data.width*2;
  canvas.height = 432;
  const ctx = canvas.getContext('2d');
  ctx.scale(2,2);
  ctx.translate(-120,-80);
  for(const op of data.ops) draw(ctx,op);
  return canvas;
}
async function show(target,item,full=false) {
  target.textContent = 'Loading…';
  try {
    const el = await preview(item,full);
    if(target.isConnected) target.replaceChildren(el);
  } catch {
    target.textContent = 'Preview unavailable';
  }
}
const observer = new IntersectionObserver(entries => {
  for(const e of entries) {
    if(!e.isIntersecting || !e.target.isConnected) continue;
    observer.unobserve(e.target);
    show(e.target,e.target.item);
  }
},{rootMargin:'450px'});
function card(item) {
  const button = document.createElement('button');
  button.className = 'card';
  const view = document.createElement('span');
  view.className = 'view';
  view.item = item;
  observer.observe(view);
  button.append(view,item.name);
  if(item.fresh) {
    const badge = document.createElement('b');
    badge.textContent = 'NEW';
    button.append(badge);
  }
  if(item.map) button.append(' · Control map');
  button.onclick = () => {
    const box = document.createElement('section');
    $('article').replaceChildren(box);
    $('#title').textContent = item.maker+' / '+item.name;
    dialog.showModal();
    show(box,item,true);
  };
  return button;
}
function display() {
  observer.disconnect();
  fresh.setAttribute('aria-pressed',String(onlyNew));
  const result = document.createDocumentFragment();
  let total = 0;
  const words = query.value.split(/\s+/).map(normalize);
  for(const [brand,items] of catalog) {
    if(maker.value && brand !== maker.value) continue;
    const matches = items.filter(item => (!onlyNew || item.fresh) && words.every(w=>item.search.includes(w)));
    if(!matches.length) continue;
    total += matches.length;
    const title = document.createElement('h2'), count = document.createElement('small');
    count.textContent = matches.length+(matches.length===1?' layout':' layouts');
    title.append(brand,count);
    const grid = document.createElement('div');
    grid.className = 'grid';
    grid.append(...matches.map(card));
    result.append(title,grid);
  }
  $('main').replaceChildren(total ? result : 'No matches. Clear your search or change the filters.');
  $('output').textContent = total+(total===1?' layout':' layouts');
}
async function init() {
  const data = await (await fetch('/assets/forum/fxd-makers/catalog.json')).json();
  data.sort((a,b) => collator.compare(a.maker,b.maker) || collator.compare(a.name,b.name));
  for(const item of data) {
    if(!catalog.has(item.maker)) catalog.set(item.maker,[]);
    item.search = normalize(item.maker+' '+item.name);
    catalog.get(item.maker).push(item);
  }
  for(const [brand,items] of catalog) maker.add(new Option(brand+' ('+items.length+')',brand));
  const refresh = () => { display(); scrollTo(0,0); };
  query.oninput = maker.onchange = refresh;
  fresh.onclick = () => {
    onlyNew = !onlyNew;
    history.replaceState(null,'',onlyNew?'#new':location.pathname);
    refresh();
  };
  window.onhashchange = () => { onlyNew = location.hash === '#new'; refresh(); };
  display();
}
init().catch(()=>{ $('output').textContent='Could not load the catalog. Reload to retry.'; });
