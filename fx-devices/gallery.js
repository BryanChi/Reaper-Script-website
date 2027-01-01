// Replay the FXD draw list at device resolution. No plugin or Lua code runs on the client.
(() => {
  'use strict';
  const root = document.querySelector('#layouts');
  const $ = selector => root.querySelector(selector);
  const panel = $('#layout-panel'), results = $('#layout-results'), search = $('#layout-query');
  const maker = $('#layout-maker'), type = $('#layout-type'), status = $('#layout-status');
  const previous = $('#layout-prev'), next = $('#layout-next'), demo = $('#layout-demo');
  const zoom = $('#layout-zoom'), expand = $('#layout-expand');
  function enlarge() {
    const preview = panel.querySelector('img, canvas');
    if (!preview) return;
    const copy = preview.cloneNode();
    if (copy instanceof HTMLCanvasElement) copy.getContext('2d').drawImage(preview,0,0);
    copy.style.setProperty('--actual',(preview.naturalWidth || preview.width)+'px');
    $('#layout-zoom-title').textContent = selected.name;
    $('#layout-zoom-body').replaceChildren(copy);
    zoom.showModal();
  }
  panel.onclick = expand.onclick = enlarge;
  $('#layout-close').onclick = () => zoom.close();
  const path = '/fx-devices/gallery/';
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
  function render(data, name) {
    if (data.controls) {
      const list = document.createElement('ul');
      list.className = 'layout-map';
      for (const [label,,,kind] of data.controls) {
        const item = document.createElement('li');
        item.textContent = label;
        item.dataset.kind = kind;
        list.append(item);
      }
      return list;
    }
    const canvas = document.createElement('canvas');
    canvas.width = data.width * 2;
    canvas.height = 432;
    canvas.setAttribute('role','img');
    canvas.setAttribute('aria-label',name + ' panel drawn with sample settings');
    const ctx = canvas.getContext('2d');
    ctx.scale(2,2);
    ctx.translate(-120,-80);
    for (const op of data.ops) draw(ctx,op);
    return canvas;
  }
  const normalized = str => str.toLowerCase().replace(/[^a-z0-9]/g,'');
  const sort = $('#layout-sort');
  const names = new Intl.Collator(undefined, { numeric:true, sensitivity:'base' });
  const dates = new Intl.DateTimeFormat(undefined, { year:'numeric', month:'short', day:'numeric' });
  let catalog = [], matches = [], selected, loading;
  async function read(file,signal) {
    const response = await fetch(path+file+'.json',{signal, cache:file === 'index' ? 'no-cache' : 'default'});
    if (!response.ok) throw Error(response.status);
    return response.json();
  }
  async function select(index) {
    expand.hidden = true;
    loading?.abort();
    loading = new AbortController();
    const signal = loading.signal;
    selected = matches[index];
    const row = results.children[index];
    results.querySelector('[aria-current]')?.removeAttribute('aria-current');
    row?.setAttribute('aria-current','true');
    if (row) {
      const top = row.offsetTop, end = top + row.offsetHeight;
      if (top < results.scrollTop) results.scrollTop = top;
      else if (end > results.scrollTop + results.clientHeight) results.scrollTop = end - results.clientHeight;
    }
    previous.disabled = next.disabled = matches.length < 2;
    demo.hidden = !selected?.demo;
    $('#layout-name').textContent = selected?.name || 'No matching layouts';
    $('#layout-brand').textContent = selected && (selected.maker || selected.kind) || '';
    $('#layout-note').textContent = !selected ? '' : selected.map ? 'Simplified control map' :
      selected.image ? 'Panel preview' : 'Canvas preview';
    if (selected?.madeLabel) $('#layout-note').textContent += ' · Made ' + selected.madeLabel;
    status.textContent = selected ? (index+1)+' / '+matches.length : '0 results';
    if (!selected) { panel.textContent = 'Try another name or clear the filters.'; return; }
    panel.textContent = 'Loading…';
    try {
      let el;
      if (selected.image) {
        el = new Image();
        el.alt = selected.name+' in FX Devices';
        el.src = selected.image;
        await el.decode();
      } else {
        const data = await read(selected.id,signal);
        if (signal.aborted) return;
        el = render(data,selected.name);
      }
      if (!signal.aborted) { panel.replaceChildren(el); expand.hidden = !!selected.map; }
    } catch {
      if (!signal.aborted) panel.textContent = 'Preview unavailable. Select the layout to retry.';
    }
  }
  function move(delta) {
    if (matches.length) select((matches.indexOf(selected)+delta+matches.length)%matches.length);
  }
  function filter() {
    const query = search.value.trim().toLowerCase().split(/\s+/).map(normalized);
    matches = catalog.filter(e => (!maker.value || maker.value === e.maker)
      && (!type.value || (type.value === 'demo' ? e.demo : e.kind === type.value))
      && query.every(term => e.search.includes(term)));
    const byDate = sort.value === 'newest' || sort.value === 'oldest';
    if (byDate) {
      const direction = sort.value === 'newest' ? -1 : 1;
      matches.sort((a,b) => direction * (a.made - b.made) || names.compare(a.name,b.name));
    } else if (sort.value === 'name') {
      matches.sort((a,b) => names.compare(a.name,b.name));
    }
    results.replaceChildren(...matches.map((entry,i) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = entry.name;
      const tag = document.createElement('small');
      tag.textContent = entry.demo ? 'Try live' : entry.maker || entry.kind;
      if (byDate && entry.madeLabel) {
        tag.append(document.createElement('br'), entry.madeLabel);
      }
      if (entry.demo) tag.className = 'has-demo';
      button.append(tag);
      button.onclick = () => select(i);
      return button;
    }));
    results.scrollTop = 0;
    select(0);
  }
  async function start() {
    try {
      catalog = await read('index');
      const featured = ['Efx FRAGMENTS','Diva','Pro Q 4','Crystallizer','BLEASS Granulizer','Omnisphere','ShaperBox 3','Fuse Compressor','FXD Kaleido Chorus'];
      const rank = name => featured.includes(name) ? featured.indexOf(name) : featured.length;
      catalog.sort((a,b) => rank(a.name)-rank(b.name) || a.name.localeCompare(b.name));
      for (const e of catalog) {
        e.search = normalized(e.maker+' '+e.name);
        e.made = Date.parse(e.madeAt);
        if (Number.isFinite(e.made)) e.madeLabel = dates.format(e.made);
      }
      for (const name of [...new Set(catalog.map(e => e.maker).filter(Boolean))].sort())
        maker.add(new Option(name,name));
      $('#layout-total').textContent = catalog.length + ' layouts';
      search.oninput = maker.onchange = type.onchange = sort.onchange = filter;
      $('#layout-reset').onclick = () => { sort.value = maker.value = type.value = search.value = ''; filter(); search.focus(); };
      search.onkeydown = e => {
        if (['ArrowDown','ArrowUp'].includes(e.key)) { e.preventDefault(); move(e.key === 'ArrowDown' ? 1 : -1); }
      };
      previous.onclick = () => move(-1);
      next.onclick = () => move(1);
      demo.onclick = () => root.dispatchEvent(new CustomEvent('layoutdemo',{detail:selected.demo}));
      filter();
    } catch { panel.textContent = 'The gallery could not load. Please reload this page.'; }
  }
  start();
})();
