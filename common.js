const TYPES = { one: 'Одна відповідь', tf: 'Так / Ні', multi: 'Кілька відповідей', text: 'Вписати слово', match: 'Відповідність', order: 'Порядок' };
const SEP = ' ¦ ';
const E = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = s => String(s).trim().toLowerCase().replace(/[’ʼ`]/g, "'").replace(/\s+/g, ' ');
const mix = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(v => v[1]);
// питання викладача → {pub: що бачить учень, key: правильна відповідь}
function splitQ(x) {
  const type = x.type || 'one', pub = { type, q: x.q, time: x.time, img: x.img || '', options: x.options };
  if (type === 'one') return { pub, key: x.correct };
  if (type === 'multi') return { pub: { ...pub, options: x.options.map(o => o.replace(/^\+\s*/, '')) }, key: x.options.flatMap((o, i) => o.startsWith('+') ? [i] : []).join(',') };
  if (type === 'text') return { pub: { ...pub, options: [] }, key: x.options.map(norm).join('|') };
  if (type === 'match') {
    const left = x.options.map(o => o.split('=')[0].trim()), right = x.options.map(o => o.slice(o.indexOf('=') + 1).trim());
    return { pub: { ...pub, left, options: mix(right) }, key: right.join(SEP) };
  }
  return { pub: { ...pub, options: mix(x.options) }, key: x.options.join(SEP) };
}
const isRight = (type, a, key) => a !== -1 && a != null && (type === 'text' ? key.split('|').includes(norm(a)) : String(a) === String(key));
function fmt(q, a) {
  if (a === -1 || a == null) return '—';
  if (!q.type || q.type === 'one') return q.options[a] ?? '—';
  if (q.type === 'multi') return String(a).split(',').map(i => q.options[i]).join(', ');
  return String(a).split('|').join(', ');
}
function inputQ(q, box, send) {
  const t = q.type || 'one';
  const btns = () => `<div class="grid">${mix([...q.options.keys()]).map((j, n) => `<button class="ans c${n % 4}" data-j="${j}">${E(q.options[j])}</button>`).join('')}</div>`;
  if (t === 'one') { box.innerHTML = btns(); box.querySelectorAll('.ans').forEach(b => b.onclick = () => { b.classList.add('sel'); send(+b.dataset.j); }); }
  else if (t === 'multi') {
    box.innerHTML = btns() + '<p><button id="snd">Відповісти (можна кілька)</button></p>';
    box.querySelectorAll('.ans').forEach(b => b.onclick = () => b.classList.toggle('sel'));
    box.querySelector('#snd').onclick = () => { const v = [...box.querySelectorAll('.ans.sel')].map(b => +b.dataset.j).sort((a, b) => a - b); if (v.length) send(v.join(',')); };
  } else if (t === 'text') {
    box.innerHTML = '<input id="tx" maxlength="100" placeholder="Ваша відповідь"><button id="snd">Відповісти</button>';
    box.querySelector('#snd').onclick = () => { const v = box.querySelector('#tx').value.trim(); if (v) send(v); };
  } else if (t === 'match') {
    box.innerHTML = q.left.map(l => `<div><b>${E(l)}</b><select><option value="">—</option>${q.options.map(o => `<option>${E(o)}</option>`).join('')}</select></div>`).join('') + '<button id="snd">Відповісти</button>';
    box.querySelector('#snd').onclick = () => { const v = [...box.querySelectorAll('select')].map(s => s.value); if (v.every(Boolean)) send(v.join(SEP)); };
  } else {
    const picked = [];
    const draw = () => {
      box.innerHTML = `<p class="mut">Натискайте по порядку</p><p>${picked.map((i, n) => `${n + 1}. ${E(q.options[i])}`).join('<br>')}</p>` +
        q.options.map((o, i) => picked.includes(i) ? '' : `<button class="sec" data-i="${i}" style="margin:4px">${E(o)}</button>`).join('') + '<p><button id="rs" class="sm sec">Спочатку</button></p>';
      box.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { picked.push(+b.dataset.i); draw(); if (picked.length === q.options.length) send(picked.map(i => q.options[i]).join(SEP)); });
      box.querySelector('#rs').onclick = () => { picked.length = 0; draw(); };
    };
    draw();
  }
}
