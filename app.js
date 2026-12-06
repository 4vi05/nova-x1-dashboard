const D = window.DATA;
const TOPIC_COL = {'Battery and performance':'#2F6DB5','Camera and creators':'#E08A2E','Gaming and display':'#3E9C6B','Price and offers':'#B8455C','Software and support':'#7A5FB0'};
const SHORT = {'Battery and performance':'Battery','Camera and creators':'Camera','Gaming and display':'Gaming','Price and offers':'Price','Software and support':'Software'};
const GROUP_COL = {'G1 Camera':'#E08A2E','G2 Software':'#7A5FB0','G3 Gaming':'#3E9C6B','G4 Battery':'#2F6DB5','G5 Price':'#B8455C'};
const GOOD='#5B9E7A', MID='#C9CDD3', BAD='#C2575B', GREY='#B8BEC6', BLUE='#2F6DB5';
Chart.defaults.font.family = getComputedStyle(document.body).fontFamily;
Chart.defaults.font.size = 12;
Chart.defaults.color = '#5d6675';

let pts = [];
const $ = id => document.getElementById(id);
const fmt = (v, d=0) => v === null || v === undefined || Number.isNaN(v) ? 'N/A' : Number(v).toLocaleString('en-IN', {maximumFractionDigits:d, minimumFractionDigits:d});
const rupee = v => v === null || v === undefined ? 'N/A' : '₹' + fmt(v);
const opts = (sel, items, all=true) => { sel.innerHTML = (all ? '<option value="">All</option>' : '') + items.map(i => `<option>${i}</option>`).join(''); };

/* ---------- tabs ---------- */
document.querySelectorAll('#tabs button').forEach(b => b.onclick = () => {
  document.querySelectorAll('#tabs button').forEach(x => x.classList.toggle('on', x === b));
  document.querySelectorAll('.tab').forEach(t => t.classList.toggle('on', t.id === b.dataset.tab));
  if (b.dataset.tab === 'network') drawNet();
});

/* ---------- tiles ---------- */
const C = D.campaign;
const totalSales = D.videos.reduce((s, v) => s + (v['Ad spend ₹'] && v['CPA ₹'] ? v['Ad spend ₹'] / v['CPA ₹'] : 0), 0);
$('tiles').innerHTML = [
  ['Total views', fmt(C['Views'])],
  ['Ad spend', '₹' + fmt(C['Ad spend ₹'] / 100000, 2) + ' lakh'],
  ['Sales from ads', fmt(totalSales)],
  ['Cost per sale', rupee(C['CPA ₹'])],
  ['Revenue per ₹1 spent', '₹' + fmt(C['ROAS (x)'], 0)],
  ['Engagement rate', fmt(C['Engagement rate %'], 2) + '%'],
].map(([k, v]) => `<div class="tile"><div class="k">${k}</div><div class="v">${v}</div></div>`).join('');

/* ---------- marketing: compare ---------- */
const METRICS = {
  'Engagement rate %': {label:'Engagement rate (%)', d:2, best:'high'},
  'Avg % viewed': {label:'Average % of video watched', d:1, best:'high'},
  'Subscriber conversion %': {label:'New subscribers per 100 views', d:2, best:'high'},
  'Thumbnail CTR %': {label:'Thumbnail click rate (%)', d:2, best:'high'},
  'CPA ₹': {label:'Cost per sale (₹, lower is better)', d:0, best:'low'},
  'ROAS (x)': {label:'Revenue per ₹1 of ad spend', d:1, best:'high'},
  'Purchase conversion %': {label:'Ad clicks that became sales (%)', d:2, best:'high'},
  'Watch hours': {label:'Watch hours (total)', d:0, best:'high', sum:true},
  'Feed reach share %': {label:'Share of views from the YouTube feed (%)', d:1, best:'high'},
};
$('cmpMetric').innerHTML = Object.keys(METRICS).map(k => `<option value="${k}">${METRICS[k].label}</option>`).join('');

function groupValue(rows, key, metric) {
  // topic/format tables hold most measures; the two new KPIs are rebuilt from the videos
  if (metric === 'Watch hours') return rows.map(r => D.videos.filter(v => v[key] === r[key]).reduce((s, v) => s + v['Watch hours'], 0));
  if (metric === 'Feed reach share %') return rows.map(r => {
    const vs = D.videos.filter(v => v[key] === r[key]);
    const views = vs.reduce((s, v) => s + v['Views'], 0);
    return vs.reduce((s, v) => s + v['Views'] * v['Feed reach share %'] / 100, 0) / views * 100;
  });
  return rows.map(r => r[metric]);
}
let cTopic, cFormat;
function barChart(canvas, labels, values, m, prev) {
  if (prev) prev.destroy();
  const best = m.best === 'high' ? Math.max(...values) : Math.min(...values);
  return new Chart(canvas, {type:'bar', data:{labels, datasets:[{data:values, backgroundColor:values.map(v => v === best ? BLUE : GREY), borderRadius:3}]},
    options:{indexAxis:'y', maintainAspectRatio:false, plugins:{legend:{display:false}, tooltip:{callbacks:{label:c => fmt(c.raw, m.d)}}},
      scales:{x:{beginAtZero:true, grid:{color:'#eef0f3'}}, y:{grid:{display:false}}}}});
}
function drawCompare() {
  const key = $('cmpMetric').value, m = METRICS[key];
  cTopic = barChart($('cTopic'), D.topics.map(r => SHORT[r.Theme]), groupValue(D.topics, 'Theme', key), m, cTopic);
  cFormat = barChart($('cFormat'), D.formats.map(r => r.Format), groupValue(D.formats, 'Format', key), m, cFormat);
  $('cmpNote').textContent = 'Blue marks the leader. ' + (key.includes('₹') || key.includes('ROAS') || key.includes('Purchase') ? 'Ad measures use the 20 paid videos only.' : 'Group values add up raw numbers first, then divide.');
}
$('cmpMetric').onchange = drawCompare;
drawCompare();

/* ---------- marketing: videos ---------- */
opts($('fTopic'), Object.keys(TOPIC_COL));
opts($('fFormat'), ['Short demo', 'Comparison', 'Review']);
const VCOLS = [['Video_ID','Video',null],['Theme','Topic',null],['Format','Format',null],['Paid','Ads',null],['Views','Views',0],['Engagement rate %','Engagement %',2],['Avg % viewed','% watched',1],['Watch hours','Watch hours',0],['Feed reach share %','Feed share %',1],['Ad spend ₹','Ad spend ₹',0],['CPA ₹','Cost per sale ₹',0],['ROAS (x)','Revenue per ₹1',1],['Negative %','Negative comments %',1]];
let sortKey = 'Views', sortDir = -1, cPaid, cViews;
function filtered() {
  return D.videos.filter(v => (!$('fTopic').value || v.Theme === $('fTopic').value) && (!$('fFormat').value || v.Format === $('fFormat').value) && (!$('fPaid').value || v.Paid === $('fPaid').value));
}
function drawVideos() {
  const rows = filtered().slice().sort((a, b) => {
    const x = a[sortKey], y = b[sortKey];
    if (x === null) return 1; if (y === null) return -1;
    return (x > y ? 1 : x < y ? -1 : 0) * sortDir;
  });
  $('tVideos').innerHTML = '<tr>' + VCOLS.map(([k, l, d]) => `<th class="${d !== null ? 'num' : ''}" data-k="${k}">${l}${k === sortKey ? (sortDir > 0 ? ' ▲' : ' ▼') : ''}</th>`).join('') + '</tr>' +
    rows.map(r => '<tr>' + VCOLS.map(([k, l, d]) => `<td class="${d !== null ? 'num' : ''}">${d === null ? (k === 'Theme' ? SHORT[r[k]] : r[k]) : fmt(r[k], d)}</td>`).join('') + '</tr>').join('');
  $('tVideos').querySelectorAll('th').forEach(th => th.onclick = () => { const k = th.dataset.k; sortDir = k === sortKey ? -sortDir : -1; sortKey = k; drawVideos(); });

  const paid = rows.filter(r => r.Paid === 'Paid');
  if (cPaid) cPaid.destroy();
  const avgCPA = C['CPA ₹'], avgROAS = C['ROAS (x)'];
  cPaid = new Chart($('cPaid'), {type:'bubble', data:{datasets:Object.keys(TOPIC_COL).map(t => ({label:SHORT[t], backgroundColor:TOPIC_COL[t] + 'CC',
      data:paid.filter(r => r.Theme === t).map(r => ({x:r['CPA ₹'], y:r['ROAS (x)'], r:Math.max(3, Math.sqrt(r['Ad spend ₹']) / 18), v:r}))}))},
    options:{maintainAspectRatio:false, plugins:{legend:{position:'bottom', labels:{boxWidth:10}}, tooltip:{callbacks:{label:c => `${c.raw.v.Video_ID} ${c.raw.v.Format}: ₹${fmt(c.raw.x)} per sale, ₹${fmt(c.raw.y)} back per ₹1, spend ₹${fmt(c.raw.v['Ad spend ₹'])}`}}},
      scales:{x:{title:{display:true, text:'Cost per sale (₹)'}, grid:{color:'#eef0f3'}}, y:{title:{display:true, text:'Revenue per ₹1'}, grid:{color:'#eef0f3'}}}},
    plugins:[refLines(avgCPA, avgROAS)]});

  if (cViews) cViews.destroy();
  cViews = new Chart($('cViews'), {type:'scatter', data:{datasets:[{data:paid.map(r => ({x:r.Views, y:r['CPA ₹'], v:r})), backgroundColor:BLUE + 'CC', pointRadius:5}]},
    options:{maintainAspectRatio:false, plugins:{legend:{display:false}, tooltip:{callbacks:{label:c => `${c.raw.v.Video_ID}: ${fmt(c.raw.x)} views, ₹${fmt(c.raw.y)} per sale`}}},
      scales:{x:{title:{display:true, text:'Total views'}, grid:{color:'#eef0f3'}}, y:{title:{display:true, text:'Cost per sale (₹)'}, grid:{color:'#eef0f3'}}}}});
}
function refLines(x, y) {
  return {id:'ref', afterDraw(ch) {
    const {ctx, chartArea:a, scales:s} = ch; ctx.save(); ctx.strokeStyle = '#999'; ctx.setLineDash([4, 4]); ctx.lineWidth = 1;
    const px = s.x.getPixelForValue(x), py = s.y.getPixelForValue(y);
    if (px > a.left && px < a.right) { ctx.beginPath(); ctx.moveTo(px, a.top); ctx.lineTo(px, a.bottom); ctx.stroke(); }
    if (py > a.top && py < a.bottom) { ctx.beginPath(); ctx.moveTo(a.left, py); ctx.lineTo(a.right, py); ctx.stroke(); }
    ctx.restore(); }};
}
['fTopic', 'fFormat', 'fPaid'].forEach(id => $(id).onchange = drawVideos);
drawVideos();

/* ---------- comments ---------- */
const check = D.check;
const agreeN = check.reduce((s, r) => s + (r[r['Hand label']] || 0), 0);
const totalN = check.reduce((s, r) => s + ['Positive', 'Neutral', 'Negative'].reduce((t, k) => t + (r[k] || 0), 0), 0);
$('agree').textContent = `${agreeN} of ${totalN} comments`;
$('vaderTiles').innerHTML = D.overall.map(r => `<div class="tile"><div class="k">${r.Sentiment}</div><div class="v">${fmt(r['Share %'], 1)}%</div></div>`).join('') +
  `<div class="tile"><div class="k">Agreement with hand labels</div><div class="v">${agreeN}%</div></div>`;
$('tCheck').innerHTML = '<tr><th>Hand label ↓ / VADER →</th><th class="num">Positive</th><th class="num">Neutral</th><th class="num">Negative</th></tr>' +
  check.map(r => `<tr><td><b>${r['Hand label']}</b></td>` + ['Positive', 'Neutral', 'Negative'].map(k => `<td class="num" style="${k === r['Hand label'] ? 'background:#e6efe9;font-weight:600' : ''}">${r[k]}</td>`).join('') + '</tr>').join('');
$('tLda').innerHTML = '<tr><th>LDA theme</th><th>Top phrases</th><th>Main video topic</th><th class="num">Share</th></tr>' +
  D.lda.map(r => `<tr><td>Theme ${r.LDA_Topic}</td><td style="white-space:normal">${r['Top phrases']}</td><td>${SHORT[r['Matching video topic']]}</td><td class="num">${fmt(r['Share from one video topic %'], 0)}%</td></tr>`).join('');
function bowChart(canvas, rows, colr) {
  const t = rows.slice().sort((a, b) => b.Frequency - a.Frequency);
  new Chart(canvas, {type:'bar', data:{labels:t.map(r => r.Word), datasets:[{data:t.map(r => r.Frequency), backgroundColor:colr, borderRadius:2}]},
    options:{indexAxis:'y', maintainAspectRatio:false, plugins:{legend:{display:false}}, scales:{x:{grid:{color:'#eef0f3'}}, y:{grid:{display:false}}}}});
}
bowChart($('cBowP'), D.bow.Positive, GOOD); bowChart($('cBowU'), D.bow.Neutral, '#9AA1AB'); bowChart($('cBowN'), D.bow.Negative, BAD);
function stacked(canvas, labels, rows, keys, colors) {
  return new Chart(canvas, {type:'bar', data:{labels, datasets:keys.map((k, i) => ({label:k.replace(' %', ''), data:rows.map(r => r[k]), backgroundColor:colors[i]}))},
    options:{indexAxis:'y', maintainAspectRatio:false, plugins:{legend:{position:'bottom', labels:{boxWidth:10}}, tooltip:{callbacks:{label:c => `${c.dataset.label}: ${fmt(c.raw, 1)}${keys[0].includes('%') ? '%' : ''}`}}},
      scales:{x:{stacked:true, max:keys[0].includes('%') ? 100 : undefined, grid:{color:'#eef0f3'}}, y:{stacked:true, grid:{display:false}}}}});
}
const SK = ['Positive %', 'Neutral %', 'Negative %'];
stacked($('cSentTopic'), D.sentTopic.map(r => SHORT[r.Theme]), D.sentTopic, SK, [GOOD, MID, BAD]);
stacked($('cSentFormat'), D.sentFormat.map(r => r.Format), D.sentFormat, SK, [GOOD, MID, BAD]);
stacked($('cBuy'), D.buyTopic.map(r => SHORT[r.Theme]), D.buyTopic, ['Ready', 'Undecided', 'At risk'], [GOOD, MID, BAD]);

opts($('fFeatTopic'), Object.keys(TOPIC_COL));
let cFeat;
function drawFeat() {
  const rows = D.features.filter(r => !$('fFeatTopic').value || r.Topic === $('fFeatTopic').value).sort((a, b) => b['Net score'] - a['Net score']);
  if (cFeat) cFeat.destroy();
  cFeat = new Chart($('cFeat'), {type:'bar', data:{labels:rows.map(r => r.Feature), datasets:[{data:rows.map(r => r['Net score']), backgroundColor:rows.map(r => TOPIC_COL[r.Topic] + 'D0'), borderRadius:2}]},
    options:{indexAxis:'y', maintainAspectRatio:false, plugins:{legend:{display:false}, tooltip:{callbacks:{label:c => { const r = rows[c.dataIndex]; return `${SHORT[r.Topic]}: net ${fmt(r['Net score'], 1)} (${fmt(r['Positive %'], 1)}% positive, ${fmt(r['Negative %'], 1)}% negative, ${r.Mentions} mentions)`; }}}},
      scales:{x:{grid:{color:'#eef0f3'}, title:{display:true, text:'% positive minus % negative'}}, y:{grid:{display:false}}}}});
}
$('fFeatTopic').onchange = drawFeat;
drawFeat();

/* ---------- network ---------- */
const groups = Object.keys(GROUP_COL);
opts($('fGroup'), groups);
$('netLegend').innerHTML = groups.map(g => `<span><i style="background:${GROUP_COL[g]}"></i>${g}</span>`).join('');
const idx = Object.fromEntries(D.nodes.map((n, i) => [n.id, i]));
function drawNet() {
  const cv = $('net'), box = cv.parentElement, dpr = window.devicePixelRatio || 1;
  const W = box.clientWidth, H = box.clientHeight; if (!W) return;
  cv.width = W * dpr; cv.height = H * dpr; const ctx = cv.getContext('2d'); ctx.scale(dpr, dpr); ctx.clearRect(0, 0, W, H);
  const xs = D.nodes.map(n => n.x), ys = D.nodes.map(n => n.y);
  const minx = Math.min(...xs), maxx = Math.max(...xs), miny = Math.min(...ys), maxy = Math.max(...ys), pad = 20;
  const sc = Math.min((W - 2 * pad) / (maxx - minx), (H - 2 * pad) / (maxy - miny));
  const ox = (W - (maxx - minx) * sc) / 2, oy = (H - (maxy - miny) * sc) / 2;
  pts = D.nodes.map(n => ({n, x:ox + (n.x - minx) * sc, y:oy + (n.y - miny) * sc, r:1.5 + Math.sqrt(n.d) * 1.1}));
  const hi = $('fGroup').value;
  ctx.lineWidth = 0.4;
  for (const [a, b] of D.edges) {
    const p = pts[idx[a]], q = pts[idx[b]];
    const on = !hi || (p.n.g === hi && q.n.g === hi);
    ctx.strokeStyle = on ? 'rgba(120,120,120,0.16)' : 'rgba(120,120,120,0.04)';
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
  }
  for (const p of pts) {
    ctx.globalAlpha = !hi || p.n.g === hi ? 0.92 : 0.12;
    ctx.fillStyle = GROUP_COL[p.n.g] || '#999';
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}
$('fGroup').onchange = drawNet;
window.addEventListener('resize', () => { if ($('network').classList.contains('on')) drawNet(); });
$('net').addEventListener('mousemove', e => {
  const r = e.target.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
  let best = null, bd = 64;
  for (const p of pts) { const d = (p.x - x) ** 2 + (p.y - y) ** 2; if (d < bd) { bd = d; best = p; } }
  const tip = $('tip');
  if (!best) { tip.style.display = 'none'; return; }
  const n = best.n;
  tip.innerHTML = `<b>${n.id}</b> · ${n.g}<br>${n.c} comments · ${n.d} replies sent and received<br>Type: ${n.t}`;
  tip.style.display = 'block'; tip.style.left = Math.min(x + 12, r.width - 220) + 'px'; tip.style.top = (y + 12) + 'px';
});
$('net').addEventListener('mouseleave', () => $('tip').style.display = 'none');

function table(el, rows, cols, opt={}) {
  $(el).innerHTML = '<tr>' + cols.map(c => `<th class="${c.n ? 'num' : ''}">${c.l}</th>`).join('') + '</tr>' +
    rows.map(r => `<tr class="${opt.rowClass ? opt.rowClass(r) : ''}">` + cols.map(c => `<td class="${c.n ? 'num' : ''}">${c.f ? c.f(r) : (c.n !== undefined && c.n !== false ? fmt(r[c.k], c.n) : r[c.k])}</td>`).join('') + '</tr>').join('');
}
table('tProfiles', D.profiles, [
  {l:'Group', k:'index'}, {l:'Members', k:'Members', n:0}, {l:'Comments', k:'Comments', n:0}, {l:'Replies inside group %', k:'Replies within group %', n:1},
  {l:'Main topic', f:r => `${SHORT[r['Main topic']]} (${fmt(r['Main topic share %'], 0)}%)`},
  {l:'Positive / Neutral / Negative', f:r => `${fmt(r['Positive %'], 0)}% / ${fmt(r['Neutral %'], 0)}% / ${fmt(r['Negative %'], 0)}%`},
  {l:'Buying interest %', k:'Buying interest %', n:1}, {l:'Top users', k:'Top users'}, {l:'Top connector', k:'Top connector'}]);
table('tTopUsers', D.topUsers, [{l:'User', k:'index'}, {l:'Group', k:'Group'}, {l:'Replies sent + received', k:'Weighted degree', n:0}, {l:'Replies received', k:'Replies received', n:0}, {l:'Betweenness', k:'Betweenness', n:4}, {l:'Type', k:'User type'}]);
table('tNet', D.netStats, [{l:'Measure', k:'index'}, {l:'Value', f:r => fmt(r.Value, r.Value < 1 ? 4 : 0), n:true}]);
table('tLouvain', D.louvain, [{l:'Setting', k:'Resolution'}, {l:'Q (avg)', k:'Q_mean', n:3}, {l:'Q range', f:r => `${fmt(r.Q_min, 3)} to ${fmt(r.Q_max, 3)}`}, {l:'Large groups', f:r => r.Big_groups_min === r.Big_groups_max ? r.Big_groups_min : `${r.Big_groups_min} to ${r.Big_groups_max}`}, {l:'Match (ARI)', k:'ARI_mean', n:2}]);

const hcols = groups.concat(['Small pairs', 'Isolate']).filter(g => g in D.videoGroup[0]);
$('tHeat').innerHTML = '<tr><th>Video</th><th>Topic</th>' + hcols.map(g => `<th>${g}</th>`).join('') + '</tr>' +
  D.videoGroup.map(r => `<tr><td>${r.Video_ID}</td><td>${SHORT[r.Theme]}</td>` + hcols.map(g => { const v = r[g] || 0; return `<td style="background:rgba(47,109,181,${(v / 100).toFixed(2)});color:${v > 55 ? '#fff' : '#333'}">${v >= 1 ? fmt(v) : ''}</td>`; }).join('') + '</tr>').join('');

/* ---------- plan ---------- */
const B = D.budget;
new Chart($('cBudget'), {type:'bar', data:{labels:B.map(r => r['Spend on']), datasets:[{data:B.map(r => r['Amount ₹']), backgroundColor:B.map(r => r.Area === 'Paid ads' ? BLUE : GREY), borderRadius:3}]},
  options:{indexAxis:'y', maintainAspectRatio:false, plugins:{legend:{display:false}, tooltip:{callbacks:{label:c => '₹' + fmt(c.raw)}}},
    scales:{x:{grid:{color:'#eef0f3'}, ticks:{callback:v => '₹' + v / 1000 + 'k'}}, y:{grid:{display:false}, ticks:{callback:function(v){ const s = this.getLabelForValue(v); return s.length > 34 ? s.slice(0, 32) + '…' : s; }}}}}});
table('tBudget', B.concat([{Area:'Total', 'Spend on':'', 'Amount ₹':B.reduce((s, r) => s + r['Amount ₹'], 0), 'Share %':100, Reason:''}]),
  [{l:'Area', k:'Area'}, {l:'Spend on', k:'Spend on'}, {l:'Amount', f:r => '₹' + fmt(r['Amount ₹']), n:true}, {l:'Share', f:r => fmt(r['Share %'], 0) + '%', n:true}],
  {rowClass:r => r.Area === 'Total' ? 'total' : ''});
table('tKpis', D.kpis, [{l:'KPI', k:'KPI'}, {l:'Now', k:'Now'}, {l:'Target', k:'Target'}]);
table('tTypes', D.typesByGroup.filter(r => r.Group !== 'Isolate'), [{l:'Group', k:'Group'}, {l:'Dissatisfied', k:'Dissatisfied', n:0}, {l:'Potential buyer', k:'Potential buyer', n:0}, {l:'Advocate', k:'Advocate', n:0}, {l:'General', k:'General', n:0}, {l:'Dissatisfied %', k:'Dissatisfied %', n:1}]);
const abKeys = Object.keys(D.ab[0]).filter(k => k !== 'index');
$('tAB').innerHTML = '<tr><th></th>' + abKeys.map(k => `<th>${k}</th>`).join('') + '</tr>' + D.ab.map(r => `<tr><td><b>${r.index}</b></td>` + abKeys.map(k => `<td style="white-space:normal">${r[k]}</td>`).join('') + '</tr>').join('');
