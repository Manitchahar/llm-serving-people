'use strict';
const app = document.getElementById('app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const url = u => /^https?:\/\//.test(u || '') ? esc(u) : '';
const src = u => url(u) ? `<a href="${url(u)}" target="_blank" rel="noopener">${esc(new URL(u).hostname.replace(/^www\./, ''))}</a>` : '';
const link = (u, t) => url(u) ? `<a href="${url(u)}" target="_blank" rel="noopener">${esc(t)}</a>` : esc(t);
let people = [], shown = [], state = {q: '', area: '', sort: 'pick'}, listY = 0;

const KEY = '<div class="key"><span><i class="study"></i>Studying</span><span><i class="work"></i>Working</span><span><i class="dot"></i>Started on inference</span></div>';
function strip(p, a, b) {
  const x = y => Math.max(0, Math.min(100, (y - a) / (b - a) * 100));
  const bars = p.hist.filter(h => h.s && ['study', 'education', 'work', 'internship'].includes(h.k) && h.s[1] > a).map(h =>
    `<i class="${h.k === 'education' ? 'study' : h.k === 'internship' ? 'intern' : 'work'}" style="left:${x(h.s[0])}%;width:${x(h.s[1]) - x(h.s[0])}%" title="${esc(h.d + ': ' + h.t + ', ' + h.o)}"></i>`).join('');
  const dot = p.y ? `<i class="dot" style="left:${x(p.y + .5)}%" title="Started on inference in ${p.y}"></i>` : '';
  return `<div class="strip" aria-hidden="true" style="--step:${5 / (b - a) * 100}%">${bars}${dot}</div>`;
}
const ticks = (a, b, every = 5) => { let o = ''; for (let y = a; y < b; y += every) o += `<span style="left:${(y - a) / (b - a) * 100}%${y === a ? ';transform:none' : ''}">${y}</span>`; return `<div class="ticks" aria-hidden="true">${o}</div>`; };

function pick() {
  const words = state.q.toLowerCase().split(/\s+/).filter(Boolean);
  shown = people.filter(p => (!state.area || p.area === state.area) && words.every(w => p.find.includes(w)));
  if (state.sort === 'start') shown.sort((a, b) => (a.y || 9999) - (b.y || 9999));
  if (state.sort === 'name') shown.sort((a, b) => a.n.localeCompare(b.n));
}
function rows() {
  pick();
  document.getElementById('list').innerHTML = shown.map(p => `<li><a class="row cols" href="#${p.id}">
    <div><b>${esc(p.n)}</b><span>${esc(p.sys.slice(0, 2).join(', '))}</span></div>
    <div><span class="job">${esc(p.role.replace(/\s*\([^)]*\)/g, ''))}</span><span>${esc(p.org)}</span></div>${strip(p, 2005, 2027)}</a></li>`).join('') ||
    '<li class="none">Nobody matches that. Try a project such as vLLM, or a school.</li>';
}
function home() {
  const recent = people.filter(p => p.y >= 2023).length, areas = [...new Set(people.map(p => p.area))].sort();
  app.innerHTML = `<div class="intro"><h1>${recent} of these 100 people started on inference in 2023 or later</h1>
    <p>Each line is one career: what they studied, where they worked, and when they moved into LLM serving. Gaps mean the dates are not public. Pick a person to read the full story.</p></div>
  <div class="tools"><input id="q" type="search" placeholder="Search a name, company, project or school" aria-label="Search" value="${esc(state.q)}">
    <select id="area" aria-label="Area"><option value="">All areas</option>${areas.map(a => `<option${a === state.area ? ' selected' : ''}>${esc(a)}</option>`).join('')}</select>
    <select id="sort" aria-label="Sort by">${[['pick', 'Suggested order'], ['start', 'Earliest start'], ['name', 'Name']].map(([v, t]) => `<option value="${v}"${v === state.sort ? ' selected' : ''}>${t}</option>`).join('')}</select></div>
  <div class="axis cols">${KEY}${ticks(2005, 2027)}</div><ul class="list" id="list"></ul>`;
  for (const id of ['q', 'area', 'sort']) document.getElementById(id).addEventListener('input', e => { state[id] = e.target.value; rows(); });
  rows();
}
function person(p) {
  if (!shown.includes(p)) shown = people.slice();
  const i = shown.indexOf(p), prev = shown[i - 1], next = shown[i + 1];
  const from = Math.min(2020, ...p.hist.filter(h => h.s && ['education', 'work', 'internship'].includes(h.k)).map(h => Math.floor(h.s[0])), p.y || 2020), a = Math.floor(from / 5) * 5;
  const ul = (t, items) => items.length ? `<section><h2>${t}</h2><ul>${items.join('')}</ul></section>` : '';
  app.innerHTML = `<a class="back" href="#people">← All people</a>
  <h1>${esc(p.n)}</h1><p class="lead">${esc(p.role)}, ${esc(p.org)}</p>
  <div class="links">${p.links.map(([n, u]) => link(u, n)).join('')}</div>
  <div class="big">${KEY}${strip(p, a, 2027)}${ticks(a, 2027)}</div>
  <div class="body"><div>
    <section><h2>What they are known for</h2><p>${esc(p.known)}</p>${p.now && p.now !== p.known ? `<p style="margin-top:12px">${esc(p.now)}</p>` : ''}</section>
    <section><h2>How they learned</h2><p>${esc(p.learn)}</p></section>
    <section><h2>History</h2><ol class="hist">${p.hist.map(h => `<li><time>${esc(h.d)}</time><div><b>${esc(h.t)}</b>${h.o ? `<br>${esc(h.o)}` : ''}${h.x ? `<p>${esc(h.x)}</p>` : ''}${src(h.u)}</div></li>`).join('')}</ol></section>
  </div><div class="side">
    <section><h2>Started on inference</h2>${p.y ? `<div class="year">${p.y}</div>` : ''}<p>${esc(p.yl)}</p><span class="src">${src(p.yu)}</span></section>
    ${ul('Study', p.edu.map(x => `<li><b>${esc(x.t)}</b><br>${link(x.u, x.o)}<small>${esc([x.d, x.a].filter(v => v && !/^(not|dates not) (public|listed|stated)/i.test(v)).join(' · '))}</small></li>`))}
    ${ul('First public projects', p.first.map(x => `<li>${link(x.u, x.t)}<small>${esc([x.y, x.x].filter(Boolean).join(' · '))}</small></li>`))}
    ${p.built.length ? `<section><h2>Built</h2><p>${esc(p.built.join(', '))}</p></section>` : ''}
    ${p.uses.length ? `<section><h2>Works with</h2><p>${esc(p.uses.join(', '))}</p></section>` : ''}
    ${ul('Talks and writing', p.talks.map(x => `<li>${link(x.u, x.t)}<small>${esc([x.v, x.y].filter(Boolean).join(', '))}</small></li>`))}
    ${p.gaps.length ? `<section><h2>Not fully public</h2><p class="muted">Public sources are incomplete on ${esc(p.gaps.join(', '))}.</p></section>` : ''}
  </div></div>
  <div class="pager">${prev ? `<a href="#${prev.id}"><small>Previous</small>${esc(prev.n)}</a>` : ''}${next ? `<a href="#${next.id}"><small>Next</small>${esc(next.n)}</a>` : ''}</div>`;
}
const SCHOOLS = [['UC Berkeley', /berkeley/i], ['Shanghai Jiao Tong', /shanghai jiao/i], ['Peking University', /peking/i], ['Tsinghua', /tsinghua/i], ['Carnegie Mellon', /carnegie|\bcmu\b/i], ['Stanford', /stanford/i], ['University of Washington', /university of washington/i], ['Cambridge', /university of cambridge/i], ['Seoul National', /seoul national/i], ['Wisconsin-Madison', /wisconsin/i]];
function learn() {
  const count = f => { const m = new Map(); people.forEach(p => new Set(f(p)).forEach(k => m.set(k, (m.get(k) || 0) + 1))); return [...m].sort((a, b) => b[1] - a[1]); };
  const bars = (d, n = 10) => d.slice(0, n).map(([t, v]) => `<div class="bar"><span>${esc(t)}</span><span>${v}</span><i style="width:${v / d[0][1] * 100}%"></i></div>`).join('');
  const yrs = Object.fromEntries(count(p => p.y ? [p.y] : [])), max = Math.max(...Object.values(yrs)), ys = []; for (let y = Math.min(...Object.keys(yrs)); y <= 2026; y++) ys.push(y);
  const intern = people.filter(p => p.hist.some(h => h.k === 'internship')).length;
  app.innerHTML = `<div class="intro"><h1>${people.filter(p => p.path.startsWith('Research lab')).length} of 100 went from a research lab into open source</h1><p>The chart shows when each person did their first public inference work. The peak is 2023, the year vLLM launched.</p></div>
  <div class="chart">${ys.map(y => `<div class="${yrs[y] === max ? 'hot' : ''}"><span>${yrs[y] || ''}</span><i style="height:${(yrs[y] || 0) / max * 195}px"></i><span>${innerWidth < 600 ? "'" + String(y).slice(2) : y}</span></div>`).join('')}</div>
  <div class="two"><section><h2>The route they took</h2><p class="muted">How each person reached inference work.</p>${bars(count(p => [p.path]))}</section>
  <section><h2>What they work on</h2><p class="muted">Each person's main area.</p>${bars(count(p => [p.area]))}</section>
  <section><h2>Where they studied</h2><p class="muted">Schools listed in public profiles. ${intern} people also list an internship.</p>${bars(count(p => SCHOOLS.filter(s => p.edu.some(x => s[1].test(x.o))).map(s => s[0])))}</section>
  <section><h2>What they work with</h2><p class="muted">Languages and tools named in their public work.</p>${bars(count(p => p.uses))}</section></div>
  <section class="wide"><h2>Learn from them directly</h2><p class="muted">Talks, interviews and posts by the people on this list.</p><ul class="talks">${people.flatMap(p => p.talks.map(t => `<li>${link(t.u, t.t)}<small><a href="#${p.id}">${esc(p.n)}</a>${t.y ? ', ' + esc(t.y) : ''}</small></li>`)).join('')}</ul></section>`;
}
let last = null;
function route() {
  const id = decodeURIComponent(location.hash.slice(1)).replace(/^engineer\//, ''), p = people.find(x => x.id === id), view = p ? 'p' : id === 'learn' ? 'learn' : 'people';
  if (last === 'people') listY = window.__y || 0;
  if (p) person(p); else if (view === 'learn') learn(); else home();
  document.title = p ? p.n + ' · LLM serving' : 'People behind LLM serving';
  document.querySelectorAll('nav a').forEach(a => a.hash === '#' + (view === 'learn' ? 'learn' : 'people') ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  scrollTo(0, view === 'people' && last === 'p' ? listY : 0);
  if (last) app.focus({preventScroll: true});
  last = view;
}
addEventListener('scroll', () => { if (last === 'people' && document.getElementById('list')) window.__y = scrollY; }, {passive: true});
history.scrollRestoration = 'manual';
fetch('data/people.json?v=4').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(d => {
  people = d; people.forEach(p => p.find = [p.n, p.org, p.role, p.area, p.known, ...p.sys, ...p.built, ...p.uses, ...p.edu.map(x => x.o), ...p.hist.map(h => h.o)].join(' ').toLowerCase());
  addEventListener('hashchange', route); route();
}).catch(e => { app.innerHTML = `<p class="none">The profiles could not load (${esc(e.message)}). Open this page through the local server, not as a file.</p>`; });
