/* Price List — معمل النيل
   أوفلاين-فيرست: الكتالوج مدمج + كاش محلي + تحديث صامت من ملف الأسعار. */

/* ---------- إعدادات الباك-إند ----------
   فاضي = وضع تجريبي (الحفظ محلي بس).
   بعد إنشاء Firebase: نضع رابط الداتابيز ومفتاح الويب. */
const BACKEND = {
  dbUrl: '',      // https://<project>-default-rtdb.firebaseio.com
  apiKey: '',     // Firebase Web API key (مفتاح عام بطبيعته)
  pricesUrl: ''   // بديل ثابت: رابط prices.json لو مفيش باك-إند
};
/* مفيش سيرفر مربوط لحد دلوقتي. الشاشات اللي محتاجة سيرفر (الشكاوى، حسابات المعامل،
   دليل المعامل، لوحة التحكم) مقفولة وبتقول «قريب» بدل ما تدّعي إنها شغالة. */
const CONNECTED = !!(BACKEND.dbUrl && BACKEND.apiKey);
const CACHE_KEY  = 'pricelist.catalog.v1';

let CATALOG = { lab:{name:'',phone:''}, currency:'ج.م', updated:'', tests:[] };
let view = [];
let activeCat = 'الكل';

const $ = (s) => document.querySelector(s);
const el = (t, c, txt) => { const n = document.createElement(t); if (c) n.className = c; if (txt != null) n.textContent = txt; return n; };


/* ---------- أيقونات (SVG مرسومة هنا — مفيش صور من مصدر خارجي) ---------- */
const ICONS = {
  chem:    '<path d="M9 2h6v2h-1v5.2l5.3 8.6A2.6 2.6 0 0117 21H7a2.6 2.6 0 01-2.2-3.9L10 8.2V4H9V2zm3 8.6L8.2 17h7.6L12 10.6z"/>',
  hormone: '<path d="M12 2a3 3 0 013 3c0 1-.5 1.9-1.2 2.5l3.7 3.7A3 3 0 1121 15a3 3 0 01-3-3c0-.4.1-.8.2-1.1L15 7.6V9h-2V6.7a3 3 0 01-1-2.2 3 3 0 013-3zM6 9a3 3 0 012.8 4H11v2H8.8A3 3 0 116 9zm0 2a1 1 0 100 2 1 1 0 000-2zm12 2a1 1 0 100 2 1 1 0 000-2zM6 2a3 3 0 012.8 4H11v2H8.8A3 3 0 116 2zm0 2a1 1 0 100 2 1 1 0 000-2z"/>',
  blood:   '<path d="M12 2s6 6.6 6 11a6 6 0 11-12 0c0-4.4 6-11 6-11zm0 5.2C10.2 9.7 8 12.6 8 13a4 4 0 108 0c0-.4-2.2-3.3-4-5.8z"/>',
  sero:    '<path d="M12 2l7 3v6c0 4.4-3 8.4-7 9.6C8 19.4 5 15.4 5 11V5l7-3zm0 3.4a3.6 3.6 0 100 7.2 3.6 3.6 0 000-7.2zm0 2a1.6 1.6 0 110 3.2 1.6 1.6 0 010-3.2z"/>',
  urine:   '<path d="M7 2h10v2h-1v2.2c2.4 1 4 3.3 4 6V20a2 2 0 01-2 2H6a2 2 0 01-2-2v-7.8c0-2.7 1.6-5 4-6V4H7V2zm3 2v3.1l-.8.3A4.4 4.4 0 006 11.2V14h12v-2.8a4.4 4.4 0 00-3.2-4.8l-.8-.3V4h-4zM6 16v4h12v-4H6z"/>',
  lipid:   '<path d="M12 2c3.9 0 7 3.1 7 7 0 2.2-1 4.2-2.6 5.5L12 22l-4.4-7.5A7 7 0 0112 2zm0 2a5 5 0 00-3 9v.1l3 5 3-5A5 5 0 0012 4z"/>',
  thyroid: '<path d="M12 3c1.6 0 3 1.3 3 3v3.2l3.4-1.9 1 1.8L16 11v2l3.4 1.9-1 1.8L15 14.8V18a3 3 0 01-6 0v-3.2l-3.4 1.9-1-1.8L8 13v-2L4.6 9.1l1-1.8L9 9.2V6a3 3 0 013-3zm0 2a1 1 0 00-1 1v6h2V6a1 1 0 00-1-1z"/>',
  immune:  '<path d="M12 2l8 4v6c0 4.8-3.4 9.2-8 10-4.6-.8-8-5.2-8-10V6l8-4zm0 2.2L6 7.1V12c0 3.7 2.5 7.2 6 7.9 3.5-.7 6-4.2 6-7.9V7.1l-6-2.9zM11 8h2v4.6l2.8 2.8-1.4 1.4L11 14.4V8z"/>',
  heart:   '<path d="M12 21s-8-5.2-8-10.2A4.8 4.8 0 0112 7a4.8 4.8 0 018 3.8C20 15.8 12 21 12 21zm0-11.6A2.8 2.8 0 006 10.8c0 2.6 3.6 6 6 7.6 2.4-1.6 6-5 6-7.6A2.8 2.8 0 0014 8.4z"/>',
  preg:    '<path d="M12 2a5 5 0 015 5c0 2.2-1.4 4-3.4 4.7A5 5 0 0117 16v6h-2v-6a3 3 0 00-6 0v6H7v-6a5 5 0 013.4-4.3A5 5 0 0112 2zm0 2a3 3 0 100 6 3 3 0 000-6z"/>',
  tumor:   '<path d="M11 2h2v4h-2V2zM7.5 4.6l1.4-1.4 2.8 2.8-1.4 1.4-2.8-2.8zM16.5 4.6l-2.8 2.8-1.4-1.4 2.8-2.8 1.4 1.4zM12 8a5 5 0 015 5v2h2v2h-2v2a5 5 0 01-10 0v-2H5v-2h2v-2a5 5 0 015-5zm0 2a3 3 0 00-3 3v2h6v-2a3 3 0 00-3-3z"/>',
  coag:    '<path d="M6 2h12v2h-1v3.2A6 6 0 0120 13v9H4v-9a6 6 0 013-5.8V4H6V2zm3 2v3.9l-.9.5A4 4 0 006 12v2h12v-2a4 4 0 00-2.1-3.6l-.9-.5V4H9zm-1 8h8v6H8v-6z"/>',
  semen:   '<path d="M12 2a4 4 0 014 4c0 2.2-1.8 4-4 4S8 8.2 8 6a4 4 0 014-4zm0 2a2 2 0 100 4 2 2 0 000-4zm-6 6h12a4 4 0 014 4v6H2v-6a4 4 0 014-4zm0 2a2 2 0 00-2 2v4h16v-4a2 2 0 00-2-2H6z"/>',
  grid:    '<path d="M4 4h7v7H4V4zm9 0h7v7h-7V4zM4 13h7v7H4v-7zm9 0h7v7h-7v-7z"/>',
  tag:     '<path d="M3 3h8l10 10-8 8L3 11V3zm3 3v4.2l7 7L17.2 13 10 5.8H6z"/>',
  book:    '<path d="M4 3h7a3 3 0 013 3v15a4 4 0 00-3-1.5H4V3zm16 0h-4v2h2v13.5A4 4 0 0015 20h5V3z"/>',
  building:'<path d="M4 2h10a2 2 0 012 2v5h4a2 2 0 012 2v11H2V4a2 2 0 012-2zm2 3v3h3V5H6zm5 0v3h3V5h-3zM6 11v3h3v-3H6zm5 0v3h3v-3h-3zm5 2v3h3v-3h-3zM6 17v3h3v-3H6zm5 0v3h3v-3h-3z"/>',
  lab:     '<path d="M9 2h6v2h-1v5.2l5.3 8.6A2.6 2.6 0 0117 21H7a2.6 2.6 0 01-2.2-3.9L10 8.2V4H9V2zm3 8.6L8.2 17h7.6L12 10.6z"/>',
  cam:     '<path d="M9 3h6l1.2 2H20a2 2 0 012 2v12a2 2 0 01-2 2H4a2 2 0 01-2-2V7a2 2 0 012-2h3.8L9 3zm3 5a5 5 0 100 10 5 5 0 000-10zm0 2a3 3 0 110 6 3 3 0 010-6z"/>',
  chat:    '<path d="M4 3h16a1 1 0 011 1v13a1 1 0 01-1 1H8l-4 3V4a1 1 0 011-1zm3 4v2h10V7H7zm0 4v2h7v-2H7z"/>',
  shield: '<path d="M12 2l8 3.2V11c0 5-3.4 9.4-8 11-4.6-1.6-8-6-8-11V5.2L12 2zm0 4.6a1.6 1.6 0 00-.9 2.9v2.2a1.6 1.6 0 102 0V9.5A1.6 1.6 0 0012 6.6z"/>',
  info: '<path d="M12 2a10 10 0 110 20 10 10 0 010-20zm1 8h-2v7h2v-7zm0-4h-2v2h2V6z"/>',
  user:    '<path d="M12 3a4.5 4.5 0 014.5 4.5c0 1.6-.8 3-2 3.8A6.5 6.5 0 0120 17v4H4v-4a6.5 6.5 0 015.5-5.7 4.5 4.5 0 01-2-3.8A4.5 4.5 0 0112 3zm0 2a2.5 2.5 0 100 5 2.5 2.5 0 000-5zm0 7.5c-2.5 0-4.5 2-4.5 4.5v2h9v-2c0-2.5-2-4.5-4.5-4.5z"/>'
};
function icon(name, cls){
  const d = ICONS[name] || ICONS.grid;
  const sp = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  sp.setAttribute('viewBox', '0 0 24 24');
  sp.setAttribute('aria-hidden', 'true');
  if (cls) sp.setAttribute('class', cls);
  sp.innerHTML = d;
  return sp;
}
const CAT_META = {
  'كيمياء':      { icon:'chem',    color:'#0e6ba8', bg:'#e8f2fa' },
  'هرمونات':     { icon:'hormone', color:'#0f8a86', bg:'#e4f5f3' },
  'غدة درقية':   { icon:'thyroid', color:'#0f8a86', bg:'#e4f5f3' },
  'دم':          { icon:'blood',   color:'#b04a52', bg:'#fbeced' },
  'تجلط':        { icon:'coag',    color:'#b04a52', bg:'#fbeced' },
  'سيرولوجي':    { icon:'sero',    color:'#3f7f9e', bg:'#e9f1f6' },
  'مناعة':       { icon:'immune',  color:'#3f7f9e', bg:'#e9f1f6' },
  'كبد وبائي':   { icon:'sero',    color:'#3f7f9e', bg:'#e9f1f6' },
  'بول وبراز':   { icon:'urine',   color:'#9a7433', bg:'#f7efdf' },
  'دهون':        { icon:'lipid',   color:'#8a6bb0', bg:'#f1ecf8' },
  'سكر':         { icon:'chem',    color:'#8a6bb0', bg:'#f1ecf8' },
  'قلب':         { icon:'heart',   color:'#b04a52', bg:'#fbeced' },
  'حمل':         { icon:'preg',    color:'#0f8a86', bg:'#e4f5f3' },
  'أورام':       { icon:'tumor',   color:'#8a6bb0', bg:'#f1ecf8' },
  'سائل منوي':   { icon:'semen',   color:'#3f7f9e', bg:'#e9f1f6' },
  'عام':         { icon:'grid',    color:'#5d7a92', bg:'#eef3f7' }
};
function catMeta(t){
  return CAT_META[(t && t.cat) || ''] || CAT_META['عام'];
}

/* ---------- تطبيع النص للبحث ---------- */
const AR_MAP = { 'أ':'ا','إ':'ا','آ':'ا','ٱ':'ا','ى':'ي','ئ':'ي','ؤ':'و','ة':'ه','ﻻ':'لا' };
function norm(s){
  if (!s) return '';
  s = String(s).toLowerCase();
  s = s.replace(/[\u064B-\u0652\u0670\u0640\u200c\u200d]/g, '');
  s = s.replace(/[أإآٱىئؤةﻻ]/g, (m) => AR_MAP[m] || m);
  s = s.replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  return s;
}
function fieldScore(f, q, base){
  if (!f) return 99;
  if (f === q) return base;
  if (f.startsWith(q)) return base + 3;
  if (f.includes(' ' + q)) return base + 5;
  if (f.includes(q)) return base + 7;
  return 99;
}
function score(t, q){
  const ar = norm(t.ar), en = norm(t.en), code = norm(t.code);
  const fields = [code, ar, en];
  const tokens = q.split(' ').filter(Boolean);
  if (!tokens.length) return 99;
  let total = 0;
  for (const tok of tokens){
    let best = 99;
    for (let i = 0; i < fields.length; i++) best = Math.min(best, fieldScore(fields[i], tok, i));
    if (best === 99) return 99;      // كل كلمة لازم تتحقق
    total += best;
  }
  return total;
}

/* ---------- تحميل البيانات ---------- */
/* ---------- آخر تحديث + تحديث فوري ---------- */
const SYNC_KEY = 'pl.lastSync.v1';
function lastSync(){ try { return Number(localStorage.getItem(SYNC_KEY)) || 0; } catch (e) { return 0; } }
function setLastSync(ts){ try { localStorage.setItem(SYNC_KEY, String(ts)); } catch (e) {} }
function fmtWhen(ts){
  if (!ts) return '';
  const d = new Date(ts);
  let day = '', time = '';
  try { day = d.toLocaleDateString('ar-EG', { day:'numeric', month:'long', year:'numeric' }); } catch (e) { day = d.toISOString().slice(0,10); }
  try { time = d.toLocaleTimeString('ar-EG', { hour:'numeric', minute:'2-digit' }); } catch (e) { time = d.toTimeString().slice(0,5); }
  return day + ' — ' + time;
}
function updWhen(){
  const ts = lastSync();
  if (ts) return fmtWhen(ts);
  return CATALOG.updated ? fmtDate(CATALOG.updated) : 'غير معروف';
}
function paintUpd(){ const e = $('#updWhen'); if (e) e.textContent = updWhen(); }
async function forceUpdate(){
  const btn = $('#updBtn');
  if (btn) btn.disabled = true;
  try {
    const res = await fetch('catalog.json?t=' + Date.now(), { cache: 'no-store' });
    if (!res.ok) throw new Error('http ' + res.status);
    const data = await res.json();
    if (!data || !Array.isArray(data.tests) || !data.tests.length) throw new Error('bad data');
    CATALOG = merge(data, readCache());
    writeCache({ updated: CATALOG.updated, tests: CATALOG.tests });
    setLastSync(Date.now());
    await refreshPrices();
    paintCats(); paint(); renderTiles(); paintUpd();
    toast('الأسعار اتحدّثت — ' + updWhen());
  } catch (e) {
    const when = lastSync() ? fmtWhen(lastSync()) : (CATALOG.updated ? fmtDate(CATALOG.updated) : '');
    toast('مفيش نت دلوقتي — إنت على آخر نسخة محفوظة' + (when ? ' (' + when + ')' : ''));
  } finally {
    if (btn) btn.disabled = false;
  }
}

async function loadBase(){
  const cached = readCache();
  try {
    const res = await fetch('catalog.json', { cache: 'no-cache' });
    const data = await res.json();
    CATALOG = merge(data, cached);
    if (data && data.tests && data.tests.length) setLastSync(Date.now());
  } catch (e) {
    if (cached) CATALOG = cached;
  }
  if (cached && !CATALOG.tests.length) CATALOG = cached;
  paint();
}
function readCache(){
  try { const raw = localStorage.getItem(CACHE_KEY); return raw ? JSON.parse(raw) : null; } catch (e) { return null; }
}
function writeCache(data){ try { localStorage.setItem(CACHE_KEY, JSON.stringify(data)); } catch (e) {} }
function merge(base, cached){
  const out = JSON.parse(JSON.stringify(base));
  if (!cached || !cached.tests) return out;
  const byCode = new Map(cached.tests.map(t => [t.code, t]));
  out.tests.forEach(t => { const c = byCode.get(t.code); if (c) Object.assign(t, c); });
  if (cached.updated && (!out.updated || cached.updated > out.updated)) out.updated = cached.updated;
  return out;
}

/* تحديث صامت من ملف الأسعار — لو النت مقطوع بنكمل بالكاش من غير أي رسالة */
function applyPrices(node){
  if (!node) return false;
  const tests = node.tests || node;               // { code: {price, unit, sample, range} }
  let touched = false;
  CATALOG.tests.forEach(t => {
    const r = tests[t.code];
    if (!r) return;
    if (typeof r.price === 'number') t.price = r.price;
    if (r.unit != null) t.unit = r.unit;
    if (r.sample != null) t.sample = r.sample;
    if (r.range != null) t.range = r.range;
    if (r.discount != null) t.discount = Number(r.discount) || 0;
    touched = true;
  });
  const upd = (node.meta && node.meta.updated) || node.updated;
  if (upd) CATALOG.updated = upd;
  return touched;
}

async function refreshPrices(){
  const url = BACKEND.dbUrl
    ? BACKEND.dbUrl.replace(/\/$/, '') + '/prices.json'
    : BACKEND.pricesUrl;
  if (!url) return;
  try {
    const res = await fetch(url + (url.includes('?') ? '&' : '?') + 't=' + Date.now(), { cache: 'no-store' });
    if (!res.ok) return;
    const remote = await res.json();
    if (applyPrices(remote)){
      writeCache({ updated: CATALOG.updated, tests: CATALOG.tests });
      paint();
    }
  } catch (e) { /* أوفلاين: مفيش رسالة */ }
}

/* ---------- الرسم ---------- */
function paint(){
  if (mode === 'labs'){ paintDir(); return; }
  const q = norm($('#q').value);
  const tests = CATALOG.tests;
  let list = tests;
  if (activeCat !== 'الكل') list = list.filter(t => t.cat === activeCat);
  if (q){
    list = list.map(t => ({ t, s: score(t, q) })).filter(x => x.s < 99)
      .sort((a, b) => a.s - b.s || a.t.ar.localeCompare(b.t.ar, 'ar'))
      .map(x => x.t);
  }
  view = list;
  const covered = list.filter(t => libEntry(t.code)).length;
  if (mode === 'library'){
    $('#count').textContent = `${list.length} تحليل · ${covered} متاح`;
    $('#updated').textContent = '';
  } else {
    $('#count').textContent = (q || activeCat !== 'الكل') ? `${list.length} تحليل` : `${tests.length} تحليل`;
    $('#updated').textContent = CATALOG.updated ? 'أسعار محدّثة' : '';
  }
  $('#upd2').textContent = fmtDate(CATALOG.updated);

  const box = $('#list');
  box.innerHTML = '';
  const frag = document.createDocumentFragment();
  list.forEach(t => frag.appendChild(mode === 'library' ? libCard(t) : card(t)));
  box.appendChild(frag);
  $('#empty').hidden = list.length > 0;
  $('#clearBtn').hidden = !$('#q').value;
}

const MONTHS=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
function fmtDate(iso){
  if (!iso) return '—';
  const m = String(iso).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return iso;
  return `${Number(m[3])} ${MONTHS[Number(m[2])-1]} ${m[1]}`;
}

function card(t){
  const b = el('button', 'test');
  b.type = 'button';
  const top = el('div', 't-top');
  const cm = catMeta(t);
  const ico = el('div', 't-ico');
  ico.style.background = cm.bg;
  ico.style.color = cm.color;
  ico.appendChild(icon(cm.icon));
  top.appendChild(ico);
  const names = el('div', 't-names');
  names.appendChild(el('span', 't-ar', t.ar || t.en));
  names.appendChild(el('span', 't-en', t.en || ''));
  top.appendChild(names);
  const price = el('div', 't-price' + (t.price ? '' : ' none'));
  if (t.price){ price.appendChild(el('b', '', String(t.price))); price.appendChild(el('i', '', CATALOG.currency)); }
  else price.appendChild(el('b', '', 'غير محدد'));
  const pcol = el('div', 't-pcol');
  pcol.appendChild(price);
  if (t.discount) pcol.appendChild(el('span', 't-disc', 'خصم ' + t.discount + '٪'));
  top.appendChild(pcol);
  b.appendChild(top);
  const meta = el('div', 't-meta');
  if (t.sample) meta.appendChild(el('span', 'tag teal', shortSample(t.sample)));
  if (t.unit) meta.appendChild(el('span', 'tag', t.unit));
  if (meta.children.length) b.appendChild(meta);
  b.addEventListener('click', () => openSheet(t));
  return b;
}
function shortSample(s){
  const m = {
    'Whole blood (EDTA)':'دم EDTA','1.0 ml EDTA blood':'دم EDTA','1.0 ml. Serum':'سيرم',
    'Serum':'سيرم','Plasma (citrate)':'بلازما','Urine':'بول','Stool':'براز','Semen':'سائل منوي',
    '1.0 ml. Serum 12 hours Fasting':'سيرم صائم'
  };
  return m[s] || s;
}

/* ---------- التفاصيل ---------- */
function openSheet(t){
  const body = $('#sheetBody');
  body.innerHTML = '';
  const cm = catMeta(t);
  const head = el('div', 'sheet-head');
  const sico = el('div', 't-ico big');
  sico.style.background = cm.bg;
  sico.style.color = cm.color;
  sico.appendChild(icon(cm.icon));
  head.appendChild(sico);
  const htxt = el('div', 'sheet-htxt');
  htxt.appendChild(el('h3', '', t.ar || t.en));
  head.appendChild(htxt);
  body.appendChild(head);
  if (t.en) body.appendChild(el('div', 'en', t.en));

  const pb = el('div', 'price-box');
  pb.appendChild(el('div', 'lbl', 'سعر التحليل'));
  const val = el('div', 'val' + (t.price ? '' : ' none'));
  if (t.price){ val.appendChild(document.createTextNode(String(t.price))); const s = el('small', '', CATALOG.currency); val.appendChild(s); }
  else val.textContent = 'السعر غير محدد — اسأل المعمل';
  pb.appendChild(val);
  body.appendChild(pb);

  const rows = el('div', 'rows');
  addRow(rows, 'نوع العينة', t.sample ? shortSample(t.sample) : '—');
  addRow(rows, 'الخصم المسموح', t.discount ? t.discount + '٪' : '—');
  addRow(rows, 'الوحدة', t.unit || '—', isLtr(t.unit));
  addRow(rows, 'المدى الطبيعي', t.range || '—', isLtr(t.range));
  addRow(rows, 'كود التحليل', t.code || '—', true);
  if (t.cat) addRow(rows, 'القسم', t.cat);
  body.appendChild(rows);

  const libBtn = el('button', 'lib-link');
  libBtn.innerHTML = '<svg viewBox="0 0 24 24"><path d="M4 4h7v2H6v12h12v-5h2v7H4V4zm9.5 0H21v7h-2V7.4l-7.3 7.3-1.4-1.4L17.6 6h-4.1V4z"/></svg>';
  libBtn.appendChild(document.createTextNode(libEntry(t.code) ? 'اقرأ عن التحليل في المكتبة' : 'المكتبة: المحتوى قريباً'));
  libBtn.addEventListener('click', () => { closeSheet(); openLibrary(t); });
  body.appendChild(libBtn);

  const phone = (CATALOG.lab && CATALOG.lab.phone) || '';
  const note = el('p', 'note', phone
    ? 'الأسعار بالجنيه المصري. للاستفسار أو الحجز: ' + phone
    : 'الأسعار بالجنيه المصري. آخر تحديث: ' + fmtDate(CATALOG.updated));
  body.appendChild(note);

  if (phone){
    const cta = el('a', 'cta');
    cta.href = 'tel:' + phone;
    cta.innerHTML = '<svg viewBox="0 0 24 24"><path d="M6.6 10.8c1.2 2.4 3.2 4.4 5.6 5.6l1.9-1.9c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.5.6.6 0 1 .4 1 1V19c0 .6-.4 1-1 1C10.6 20 4 13.4 4 5.4c0-.6.4-1 1-1h3.1c.6 0 1 .4 1 1 0 1.2.2 2.4.6 3.5.1.4 0 .8-.2 1l-1.9 1.9z"/></svg>';
    cta.appendChild(document.createTextNode('اتصل بالمعمل'));
    body.appendChild(cta);
  }

  $('#sheetBg').hidden = false;
  $('#sheet').hidden = false;
  document.body.style.overflow = 'hidden';
}
function isLtr(v){
  if (!v) return false;
  if (/[\u0600-\u06FF]/.test(v)) return false;
  return /[A-Za-z0-9]/.test(v);
}
function addRow(box, k, v, ltr){
  const r = el('div', 'row');
  r.appendChild(el('div', 'k', k));
  r.appendChild(el('div', 'v' + (ltr ? ' ltr' : ''), v));
  box.appendChild(r);
}
function closeSheet(){
  $('#sheetBg').hidden = true;
  $('#sheet').hidden = true;
  document.body.style.overflow = '';
}

/* ---------- الأقسام ---------- */
function paintCats(){
  const freq = new Map();
  CATALOG.tests.forEach(t => { if (t.cat) freq.set(t.cat, (freq.get(t.cat) || 0) + 1); });
  const cats = ['الكل', ...[...freq.keys()].sort((a, b) => freq.get(b) - freq.get(a))];
  const box = $('#cats');
  box.innerHTML = '';
  cats.forEach(c => {
    const b = el('button', 'chip' + (c === activeCat ? ' on' : ''));
    b.type = 'button';
    const meta = c === 'الكل' ? { icon:'grid', color:'#5d7a92' } : (CAT_META[c] || { icon:'grid', color:'#5d7a92' });
    const ic = icon(meta.icon, 'chip-ic');
    ic.style.color = c === activeCat ? '#fff' : meta.color;
    b.appendChild(ic);
    b.appendChild(el('span', '', c));
    b.addEventListener('click', () => { activeCat = c; paintCats(); paint(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
    box.appendChild(b);
  });
}

/* ---------- صفحة التعديل ---------- */
const changes = new Map();
/* ============ إشعارات مدير النظام ============ */
const SEEN_KEY = 'pricelist.admin.seen';
function seenAt(){ return localStorage.getItem(SEEN_KEY) || ''; }
function pendingAccounts(){ return Object.values(readLabs()).filter(l => l.status === 'pending'); }
function pendingDir(){ return Object.values(readDir()).filter(l => l.status === 'pending'); }
function newComplaints(){
  const s0 = seenAt();
  return readComplaints().filter(c => !s0 || String(c.createdAt || '') > s0);
}
function notifCount(){
  /* في وضع الباك-إند الحقيقي الرقم ده هييجي من عدّاد على السيرفر */
  return newComplaints().length + pendingAccounts().length + pendingDir().length;
}
function markNotifSeen(){
  try { localStorage.setItem(SEEN_KEY, new Date().toISOString()); } catch (e) {}
  const nb = $('#nBadge');
  if (nb){ nb.hidden = true; }
  renderTiles();
}
function paintNotif(){
  const box = $('#notifStats');
  if (!box) return;
  box.innerHTML = '';
  const rows = [
    { n: newComplaints().length, t: 'شكوى جديدة', c: '#b04a52', bg: '#fbeced' },
    { n: pendingAccounts().length, t: 'حساب مستني موافقة', c: '#9a7433', bg: '#f7efdf' },
    { n: pendingDir().length, t: 'معمل مستني موافقة', c: '#0f8a86', bg: '#e4f5f3' }
  ];
  rows.forEach(r => {
    const c = el('div', 'nstat');
    c.appendChild(el('span', 'n-n', String(r.n)));
    c.appendChild(el('span', 'n-t', r.t));
    c.style.background = r.bg; c.style.color = r.c;
    box.appendChild(c);
  });
  const nb = $('#nBadge');
  const total = notifCount();
  if (nb){ nb.hidden = !total; nb.textContent = String(total); }
}


/* ---------- بانل «قريبًا» للشاشات اللي محتاجة سيرفر ---------- */
function soonHtml(title, text, tag){
  return '<div class="soon-ic"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 110 20 10 10 0 010-20zm1 5h-2v6h2V7zm0 8h-2v2h2v-2z"/></svg></div>'
    + '<h3>' + title + '</h3><p>' + text + '</p>'
    + (tag ? '<span class="soon-tag">' + tag + '</span>' : '');
}
function soonPanel(title, text, tag){
  const d = el('div', 'soon');
  d.innerHTML = soonHtml(title, text, tag);
  return d;
}
function adminSoon(){
  const page = $('#admin');
  const old = $('#adminSoon'); if (old) old.remove();
  const lock = $('#adminLock'); if (lock) lock.hidden = true;
  const panel = $('#adminPanel'); if (panel) panel.hidden = true;
  const d = soonPanel('لوحة التحكم هتشتغل قريب', 'تعديل الأسعار والموافقات هيتفعّلوا أول ما الخدمة تتوصل.', 'قريبًا');
  d.id = 'adminSoon';
  page.appendChild(d);
}
function complaintSoon(){
  const page = $('#complaint');
  ['authBox','complaintForm','complaintDone'].forEach(id => { const x = $('#' + id); if (x) x.hidden = true; });
  const old = $('#complaintSoon'); if (old) old.remove();
  const d = soonPanel('الشكاوى هتشتغل قريب', 'الخدمة دي لسه مش متاحة. هتقدر تبعت شكوى على أي سعر مخالف من هنا أول ما تتفعّل.', 'قريبًا');
  d.id = 'complaintSoon';
  page.appendChild(d);
}
function dirSoon(){
  const box = $('#list');
  if (!box) return;
  box.innerHTML = '';
  const sr = document.querySelector('#searchWrap .search'); if (sr) sr.hidden = true;
  const ub = document.querySelector('.upd-bar'); if (ub) ub.hidden = true;
  const e = $('#empty'); if (e) e.hidden = true;
  const c = $('#count'); if (c) c.textContent = 'دليل المعامل';
  const u = $('#updated'); if (u) u.textContent = '';
  box.appendChild(soonPanel('دليل المعامل هيتفعّل قريب', 'هتقدر تشوف معامل أبو حمص المسجلة وتضيف معملك أول ما الخدمة تتفعّل.', 'قريبًا'));
}

function openAdmin(){
  $('#admin').hidden = false;
  document.body.style.overflow = 'hidden';
  if (!CONNECTED){ adminSoon(); return; }
  const authed = sessionStorage.getItem('pricelist.auth') === '1';
  if (BACKEND.dbUrl && BACKEND.apiKey && $('#email')) $('#email').hidden = false;
  $('#adminLock').hidden = authed;
  $('#adminPanel').hidden = !authed;
  if (authed){ paintNotif(); paintAdmin(); loadComplaints(); }
}
function closeAdmin(){
  $('#admin').hidden = true;
  document.body.style.overflow = '';
  if (location.hash === '#/admin') history.replaceState(null, '', location.pathname);
}
function paintAdmin(){
  const q = norm($('#aq').value);
  let list = CATALOG.tests;
  if (q) list = list.map(t => ({ t, s: score(t, q) })).filter(x => x.s < 99).sort((a, b) => a.s - b.s).map(x => x.t);
  const box = $('#adminList');
  box.innerHTML = '';
  list.slice(0, 60).forEach(t => box.appendChild(adminRow(t)));
}
function adminRow(t){
  const row = el('div', 'arow');
  row.appendChild(el('div', 'an', t.ar || t.en));
  row.appendChild(el('div', 'ae', (t.en || '') + ' · ' + t.code));
  const f = el('div', 'afields');
  const mk = (key, label, val, wide) => {
    const l = el('label', wide ? 'wide' : '', label);
    const i = el('input');
    i.value = val == null ? '' : val;
    i.inputMode = (key === 'price' || key === 'discount') ? 'numeric' : 'text';
    if (key !== 'price' && /^[\x00-\x7F\s\-\d.,<>\/]*$/.test(i.value)) { i.dir = 'ltr'; i.style.textAlign = 'left'; }
    i.addEventListener('input', () => {
      const num = (key === 'price' || key === 'discount');
      changes.set(t.code, { ...(changes.get(t.code) || {}), [key]: num ? Number(i.value.replace(/[^\d]/g, '')) || 0 : i.value });
      row.classList.add('changed');
      $('#saveBar').hidden = false;
      $('#saveCount').textContent = changes.size + ' تعديل';
    });
    l.appendChild(i);
    return l;
  };
  f.appendChild(mk('price', 'السعر', t.price || ''));
  f.appendChild(mk('discount', 'الخصم ٪', t.discount == null ? '' : t.discount));
  f.appendChild(mk('unit', 'الوحدة', t.unit));
  f.appendChild(mk('sample', 'نوع العينة', t.sample, true));
  f.appendChild(mk('range', 'المدى الطبيعي', t.range, true));
  row.appendChild(f);
  return row;
}
async function save(){
  if (!changes.size) return;
  const btn = $('#saveBtn');
  btn.disabled = true; btn.textContent = 'جارٍ الحفظ…';

  const patch = {};
  changes.forEach((v, code) => { patch[code] = v; });
  const updated = new Date().toISOString().slice(0, 10);
  let ok = false;

  if (BACKEND.dbUrl){
    const token = sessionStorage.getItem('pricelist.token');
    try {
      const res = await fetch(BACKEND.dbUrl.replace(/\/$/, '') + '/prices/tests.json?auth=' + encodeURIComponent(token || ''), {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch)
      });
      ok = res.ok;
    } catch (e) { ok = false; }
  } else {
    ok = true; // وضع تجريبي: الحفظ محلي
  }

  btn.disabled = false; btn.textContent = 'حفظ';
  if (!ok){
    toast('مفيش نت — التعديل ما اتحفظش، جرّب تاني');
    return;                       // القيم تفضل في الخانات زي ما هي
  }
  changes.forEach((v, code) => { const t = CATALOG.tests.find(x => x.code === code); if (t) Object.assign(t, v); });
  CATALOG.updated = updated;
  writeCache({ updated, tests: CATALOG.tests });
  changes.clear();
  $('#saveBar').hidden = true;
  paint(); paintAdmin();
  toast('تم الحفظ — الأسعار اتحدثت');
}

/* دخول فايربيز (بريد + باسورد) */
async function firebaseLogin(email, pass){
  const res = await fetch('https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=' + BACKEND.apiKey, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: pass, returnSecureToken: true })
  });
  if (!res.ok) return null;
  const data = await res.json();
  return data.idToken || null;
}

function toast(msg){
  const t = $('#toast');
  t.textContent = msg; t.hidden = false;
  clearTimeout(toast._t);
  toast._t = setTimeout(() => { t.hidden = true; }, 2600);
}



/* ---------- مكتبة التحاليل ---------- */
let LIB = { entries: {}, disclaimer: '', source_policy: '' };
let mode = 'prices';

async function loadLibrary(){
  try {
    const res = await fetch('library.json', { cache: 'no-cache' });
    LIB = await res.json();
  } catch (e) {
    try { const raw = localStorage.getItem('pricelist.library.v1'); if (raw) LIB = JSON.parse(raw); } catch (e2) {}
  }
  try { localStorage.setItem('pricelist.library.v1', JSON.stringify(LIB)); } catch (e) {}
}
function rangeWithUnit(t){
  if (!t.range) return '—';
  if (!t.unit) return t.range;
  if (t.range.toLowerCase().includes(t.unit.toLowerCase())) return t.range;
  return t.range + ' ' + t.unit;
}
function libEntry(code){ return (LIB.entries || {})[code] || null; }

function setMode(m){
  mode = m;
  document.querySelectorAll('.seg-b').forEach(b => b.classList.toggle('on', b.dataset.mode === m));
  $('#cats').style.display = (m === 'library' || m === 'labs') ? 'none' : '';
  $('#searchWrap').querySelector('.search').style.display = m === 'labs' ? 'none' : '';
  paint();
}

function libCard(t){
  const b = el('button', 'test lib');
  const top = el('div', 't-top');
  const cm = catMeta(t);
  const ico = el('div', 't-ico');
  ico.style.background = cm.bg;
  ico.style.color = cm.color;
  ico.appendChild(icon(cm.icon));
  top.appendChild(ico);
  const names = el('div', 't-names');
  names.appendChild(el('span', 't-ar', t.ar || t.en));
  names.appendChild(el('span', 't-en', t.en || ''));
  top.appendChild(names);
  const has = !!libEntry(t.code);
  const badge = el('div', 'lib-badge' + (has ? ' ok' : ''));
  badge.textContent = has ? 'Available' : 'Coming soon';
  top.appendChild(badge);
  b.appendChild(top);
  b.addEventListener('click', () => openLibrary(t));
  return b;
}

function openLibrary(t){
  const e = libEntry(t.code);
  const body = $('#libBody');
  body.innerHTML = '';
  const head = el('div', 'lib-head');
  head.appendChild(el('h3', '', t.en || t.ar));
  head.appendChild(el('div', 'lib-sub', (t.ar || '') + ' · ' + t.code));
  body.appendChild(head);

  if (!e){
    const soon = el('div', 'lib-soon');
    soon.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 110 20 10 10 0 010-20zm1 5h-2v6h2V7zm0 8h-2v2h2v-2z"/></svg>';
    soon.appendChild(el('b', '', 'Coming soon'));
    soon.appendChild(el('span', '', 'Medical content for this test is still being collected from a trusted source. Nothing is written without a citation.'));
    body.appendChild(soon);
    const rr = el('div', 'lib-card');
    rr.appendChild(el('div', 'lib-k', 'Reference range (this lab)'));
    rr.appendChild(el('div', 'lib-v', rangeWithUnit(t)));
    body.appendChild(rr);
  } else {
    const blocks = [
      ['What it measures', e.summary],
      ['Why it matters', e.significance],
      ['Sample & general notes', e.info],
      ['Reference range (this lab)', rangeWithUnit(t)]
    ];
    blocks.forEach(([k, v]) => {
      const c = el('div', 'lib-card');
      c.appendChild(el('div', 'lib-k', k));
      c.appendChild(el('div', 'lib-v', v));
      body.appendChild(c);
    });
    const src = el('div', 'lib-src');
    src.appendChild(el('div', 'lib-k', 'Source'));
    const a = el('a');
    a.href = e.source.url; a.target = '_blank'; a.rel = 'noopener';
    a.textContent = e.source.name;
    src.appendChild(a);
    const u = el('div', 'lib-url', e.source.url);
    src.appendChild(u);
    body.appendChild(src);
  }
  const dis = el('p', 'lib-disclaimer', LIB.disclaimer || 'Educational information only — not a diagnosis.');
  body.appendChild(dis);

  $('#library').hidden = false;
  document.body.style.overflow = 'hidden';
  window.scrollTo(0, 0);
}
function closeLibrary(){
  $('#library').hidden = true;
  document.body.style.overflow = '';
}


/* ---------- حسابات المعامل ---------- */
const LABS_KEY = 'pricelist.labs.v1';
const SESSION_KEY = 'pricelist.session';

function readLabs(){ try { return JSON.parse(localStorage.getItem(LABS_KEY) || '{}'); } catch(e){ return {}; } }
function writeLabs(o){ try { localStorage.setItem(LABS_KEY, JSON.stringify(o)); } catch(e){} }
function session(){ try { return JSON.parse(sessionStorage.getItem(SESSION_KEY) || 'null'); } catch(e){ return null; } }
function setSession(v){ if (v) sessionStorage.setItem(SESSION_KEY, JSON.stringify(v)); else sessionStorage.removeItem(SESSION_KEY); }

async function authRequest(path, body){
  const res = await fetch('https://identitytoolkit.googleapis.com/v1/accounts:' + path + '?key=' + BACKEND.apiKey,
    { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, data };
}

async function doSignup(){
  const name = $('#sName').value.trim();
  const email = $('#sEmail').value.trim();
  const pass = $('#sPass').value;
  const msg = $('#signupMsg');
  msg.hidden = false;
  if (!name || !email || pass.length < 8){ msg.textContent = 'اكتب اسم المعمل وبريد صحيح وباسورد ٨ حروف على الأقل'; return; }
  if (BACKEND.apiKey){
    const { ok, data } = await authRequest('signUp', { email, password: pass, returnSecureToken: true });
    if (!ok){ msg.textContent = 'البريد مستخدم بالفعل أو غير صالح'; return; }
    const uid = data.localId;
    await fetch(BACKEND.dbUrl.replace(/\/$/, '') + '/labs/' + uid + '.json?auth=' + encodeURIComponent(data.idToken), {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, status: 'pending', createdAt: new Date().toISOString() })
    });
    setSession({ uid, name, email, token: data.idToken, status: 'pending' });
  } else {
    const labs = readLabs();
    if (Object.values(labs).some(l => l.email === email)){ msg.textContent = 'البريد مستخدم بالفعل'; return; }
    const uid = 'local-' + Math.random().toString(36).slice(2, 9);
    labs[uid] = { name, email, pass, status: 'pending', createdAt: new Date().toISOString() };
    writeLabs(labs);
    setSession({ uid, name, email, status: 'pending' });
  }
  showGate();
}

async function doLogin(){
  const email = $('#lEmail').value.trim();
  const pass = $('#lPass').value;
  const msg = $('#authMsg'); msg.hidden = false;
  if (BACKEND.apiKey){
    const { ok, data } = await authRequest('signInWithPassword', { email, password: pass, returnSecureToken: true });
    if (!ok){ msg.textContent = 'البريد أو الباسورد غلط'; return; }
    const uid = data.localId;
    const r = await fetch(BACKEND.dbUrl.replace(/\/$/, '') + '/labs/' + uid + '.json?auth=' + encodeURIComponent(data.idToken));
    const lab = r.ok ? await r.json() : null;
    setSession({ uid, name: lab && lab.name, email, token: data.idToken, status: (lab && lab.status) || 'pending' });
  } else {
    const labs = readLabs();
    const entry = Object.entries(labs).find(([id, l]) => l.email === email && l.pass === pass);
    if (!entry){ msg.textContent = 'البريد أو الباسورد غلط'; return; }
    setSession({ uid: entry[0], name: entry[1].name, email, status: entry[1].status });
  }
  showGate();
}

function showGate(){
  const s = session();
  const signedIn = !!s;
  $('#authBox').hidden = signedIn;
  $('#complaintForm').hidden = true;
  $('#complaintDone').hidden = true;
  $('#cGate').hidden = true;
  if (!signedIn) return;
  if (s.status === 'approved'){ $('#complaintForm').hidden = false; return; }
  $('#cGate').hidden = false;
  if (s.status === 'rejected'){
    $('#gateTitle').textContent = 'طلب التسجيل مرفوض';
    $('#gateText').textContent = 'كلم إدارة الرابطة لو في حاجة غلط في بيانات معملك.';
  } else {
    $('#gateTitle').textContent = 'طلبك منتظر موافقة الإدارة';
    $('#gateText').textContent = 'هنبلغك أول ما يتم الموافقة على حساب معملك.';
  }
}

async function loadLabs(){
  let list = [];
  if (BACKEND.dbUrl){
    const token = sessionStorage.getItem('pricelist.token');
    try {
      const res = await fetch(BACKEND.dbUrl.replace(/\/$/, '') + '/labs.json?auth=' + encodeURIComponent(token || ''));
      if (res.ok){ const o = await res.json() || {}; list = Object.entries(o).map(([id, v]) => ({ id, ...v })); }
    } catch (e) {}
  } else {
    list = Object.entries(readLabs()).map(([id, v]) => ({ id, ...v }));
  }
  list.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  const box = $('#labsList'); box.innerHTML = '';
  const pending = list.filter(l => l.status === 'pending').length;
  $('#lCount').hidden = !pending; $('#lCount').textContent = String(pending);
  $('#labAccCount').textContent = list.length ? String(list.length) : '';
  if (!list.length){
    box.appendChild(el('div', 'sub-empty', 'مفيش حسابات شكاوى مسجلة لحد الآن — الحساب بيتعمل من صفحة «شكوى على سعر» في الموقع.'));
    return;
  }
  list.forEach(l => box.appendChild(labCard(l)));
}
function labCard(l){
  const c = el('div', 'ccard');
  const body = el('div', 'cbody');
  body.appendChild(el('div', 'ctest', l.name || l.email));
  const st = { pending: 'منتظر', approved: 'موافق عليه', rejected: 'مرفوض' }[l.status] || l.status;
  const m = el('div', 'cmeta');
  m.textContent = (l.email || '') + ' · ' + st + ' · ' + fmtDate((l.createdAt || '').slice(0, 10));
  body.appendChild(m);
  c.appendChild(body);
  if (l.status === 'pending'){
    const wrap = el('div', 'labbtns');
    const ok = el('button', 'mini ok', 'موافقة');
    const no = el('button', 'mini no', 'رفض');
    ok.addEventListener('click', () => setLabStatus(l.id, 'approved'));
    no.addEventListener('click', () => setLabStatus(l.id, 'rejected'));
    wrap.appendChild(ok); wrap.appendChild(no);
    c.appendChild(wrap);
  }
  return c;
}
async function setLabStatus(id, status){
  if (BACKEND.dbUrl){
    const token = sessionStorage.getItem('pricelist.token');
    try {
      await fetch(BACKEND.dbUrl.replace(/\/$/, '') + '/labs/' + id + '/status.json?auth=' + encodeURIComponent(token || ''),
        { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(status) });
    } catch (e) { toast('مفيش نت — ما اتحفظش'); return; }
  } else {
    const labs = readLabs(); if (labs[id]) { labs[id].status = status; writeLabs(labs); }
  }
  loadLabs();
  paintAdminDir();
}

/* ---------- الشكوى ---------- */
const COMPLAINTS_KEY = 'pricelist.complaints.v1';
let photoData = null;

function openComplaint(){
  $('#complaint').hidden = false;
  document.body.style.overflow = 'hidden';
  if (!CONNECTED){ complaintSoon(); return; }
  showGate();
  const dl = $('#testsList');
  if (!dl.children.length){
    CATALOG.tests.slice(0, 400).forEach(t => { const o = document.createElement('option'); o.value = t.ar; dl.appendChild(o); });
  }
}
function closeComplaint(){
  $('#complaint').hidden = true;
  document.body.style.overflow = '';
  if (location.hash === '#/complaint') history.replaceState(null, '', location.pathname);
}
function pickPhoto(file){
  if (!file) return;
  const url = URL.createObjectURL(file);
  const prev = $('#photoPrev');
  prev.src = url; prev.hidden = false;
  $('#photoEmpty').hidden = true;
  compress(file).then(b64 => { photoData = b64; }).catch(() => { photoData = null; });
}
function compress(file, max = 1400, q = 0.8){
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const sc = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * sc); c.height = Math.round(img.height * sc);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      resolve(c.toDataURL('image/jpeg', q));
    };
    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });
}
async function sendComplaint(){
  const test = $('#cTest').value.trim();
  const lab = $('#cLab').value.trim();
  if (!test && !lab){ toast('اكتب اسم التحليل أو اسم المعمل'); return; }
  const rec = {
    createdAt: new Date().toISOString(),
    test, price: Number($('#cPrice').value.replace(/[^\d]/g, '')) || 0,
    lab, note: $('#cNote').value.trim(), from: $('#cFrom').value.trim(),
    image: photoData ? 'pending' : ''
  };
  const btn = $('#cSend');
  btn.disabled = true; btn.textContent = 'جارٍ الإرسال…';
  let ok = false;
  if (BACKEND.dbUrl){
    try {
      let token = sessionStorage.getItem('pricelist.anon');
      if (!token && BACKEND.apiKey){
        const r = await fetch('https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=' + BACKEND.apiKey,
          { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ returnSecureToken: true }) });
        if (r.ok) token = (await r.json()).idToken;
      }
      const res = await fetch(BACKEND.dbUrl.replace(/\/$/, '') + '/complaints.json?auth=' + encodeURIComponent(token || ''), {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(rec)
      });
      ok = res.ok;
    } catch (e) { ok = false; }
  } else {
    const list = readComplaints(); list.unshift(rec);
    try { localStorage.setItem(COMPLAINTS_KEY, JSON.stringify(list)); } catch (e) {}
    ok = true;
  }
  btn.disabled = false; btn.textContent = 'إرسال الشكوى';
  if (!ok){ toast('مفيش نت — الشكوى ما اتبعتتش، جرّب تاني'); return; }
  $('#complaintForm').hidden = true;
  $('#complaintDone').hidden = false;
  $('#photoPrev').hidden = true; $('#photoEmpty').hidden = false;
  ['cTest','cPrice','cLab','cNote','cFrom'].forEach(id => { $('#' + id).value = ''; });
  photoData = null;
}
function readComplaints(){
  try { return JSON.parse(localStorage.getItem(COMPLAINTS_KEY) || '[]'); } catch (e) { return []; }
}
async function loadComplaints(){
  let list = [];
  if (BACKEND.dbUrl){
    const token = sessionStorage.getItem('pricelist.token');
    try {
      const res = await fetch(BACKEND.dbUrl.replace(/\/$/, '') + '/complaints.json?auth=' + encodeURIComponent(token || ''));
      if (res.ok){
        const obj = await res.json() || {};
        list = Object.entries(obj).map(([id, v]) => ({ id, ...v })).sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
      }
    } catch (e) {}
  } else {
    list = readComplaints();
    if (!list.length && new URLSearchParams(location.search).get('demo')) list = DEMO_COMPLAINTS;
  }
  const box = $('#complaintsList');
  box.innerHTML = '';
  if (!list.length){
    box.appendChild(el('div', 'cempty', 'مفيش شكاوى لسه. أي شكوى من الزملاء هتظهر هنا.'));
    $('#cCount').hidden = true;
    return;
  }
  $('#cCount').hidden = false; $('#cCount').textContent = String(list.length);
  list.forEach(c => box.appendChild(complaintCard(c)));
}
function complaintCard(c){
  const card = el('div', 'ccard');
  if (c.image && c.image.startsWith && c.image.startsWith('data:')){
    const img = el('img', 'cthumb'); img.src = c.image; card.appendChild(img);
  } else {
    const ph = el('div', 'cthumb ph');
    ph.innerHTML = '<svg viewBox="0 0 24 24"><path d="M9 3l-1.5 2H4a2 2 0 00-2 2v11a2 2 0 002 2h16a2 2 0 002-2V7a2 2 0 00-2-2h-3.5L15 3H9zm3 5a5 5 0 110 10 5 5 0 010-10z"/></svg>';
    card.appendChild(ph);
  }
  const body = el('div', 'cbody');
  body.appendChild(el('div', 'ctest', c.test || 'شكوى سعر'));
  const m = el('div', 'cmeta');
  m.textContent = [c.lab, c.from, fmtDate((c.createdAt || '').slice(0, 10))].filter(Boolean).join(' · ');
  body.appendChild(m);
  card.appendChild(body);
  const p = el('div', 'cprice', c.price ? c.price + ' ج.م' : '');
  card.appendChild(p);
  return card;
}
const DEMO_COMPLAINTS = [
  { test: 'صورة دم كاملة', lab: 'معمل الشفاء', price: 80, from: 'م. سامي', createdAt: '2026-12-26T18:20:00' },
  { test: 'فيتامين د', lab: 'معمل الأمل', price: 300, from: 'د. هدى', createdAt: '2026-12-25T11:05:00' },
  { test: 'وظائف كبد', lab: 'معمل النور', price: 90, from: '', createdAt: '2026-12-24T09:40:00' }
];

/* ---------- ربط ---------- */
function init(){
  $('#q').addEventListener('input', paint);
  $('#clearBtn').addEventListener('click', () => { $('#q').value = ''; paint(); $('#q').focus(); });
  $('#sheetBg').addEventListener('click', closeSheet);
  $('#sheetClose').addEventListener('click', closeSheet);
  $('#adminBack').addEventListener('click', closeAdmin);
  $('#aq').addEventListener('input', paintAdmin);
  $('#saveBtn').addEventListener('click', save);
  $('#loginBtn').addEventListener('click', async () => {
    const p = $('#pass').value;
    if (BACKEND.dbUrl && BACKEND.apiKey){
      const email = $('#email') ? $('#email').value.trim() : '';
      const token = await firebaseLogin(email, p);
      if (token){
        sessionStorage.setItem('pricelist.auth', '1');
        sessionStorage.setItem('pricelist.token', token);
        $('#adminLock').hidden = true; $('#adminPanel').hidden = false;
        paintAdmin();
      } else {
        $('#lockMsg').hidden = false; $('#lockMsg').textContent = 'البريد أو الباسورد غلط';
      }
      return;
    }
    $('#lockMsg').hidden = false;
    $('#lockMsg').textContent = 'لوحة التحكم هتتفعّل بعد ربط السيرفر';
  });
  $('#pass').addEventListener('keydown', e => { if (e.key === 'Enter') $('#loginBtn').click(); });

  $('#complaintBack').addEventListener('click', closeComplaint);
  $('#tabLogin').addEventListener('click', () => { $('#tabLogin').classList.add('on'); $('#tabSignup').classList.remove('on'); $('#loginForm').hidden = false; $('#signupForm').hidden = true; });
  $('#tabSignup').addEventListener('click', () => { $('#tabSignup').classList.add('on'); $('#tabLogin').classList.remove('on'); $('#signupForm').hidden = false; $('#loginForm').hidden = true; });
  $('#loginGo').addEventListener('click', doLogin);
  $('#signupGo').addEventListener('click', doSignup);
  $('#gateOut').addEventListener('click', () => { setSession(null); showGate(); });
  $('#forgotBtn').addEventListener('click', async () => {
    const email = $('#lEmail').value.trim();
    const msg = $('#authMsg'); msg.hidden = false;
    if (!email){ msg.textContent = 'اكتب بريد المعمل الأول'; return; }
    if (!BACKEND.apiKey){ msg.textContent = 'استرجاع الباسورد بيشتغل بعد ربط الباك-إند'; return; }
    const r = await fetch('https://identitytoolkit.googleapis.com/v1/accounts:sendOobCode?key=' + BACKEND.apiKey,
      { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ requestType: 'PASSWORD_RESET', email }) });
    msg.textContent = r.ok ? 'بعتنالك لينك على بريد المعمل' : 'مقدرناش نبعت اللينك';
  });
  $('#photo').addEventListener('change', e => pickPhoto(e.target.files[0]));
  $('#cSend').addEventListener('click', sendComplaint);
  $('#cAnother').addEventListener('click', () => { $('#complaintDone').hidden = true; $('#complaintForm').hidden = false; });
  document.querySelectorAll('.tab').forEach(t => t.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(x => x.classList.toggle('on', x === t));
    const tab = t.dataset.tab;
    $('#tabNotif').hidden = tab !== 'notif';
    $('#tabApprovals').hidden = tab !== 'approvals';
    $('#tabPrices').hidden = tab !== 'prices';
    $('#saveBar').hidden = tab !== 'prices' || !changes.size;
    if (tab === 'notif'){ paintNotif(); loadComplaints().then(markNotifSeen); }
    if (tab === 'approvals'){ loadLabs(); paintAdminDir(); }
  }));
  document.querySelectorAll('.seg-b').forEach(b => b.addEventListener('click', () => setMode(b.dataset.mode)));
  $('#libBack').addEventListener('click', closeLibrary);
  window.addEventListener('hashchange', () => {
    if (location.hash === '#/admin') openAdmin();
    else if (location.hash === '#/complaint') openComplaint();
    else if (location.hash === '#/rx') openRx();
    else if (location.hash === '#/about') openAbout();
    else if (location.hash === '#/addlab') openAddLab();
  });
  if (location.hash === '#/admin') openAdmin();
  if (location.hash === '#/complaint') openComplaint();
  if (location.hash === '#/rx') openRx();
  if (location.hash === '#/about') openAbout();
  if (location.hash === '#/addlab') openAddLab();
  $('#aboutBack').addEventListener('click', closeAbout);
  $('#backHome').addEventListener('click', goHome);
  const brand = document.querySelector('.brand');
  if (brand){ brand.style.cursor = 'pointer'; brand.addEventListener('click', goHome); }
  $('#addLabBack').addEventListener('click', closeAddLab);
  readDir();
  $('#fabRx').addEventListener('click', openRx);
  const qb = $('#qrBtn'); if (qb) qb.addEventListener('click', openQr);
  const sb = $('#shareBtn'); if (sb) sb.addEventListener('click', shareLink);
  const qc = $('#qrClose'); if (qc) qc.addEventListener('click', closeQr);
  const qbk = $('#qrBack'); if (qbk) qbk.addEventListener('click', closeQr);
  const qcp = $('#qrCopy'); if (qcp) qcp.addEventListener('click', async () => { const ok = await copyLink(); toast(ok ? 'اتنسخ اللينك' : 'مش قادرين ننسخ اللينك'); });
  const qpr = $('#qrPrint'); if (qpr) qpr.addEventListener('click', () => window.print());
  const ub = $('#updBtn'); if (ub) ub.addEventListener('click', forceUpdate);
  if (window.AndroidApp) {
    const ac = $('#appCard');
    if (ac) ac.innerHTML = '<h4>تطبيق أندرويد</h4><p>إنت شغّال على التطبيق دلوقتي — الأسعار بتتحدّث لوحدها من الموقع.</p>';
  }
  $('#rxBack').addEventListener('click', closeRx);
  loadBase().then(() => loadLibrary()).then(() => { paintCats(); paint(); refreshPrices(); renderTiles(); checkLabNotice(); paintUpd(); applyHash(); });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
}
document.addEventListener('DOMContentLoaded', init);




/* ================= الشاشة الرئيسية (مربعات) ================= */
const G_LOGO = '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.4 5.4 2.5 13.2l7.8 6.1C12.2 13.4 17.6 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-2.8-.4-4.1H24v8.2h12.6c-.3 2.1-1.6 5.2-4.6 7.3l7.5 5.8c4.4-4.1 6.6-10 6.6-17.2z"/><path fill="#FBBC05" d="M10.3 28.7A14.6 14.6 0 019.5 24c0-1.6.3-3.2.8-4.7l-7.8-6.1A24 24 0 000 24c0 3.9.9 7.5 2.5 10.8l7.8-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.6-5.8l-7.5-5.8c-2 1.4-4.7 2.4-8.1 2.4-6.4 0-11.8-3.9-13.7-9.5l-7.8 6.1C6.4 42.6 14.6 48 24 48z"/></svg>';

function renderTiles(){
  const box = $('#tiles');
  if (!box) return;
  box.innerHTML = '';
  const g = gSession();
  const mine = g ? Object.values(readDir()).find(l => l.uid === g.email || l.email === g.email) : null;
  const nb = notifCount();
  const tiles = [
    { id:'prices',    title:'قائمة الأسعار', sub:`${CATALOG.tests.length} تحليل بأسعارهم`, icon:'tag',      c:'#0e6ba8', bg:'#e8f2fa' },
    { id:'labs',      title:'دليل المعامل',  sub: CONNECTED ? 'معامل أبو حمص المسجلة' : 'هيتفعّل قريب',                  icon:'building', c:'#0f8a86', bg:'#e4f5f3' },
    { id:'library',   title:'Tests Library', sub:'شرح التحاليل ومصادرها',                  icon:'book',     c:'#8a6bb0', bg:'#f1ecf8' },
    { id:'rx',        title:'قراءة روشتة',   sub:'اختار التحاليل واحسب الطلب',            icon:'cam',      c:'#b04a52', bg:'#fbeced' },
    { id:'complaint', title:'الشكاوى',       sub: CONNECTED ? 'بلّغ عن سعر مخالف' : 'هتشتغل قريب',                      icon:'chat',     c:'#9a7433', bg:'#f7efdf' },
    { id:'account',   title: mine ? (mine.name || 'معملي') : (g ? 'حسابي' : 'تسجيل الدخول'),
      sub: !CONNECTED ? 'هيتفعّل قريب'
           : mine ? (mine.status === 'approved' ? 'معملك ظاهر في الدليل' : 'طلبك تحت المراجعة')
           : (g ? g.email : 'بحساب جوجل'),
      icon:'user', c:'#0b2b45', bg:'#e9eef4', google: !g },
    { id:'admin',     title:'مدير النظام',   sub: !CONNECTED ? 'هيتفعّل قريب' : nb ? (nb === 1 ? 'عنصر جديد محتاج مراجعتك' : `${nb} عناصر جديدة محتاجة مراجعتك`) : 'الإشعارات والموافقات والأسعار',
      icon:'shield', c:'#123f5f', bg:'#e6eef5', badge: nb },
    { id:'about',     title:'حول البرنامج',  sub:'عن الرابطة وبيانات التواصل',             icon:'info',     c:'#5d7a92', bg:'#eef3f7' }
  ];
  tiles.forEach(t => {
    const b = el('button', 'tile');
    b.type = 'button';
    const ic = el('span', 'tile-ic');
    ic.style.background = t.bg;
    ic.style.color = t.c;
    if (t.google){ ic.innerHTML = G_LOGO; ic.classList.add('g'); }
    else ic.appendChild(icon(t.icon));
    if (t.badge) ic.appendChild(el('span', 'tile-badge', t.badge > 9 ? '9+' : String(t.badge)));
    b.appendChild(ic);
    b.appendChild(el('span', 'tile-t', t.title));
    b.appendChild(el('span', 'tile-s', t.sub));
    b.addEventListener('click', () => {
      if (t.id === 'prices') openList('prices');
      else if (t.id === 'labs') openList('labs');
      else if (t.id === 'library') openList('library');
      else if (t.id === 'rx') openRx();
      else if (t.id === 'complaint') openComplaint();
      else if (t.id === 'about') openAbout();
      else if (t.id === 'admin') openAdmin();
      else if (t.id === 'account'){
        if (!CONNECTED){ toast('تسجيل الدخول بحساب جوجل هيتفعّل قريب'); return; }
        openAddLab(mine ? mine.id : null);
      }
    });
    box.appendChild(b);
  });
}

function goHome(){
  $('#home').hidden = false;
  $('#searchWrap').hidden = true;
  $('#main').hidden = true;
  $('#fabRx').hidden = true;
  renderTiles();
  window.scrollTo({ top: 0 });
  if (location.hash && !/^#\/(admin|about)/.test(location.hash)) history.replaceState(null, '', location.pathname);
}

function openList(m){
  $('#home').hidden = true;
  $('#searchWrap').hidden = false;
  $('#main').hidden = false;
  $('#fabRx').hidden = false;
  setMode(m);
  const sr = document.querySelector('#searchWrap .search'); if (sr) sr.hidden = (m === 'labs');
  window.scrollTo({ top: 0 });
}

/* ================= دليل المعامل ================= */
const DIR_KEY = 'pricelist.dir.v1';
const GSESSION_KEY = 'pricelist.google';
const GOOGLE = { clientId: '' };   // فاضي = وضع تجريبي (دخول جوجل وهمي للعرض بس)
let DIR = null;
let labFormCtx = null;   // { mode:'add'|'edit', id }

const DEMO_DIR = [
  { id:'معمل-الشفاء', name:'معمل الشفاء', manager:'د. هشام عبد العال', address:'شارع الجمهورية، أمام مسجد النور — أبو حمص', phone:'01001234567', email:'shifa@lab.com', status:'approved' },
  { id:'معمل-الامل', name:'معمل الأمل', manager:'د. سامي فؤاد', address:'ميدان الساعة، الدور الثاني — أبو حمص', phone:'01112223344', email:'amal@lab.com', status:'approved' },
  { id:'معمل-النيل', name:'معمل النيل', manager:'د. منى سعيد', address:'طريق المحطة، بجوار الصيدلية الكبرى — أبو حمص', phone:'01223334455', email:'nile@lab.com', status:'approved' },
  { id:'معمل-الحياة', name:'معمل الحياة', manager:'د. كريم منصور', address:'شارع الترعة، أبو حمص', phone:'01555667788', email:'hayah@lab.com', status:'pending' }
];

function readDir(){
  if (DIR) return DIR;
  try { DIR = JSON.parse(localStorage.getItem(DIR_KEY) || '{}'); } catch (e) { DIR = {}; }
  if (!Object.keys(DIR).length && new URLSearchParams(location.search).get('demo')){
    DEMO_DIR.forEach(d => { DIR[d.id] = Object.assign({ createdAt: new Date().toISOString() }, d); });
    writeDir();
  }
  return DIR;
}
function writeDir(){ try { localStorage.setItem(DIR_KEY, JSON.stringify(DIR || {})); } catch (e) {} }
function dirKey(name){ return norm(name).replace(/\s+/g, '-') || ('lab-' + Date.now()); }
function gSession(){ try { return JSON.parse(localStorage.getItem(GSESSION_KEY) || 'null'); } catch (e) { return null; } }
function setGSession(v){ if (v) localStorage.setItem(GSESSION_KEY, JSON.stringify(v)); else localStorage.removeItem(GSESSION_KEY); }

function signInGoogle(){
  if (!GOOGLE.clientId){
    toast('تسجيل الدخول بحساب جوجل هيتفعّل قريب');
    return;
  }
  toast('الدخول بحساب جوجل هيتفعّل بعد ربط فايربيز');
}

function openAddLab(id){
  if (!CONNECTED){
    $('#addLab').hidden = false;
    document.body.style.overflow = 'hidden';
    $('#fabRx').hidden = true;
    const body = $('#addLabBody');
    if (body){ body.innerHTML = ''; body.appendChild(soonPanel('تسجيل المعامل هيتفعّل قريب', 'هتقدر تضيف معملك وتظهر في دليل المعامل أول ما الخدمة تتفعّل.', 'قريبًا')); }
    window.scrollTo({ top: 0 });
    return;
  }
  labFormCtx = id ? { mode: 'edit', id } : { mode: 'add' };
  $('#addLab').hidden = false;
  document.body.style.overflow = 'hidden';
  $('#fabRx').hidden = true;
  $('#addLabTitle').textContent = id ? 'تعديل بيانات المعمل' : 'أضف معملك';
  if (location.hash !== '#/addlab') history.replaceState(null, '', '#/addlab');
  renderLabForm();
  window.scrollTo({ top: 0 });
}
function closeAddLab(){
  $('#addLab').hidden = true;
  document.body.style.overflow = '';
  $('#fabRx').hidden = false;
  if (location.hash === '#/addlab') history.replaceState(null, '', location.pathname);
}

function renderLabForm(){
  const b = $('#addLabBody');
  b.innerHTML = '';
  const g = gSession();
  const editing = labFormCtx && labFormCtx.mode === 'edit';
  const entry = editing ? (readDir()[labFormCtx.id] || {}) : {};

  if (!g){
    const card = el('div', 'card');
    card.appendChild(el('p', 'intro', 'عشان تضيف معملك في الدليل، سجّل دخول بحساب جوجل. الدخول بيستخدم اسمك وبريدك بس، ومش بننشر بريدك في الدليل.'));
    const btn = el('button', 'gbtn');
    btn.innerHTML = '<svg viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.4 5.4 2.5 13.2l7.8 6.1C12.2 13.4 17.6 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-2.8-.4-4.1H24v8.2h12.6c-.3 2.1-1.6 5.2-4.6 7.3l7.5 5.8c4.4-4.1 6.6-10 6.6-17.2z"/><path fill="#FBBC05" d="M10.3 28.7A14.6 14.6 0 019.5 24c0-1.6.3-3.2.8-4.7l-7.8-6.1A24 24 0 000 24c0 3.9.9 7.5 2.5 10.8l7.8-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.6-5.8l-7.5-5.8c-2 1.4-4.7 2.4-8.1 2.4-6.4 0-11.8-3.9-13.7-9.5l-7.8 6.1C6.4 42.6 14.6 48 24 48z"/></svg>';
    btn.appendChild(document.createTextNode('الدخول بحساب جوجل'));
    btn.addEventListener('click', signInGoogle);
    card.appendChild(btn);
    b.appendChild(card);
    return;
  }

  const card = el('div', 'card');
  const hi = el('p', 'intro', 'داخل بحساب: ' + g.email + (editing ? '' : ' — اكتب بيانات المعمل زي ما تحب تظهر في الدليل.'));
  card.appendChild(hi);

  const mk = (label, id, val, ph) => {
    card.appendChild(el('label', '', label));
    const i = document.createElement('input');
    i.id = id; i.value = val || ''; i.placeholder = ph || '';
    if (id === 'fPhone'){ i.dir = 'ltr'; i.inputMode = 'tel'; }
    card.appendChild(i);
    return i;
  };
  mk('اسم المعمل', 'fName', entry.name, 'معمل …');
  mk('مدير المعمل', 'fManager', entry.manager, 'د. …');
  mk('عنوان المعمل', 'fAddress', entry.address, 'الشارع / علامة مميزة');
  mk('رقم التواصل', 'fPhone', entry.phone, '01xxxxxxxxx');

  const msg = el('div', 'lock-msg');
  msg.hidden = true;
  card.appendChild(msg);

  const save = el('button', 'primary', editing ? 'حفظ التعديلات' : 'إرسال طلب الانضمام');
  save.addEventListener('click', () => saveLab(msg));
  card.appendChild(save);
  b.appendChild(card);
}

function saveLab(msg){
  const name = $('#fName').value.trim();
  const manager = $('#fManager').value.trim();
  const address = $('#fAddress').value.trim();
  const phone = $('#fPhone').value.replace(/[^\d+]/g, '');
  msg.hidden = false;
  if (!name || !manager || !address || phone.length < 8){
    msg.textContent = 'اكمل البيانات: اسم المعمل، المدير، العنوان، ورقم تواصل صحيح';
    return;
  }
  const dir = readDir();
  const key = labFormCtx.mode === 'edit' ? labFormCtx.id : dirKey(name);
  const clash = Object.entries(dir).find(([id, l]) => id !== key &&
    (id === dirKey(name) || (phone && String(l.phone || '').replace(/[^\d+]/g, '') === phone)));
  if (clash){
    msg.textContent = 'المعمل ده مضاف بالفعل في الدليل — لو البيانات غلط كلّم الإدارة تعدّلها';
    return;
  }
  const g = gSession() || {};
  const prev = dir[key] || {};
  dir[key] = Object.assign({}, prev, {
    id: key, name, manager, address, phone,
    email: prev.email || g.email || '',
    uid: prev.uid || g.email || '',
    status: prev.status === 'approved' && labFormCtx.mode === 'edit' ? 'approved' : 'pending',
    createdAt: prev.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString()
  });
  writeDir();
  renderTiles();
  renderLabForm();
  const b = $('#addLabBody');
  b.innerHTML = '';
  const box = el('div', 'pendbox');
  box.innerHTML = '<div class="ic"><svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 100 20 10 10 0 000-20zm1 5v6h-2V7h2zm0 8v2h-2v-2h2z"/></svg></div>';
  box.appendChild(el('h3', '', 'تم إرسال طلبك'));
  box.appendChild(el('p', '', 'سيتم مراجعة بياناتك والموافقة على طلب الانضمام. هيظهر معملك في الدليل بعد الموافقة، وهتلاقي إشعار هنا أول ما تفتح الموقع.'));
  const back = el('button', 'primary');
  back.style.marginTop = '16px';
  back.textContent = 'تمام';
  back.addEventListener('click', () => { closeAddLab(); setMode('labs'); });
  box.appendChild(back);
  b.appendChild(box);
}

/* عرض الدليل */
function paintDir(){
  if (!CONNECTED){ dirSoon(); return; }
  const dir = readDir();
  const g = gSession();
  const mine = g ? Object.values(dir).filter(l => l.uid === g.email || l.email === g.email) : [];
  const approved = Object.values(dir).filter(l => l.status === 'approved')
    .sort((a, b) => String(a.name).localeCompare(String(b.name), 'ar'));

  const box = $('#list');
  box.innerHTML = '';
  $('#empty').hidden = true;
  $('#count').textContent = `${approved.length} معمل`;
  $('#updated').textContent = '';
  $('#upd2').textContent = fmtDate(CATALOG.updated);

  const bar = el('div', 'dirbar');
  bar.appendChild(el('span', 'muted', g ? ('داخل بحساب: ' + g.email) : 'الإضافة محتاجة دخول بحساب جوجل'));
  const add = el('button', 'primary', mine.length ? 'بيانات معملي' : 'أضف معملك');
  add.addEventListener('click', () => openAddLab(mine.length ? mine[0].id : null));
  bar.appendChild(add);
  box.appendChild(bar);

  if (mine.length && mine[0].status !== 'approved'){
    const st = el('div', 'dirstatus');
    st.textContent = mine[0].status === 'pending'
      ? 'طلب انضمام معملك لسه تحت المراجعة — هيظهر في الدليل بعد موافقة الإدارة.'
      : 'طلب انضمام معملك اترفض. تقدر تعدّل بياناتك وتبعته تاني.';
    box.appendChild(st);
  }

  if (!approved.length){
    const e = el('div', 'dirstatus');
    e.textContent = 'مفيش معامل في الدليل لحد الآن.';
    box.appendChild(e);
    return;
  }

  approved.forEach(l => {
    const c = el('div', 'labcard');
    c.appendChild(el('h3', '', l.name));
    c.appendChild(el('p', 'mgr', l.manager || ''));
    if (l.address){
      const a = el('p', 'addr');
      a.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 2a7 7 0 00-7 7c0 5.3 7 13 7 13s7-7.7 7-13a7 7 0 00-7-7zm0 9.5A2.5 2.5 0 1112 6.5a2.5 2.5 0 010 5z"/></svg>';
      a.appendChild(document.createTextNode(l.address));
      c.appendChild(a);
    }
    const acts = el('div', 'acts');
    if (l.phone){
      const call = el('a');
      call.href = 'tel:' + l.phone;
      call.innerHTML = '<svg viewBox="0 0 24 24"><path d="M6.6 10.8c1.2 2.4 3.2 4.4 5.6 5.6l1.9-1.9c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.5.6.6 0 1 .4 1 1V19c0 .6-.4 1-1 1C10.6 20 4 13.4 4 5.4c0-.6.4-1 1-1h3.1c.6 0 1 .4 1 1 0 1.2.2 2.4.6 3.5.1.4 0 .8-.2 1l-1.9 1.9z"/></svg>';
      call.appendChild(document.createTextNode(l.phone));
      acts.appendChild(call);
      const wa = el('a', 'wa');
      wa.href = 'https://wa.me/' + ('2' + l.phone.replace(/^0/, ''));
      wa.target = '_blank';
      wa.rel = 'noopener';
      wa.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 00-8.6 15.1L2 22l5-1.3A10 10 0 1012 2zm0 2a8 8 0 016.6 12.5l-.3.4.7 2.6-2.7-.7-.4.2A8 8 0 1112 4z"/></svg>';
      wa.appendChild(document.createTextNode('واتساب'));
      acts.appendChild(wa);
    }
    c.appendChild(acts);
    box.appendChild(c);
  });
}

/* إدارة الدليل من لوحة التحكم */
function paintAdminDir(){
  const box = $('#dirList');
  if (!box) return;
  box.innerHTML = '';
  const dir = readDir();
  const list = Object.values(dir).sort((a, b) => {
    const rank = { pending: 0, approved: 1, rejected: 2 };
    return (rank[a.status] - rank[b.status]) || String(a.name).localeCompare(String(b.name), 'ar');
  });
  $('#dirCount').textContent = list.length ? String(list.length) : '';
  if (!list.length){ box.appendChild(el('div', 'sub-empty', 'مفيش معامل في الدليل لحد الآن.')); return; }
  list.forEach(l => {
    const c = el('div', 'labcard');
    const h = el('h3');
    h.appendChild(document.createTextNode(l.name));
    h.appendChild(el('span', 'st ' + l.status, l.status === 'pending' ? 'منتظر' : l.status === 'approved' ? 'موافق عليه' : 'مرفوض'));
    c.appendChild(h);
    c.appendChild(el('p', 'mgr', l.manager || ''));
    c.appendChild(el('p', 'addr', (l.address || '') + (l.phone ? ' · ' + l.phone : '')));
    const acts = el('div', 'acts');
    if (l.status !== 'approved'){
      const ok = el('button', '', 'موافقة');
      ok.addEventListener('click', () => setDirStatus(l.id, 'approved'));
      acts.appendChild(ok);
    }
    if (l.status !== 'rejected'){
      const no = el('button', '', 'رفض');
      no.addEventListener('click', () => setDirStatus(l.id, 'rejected'));
      acts.appendChild(no);
    }
    const ed = el('button', '', 'تعديل');
    ed.addEventListener('click', () => openAddLab(l.id));
    acts.appendChild(ed);
    const del = el('button', '', 'حذف');
    del.addEventListener('click', () => {
      if (!confirm('تحذف «' + l.name + '» من الدليل؟')) return;
      delete readDir()[l.id]; writeDir(); paintAdminDir(); paint();
    });
    acts.appendChild(del);
    c.appendChild(acts);
    box.appendChild(c);
  });
}

function setDirStatus(id, status){
  const dir = readDir();
  if (!dir[id]) return;
  dir[id].status = status;
  dir[id].decidedAt = new Date().toISOString();
  writeDir();
  paintAdminDir();
  paint();
}

/* إشعار للمعمل لما يفتح الموقع */
function checkLabNotice(){
  const g = gSession();
  if (!g) return;
  const dir = readDir();
  const mine = Object.values(dir).find(l => l.uid === g.email || l.email === g.email);
  if (!mine || mine.status === 'pending') return;
  const seen = localStorage.getItem('pricelist.dirseen');
  if (seen === mine.status) return;
  localStorage.setItem('pricelist.dirseen', mine.status);
  toast(mine.status === 'approved'
    ? 'تمت الموافقة على معملك — بقى ظاهر في دليل المعامل'
    : 'طلب انضمام معملك اترفض — تقدر تعدّل البيانات وتبعته تاني');
}

/* ================= قارئ الروشتة (صورة → أسماء تحاليل) ================= */
const RX = { endpoint: '' };   // لينك Worker قراءة الروشتة — فاضي = وضع تجريبي
const RX_KEY = 'pricelist.rx.v1';
let rxItems = [], rxMiss = [], rxPhoto = '', rxBusy = false, rxManual = false;

function openRx(){
  $('#rx').hidden = false;
  document.body.style.overflow = 'hidden';
  $('#fabRx').hidden = true;
  if (location.hash !== '#/rx') history.replaceState(null, '', '#/rx');
  rxManual = true; rxItems = []; rxMiss = [];
  renderResults();
  window.scrollTo({ top: 0 });
}
/* ---------- مشاركة اللينك + QR ---------- */
/* لينك الموقع المنشور. فاضي = بياخده من المتصفح وقت الفتح،
   فالكود بيتحدّث لوحده لو الدومين اتغيّر. حدّثه هنا لو حبيت تثبيت دومين. */
const SITE_URL = '';
function siteUrl(){
  if (SITE_URL) return SITE_URL;
  if (location.protocol === 'file:') return '';
  return location.origin + location.pathname.replace(/index\.html$/, '');
}
function qrSvg(url, size){
  if (typeof qrcode !== 'function' || !url) return null;
  const qr = qrcode(0, 'M');
  qr.addData(url);
  qr.make();
  const svg = qr.createSvgTag({ cellSize: size || 8, margin: 2, scalable: true });
  return svg;
}
function openQr(){
  const url = siteUrl();
  const box = $('#qrBox');
  const lbl = $('#qrUrl');
  box.innerHTML = '';
  if (!url){
    box.innerHTML = '<p class="qrmiss">الكود بيظهر بعد ما الموقع يترفع على لينك ثابت.</p>';
    lbl.textContent = '';
  } else {
    const svg = qrSvg(url, 9);
    if (svg) box.innerHTML = svg;
    else box.innerHTML = '<p class="qrmiss">مش قادرين نرسم الكود.</p>';
    lbl.textContent = url;
  }
  $('#qrModal').hidden = false;
  document.body.style.overflow = 'hidden';
}
function closeQr(){
  $('#qrModal').hidden = true;
  document.body.style.overflow = '';
}
async function copyLink(){
  const url = siteUrl();
  if (!url) return false;
  try { await navigator.clipboard.writeText(url); return true; }
  catch (e) {
    try {
      const t = document.createElement('textarea');
      t.value = url; t.style.position = 'fixed'; t.style.opacity = '0';
      document.body.appendChild(t); t.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(t);
      return ok;
    } catch (e2) { return false; }
  }
}
async function shareLink(){
  const url = siteUrl();
  if (!url){ toast('اللينك بيشتغل بعد ما الموقع يترفع على لينك ثابت'); return; }
  if (navigator.share){
    try {
      await navigator.share({ title: 'رابطة معامل أبو حمص — قائمة أسعار التحاليل', text: 'قائمة أسعار التحاليل — رابطة معامل أبو حمص', url });
      return;
    } catch (e) { if (e && e.name === 'AbortError') return; }
  }
  const ok = await copyLink();
  toast(ok ? 'اتنسخ اللينك — ابعته لأي حد' : 'مش قادرين ننسخ اللينك، اكتبه من صفحة حول البرنامج');
}

/* روابط مباشرة: #about تفتح «حول البرنامج»، و#qr تفتح كود الـ QR جوه المودال */
function applyHash(){
  const h = (location.hash || '').replace(/^#\/?/, '').toLowerCase();
  if (!h) return;
  if (h === 'about') openAbout();
  else if (h === 'qr'){ openAbout(); openQr(); }
  else if (h === 'prices' || h === 'library' || h === 'labs') openList(h);
}

function openAbout(){
  $('#about').hidden = false;
  document.body.style.overflow = 'hidden';
  $('#fabRx').hidden = true;
  if (location.hash !== '#/about') history.replaceState(null, '', '#/about');
  window.scrollTo({ top: 0 });
}
function closeAbout(){
  $('#about').hidden = true;
  document.body.style.overflow = '';
  $('#fabRx').hidden = false;
  if (location.hash === '#/about') history.replaceState(null, '', location.pathname);
}
function closeRx(){
  $('#rx').hidden = true;
  document.body.style.overflow = '';
  $('#fabRx').hidden = false;
  if (location.hash === '#/rx') history.replaceState(null, '', location.pathname);
}

function rxHead(){
  const b = $('#rxBody'); b.innerHTML = '';
  return b;
}

function renderPick(msg){
  const b = rxHead();
  const intro = el('div', 'rxintro');
  intro.appendChild(el('h3', '', 'صوّر الروشتة والموقع يطلّع أسماء التحاليل'));
  intro.appendChild(el('p', '', 'القراية بالذكاء الاصطناعي مش مضمونة بالكامل مع خط الدكاترة — هتراجع الأسماء بنفسك قبل ما تعتمد الطلب.'));
  b.appendChild(intro);

  const drop = el('button', 'drop');
  drop.type = 'button';
  drop.innerHTML = '<svg viewBox="0 0 24 24"><path d="M9 3h6l1.2 2H20a2 2 0 012 2v12a2 2 0 01-2 2H4a2 2 0 01-2-2V7a2 2 0 012-2h3.8L9 3zm3 5a5 5 0 100 10 5 5 0 000-10zm0 2a3 3 0 110 6 3 3 0 010-6z"/></svg>';
  drop.appendChild(el('b', '', 'صوّر الروشتة أو اختار صورة'));
  drop.appendChild(el('small', '', 'JPG أو PNG — من الكاميرا أو من الاستوديو'));
  drop.addEventListener('click', pickFile);
  b.appendChild(drop);

  const ul = el('ul', 'tips');
  ['اقرا في نور كويس والصورة تكون مسطحة على المكتب.',
   'اقصّ الصورة على أسماء التحاليل لو تقدر — أسرع وأدق.',
   'بلاش تصوّر بيانات المريض لو مش محتاجها: الصورة بتروح لخدمة القراية أونلاين بس ومبتتخزنش عندنا.',
   'القراية محتاجة نت لحظتها — باقي الموقع بيفضل شغال أوفلاين.'].forEach(x => ul.appendChild(el('li', '', x)));
  b.appendChild(ul);

  if (msg){
    const w = el('div', 'lock-msg');
    w.textContent = msg;
    b.appendChild(w);
  }
}

function pickFile(){
  const inp = document.createElement('input');
  inp.type = 'file';
  inp.accept = 'image/*';
  inp.setAttribute('capture', 'environment');
  inp.addEventListener('change', async () => {
    const f = inp.files && inp.files[0];
    if (!f) return;
    const url = await shrink(f);
    if (!url) { renderPick('مش قادرين نفتح الصورة دي. جرّب صورة تانية.'); return; }
    rxPhoto = url;
    cropState.box = { x: 0.06, y: 0.18, w: 0.88, h: 0.5 };
    renderCrop();
  });
  inp.click();
}

function shrink(file){
  return new Promise(res => {
    const img = new Image();
    const src = URL.createObjectURL(file);
    img.onload = () => {
      const max = 1500;
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(src);
      try { res(c.toDataURL('image/jpeg', 0.82)); } catch (e) { res(null); }
    };
    img.onerror = () => { URL.revokeObjectURL(src); res(null); };
    img.src = src;
  });
}

function renderCrop(){
  const b = rxHead();
  const note = el('div', 'dirstatus');
  note.textContent = 'حدد المستطيل اللي فيه أسماء التحاليل — اللي بيتبعت للخدمة هو الجزء ده بس.';
  b.appendChild(note);

  const wrap = el('div', 'cropwrap');
  const img = el('img');
  img.src = rxPhoto;
  img.alt = 'صورة الروشتة';
  wrap.appendChild(img);
  const box = el('div', 'cropbox');
  box.appendChild(el('div', 'lbl', 'أسماء التحاليل'));
  const handle = el('div', 'h');
  box.appendChild(handle);
  wrap.appendChild(box);
  b.appendChild(wrap);

  const s0 = cropState.box;
  const fit = () => {
    const W = img.clientWidth, H = img.clientHeight;
    if (!W || !H) return;
    wrap.style.width = W + 'px';
    wrap.style.height = H + 'px';
    place();
  };
  const place = () => {
    box.style.left = (s0.x * 100) + '%';
    box.style.top = (s0.y * 100) + '%';
    box.style.width = (s0.w * 100) + '%';
    box.style.height = (s0.h * 100) + '%';
  };
  if (img.complete && img.clientWidth) fit(); else img.onload = fit;
  requestAnimationFrame(fit);

  let drag = null;
  const begin = (e, type) => { drag = { type, x: e.clientX, y: e.clientY, s: Object.assign({}, s0), W: wrap.clientWidth, H: wrap.clientHeight }; e.preventDefault(); };
  box.addEventListener('pointerdown', e => { if (e.target === handle) return; begin(e, 'move'); });
  handle.addEventListener('pointerdown', e => begin(e, 'size'));
  wrap.addEventListener('pointermove', e => {
    if (!drag) return;
    const dx = (e.clientX - drag.x) / drag.W, dy = (e.clientY - drag.y) / drag.H;
    if (drag.type === 'move'){
      s0.x = Math.min(Math.max(0, drag.s.x + dx), 1 - s0.w);
      s0.y = Math.min(Math.max(0, drag.s.y + dy), 1 - s0.h);
    } else {
      s0.w = Math.min(Math.max(0.12, drag.s.w + dx), 1 - s0.x);
      s0.h = Math.min(Math.max(0.08, drag.s.h + dy), 1 - s0.y);
    }
    place();
  });
  const stop = () => { drag = null; };
  wrap.addEventListener('pointerup', stop);
  wrap.addEventListener('pointercancel', stop);
  wrap.addEventListener('pointerleave', stop);

  const row = el('div', 'rxbtns');
  const go = el('button', 'primary', 'اقرا التحاليل');
  go.addEventListener('click', async () => { rxPhoto = await cropImage(); startRead(); });
  const all = el('button', 'ghost', 'الصورة كلها');
  all.addEventListener('click', () => startRead());
  row.appendChild(go); row.appendChild(all);
  b.appendChild(row);

  const again = el('button', 'linkbtn', 'صورة تانية');
  again.addEventListener('click', pickFile);
  b.appendChild(again);
}

let cropState = { box: { x: 0.06, y: 0.18, w: 0.88, h: 0.5 } };

function cropImage(){
  return new Promise(res => {
    const img = new Image();
    img.onload = () => {
      const s = cropState.box, W = img.naturalWidth, H = img.naturalHeight;
      const cw = Math.max(80, Math.round(s.w * W)), ch = Math.max(60, Math.round(s.h * H));
      const c = document.createElement('canvas');
      c.width = cw; c.height = ch;
      c.getContext('2d').drawImage(img, Math.round(s.x * W), Math.round(s.y * H), cw, ch, 0, 0, cw, ch);
      try { res(c.toDataURL('image/jpeg', 0.85)); } catch (e) { res(rxPhoto); }
    };
    img.onerror = () => res(rxPhoto);
    img.src = rxPhoto;
  });
}

async function startRead(){
  if (rxBusy) return;
  rxBusy = true;
  const b = rxHead();
  const box = el('div', 'rxload');
  box.appendChild(el('div', 'spin'));
  box.appendChild(el('p', '', 'بندور على أسماء التحاليل في الصورة…'));
  b.appendChild(box);

  const res = await readPrescription(rxPhoto);
  rxBusy = false;

  if (!res.ok){ renderFail(res); return; }

  rxItems = []; rxMiss = [];
  res.names.forEach(n => {
    const m = rxMatch(n);
    if (m) rxItems.push({ name: n, t: m.t, exact: m.exact });
    else rxMiss.push(n);
  });
  if (!rxItems.length && !rxMiss.length){ renderFail({ empty: true }); return; }
  renderResults();
}

function readPrescription(dataUrl){
  if (!RX.endpoint){
    // مفيش خدمة قراءة مربوطة — منرجّعش نتيجة وهمية أبدًا
    return Promise.resolve({ ok: false, soon: true });
  }
  return fetch(RX.endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ image: dataUrl })
  }).then(async r => {
    if (r.status === 429) return { ok: false, busy: true };
    if (!r.ok) return { ok: false };
    const d = await r.json();
    const names = (d.tests || []).filter(x => typeof x === 'string' && x.trim());
    return names.length ? { ok: true, names } : { ok: false, empty: true };
  }).catch(() => ({ ok: false, offline: true }));
}

function rxMatch(name){
  const q = norm(name);
  if (!q) return null;
  const exact = CATALOG.tests.find(t => norm(t.ar) === q || norm(t.en) === q || norm(t.code) === q);
  if (exact) return { t: exact, exact: true };
  const scored = CATALOG.tests.map(t => ({ t, s: score(t, q) })).filter(x => x.s < 99).sort((a, b) => a.s - b.s);
  return scored.length ? { t: scored[0].t, exact: false } : null;
}

function renderFail(res){
  const b = rxHead();
  const box = el('div', 'rxdone');
  const ic = el('div', 'ic');
  ic.style.background = '#fff4e0';
  ic.innerHTML = '<svg viewBox="0 0 24 24" style="fill:#a2700c"><path d="M12 2a10 10 0 100 20 10 10 0 000-20zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/></svg>';
  box.appendChild(ic);
  if (res.soon){
    box.appendChild(el('h3', '', 'قراية الصورة هتشتغل قريب'));
    box.appendChild(el('p', '', 'دلوقتي اختار التحاليل بنفسك من البحث، والسعر الإجمالي بيتحسب على طول.'));
    const r0 = el('div', 'rxbtns');
    const m0 = el('button', 'primary', 'اختار التحاليل يدوي');
    m0.addEventListener('click', () => { rxManual = true; rxItems = []; rxMiss = []; renderResults(); });
    r0.appendChild(m0);
    box.appendChild(r0);
    b.appendChild(box);
    return;
  }
  box.appendChild(el('h3', '', res.offline ? 'محتاجين نت للقراية' : res.busy ? 'الخدمة مشغولة دلوقتي' : 'مقدرناش نقرا الصورة'));
  box.appendChild(el('p', '', res.offline
    ? 'القراية بتحتاج إنترنت لحظتها. جرّب تاني لما النت يرجع، أو اكتب التحاليل بالبحث العادي.'
    : res.busy
    ? 'في ضغط على خدمة القراية. استنى دقيقة وجرّب تاني، أو اكتب التحاليل بالبحث العادي.'
    : 'الصورة مش واضحة كفاية. جرّب صورة تانية في نور أحسن، أو اقصّها على أسماء التحاليل. وتقدر تكتبها يدوي من البحث.'));
  const row = el('div', 'rxbtns');
  const again = el('button', 'primary', 'صورة تانية');
  again.addEventListener('click', pickFile);
  const manual = el('button', 'ghost', 'اكتب يدوي');
  manual.addEventListener('click', () => { closeRx(); $('#q').focus(); });
  row.appendChild(again); row.appendChild(manual);
  box.appendChild(row);
  b.appendChild(box);
}

function rxTotal(){
  return rxItems.reduce((s, it) => s + (it.t.price || 0), 0);
}

function renderResults(){
  const b = rxHead();
  if (rxManual){
    const note = el('div', 'soon');
    note.innerHTML = soonHtml('قراية صورة الروشتة هتشتغل قريب', 'دلوقتي اختار التحاليل بنفسك من البحث تحت، والسعر الإجمالي بيتحسب على طول.', 'قريبًا');
    b.appendChild(note);
  }
  const sum = el('div', 'rxsum');
  sum.appendChild(el('span', '', rxManual ? `${rxItems.length} تحليل في الطلب` : `لقينا ${rxItems.length + rxMiss.length} اسم`));
  if (!rxManual){
    const again = el('button', 'linkbtn', 'صورة تانية');
    again.addEventListener('click', pickFile);
    sum.appendChild(again);
  }
  b.appendChild(sum);

  const list = el('div', 'rxlist');
  rxItems.forEach((it, i) => {
    const row = el('div', 'rx-row');
    const main = el('div', 'rx-main');
    const nm = el('div', 'rx-name');
    nm.appendChild(document.createTextNode(it.t.ar || it.t.en));
    nm.appendChild(el('span', 'rx-code', it.t.code || ''));
    nm.appendChild(el('span', 'rx-flag ' + (it.exact ? 'ok' : 'chk'), it.exact ? 'متأكد' : 'راجع الاسم'));
    main.appendChild(nm);
    const pr = it.t.price ? `${it.t.price} ${CATALOG.currency}` : 'السعر غير محدد';
    main.appendChild(el('div', 'rx-sub', pr + (it.exact ? '' : ` · اتقرت «${it.name}»`)));
    row.appendChild(main);
    const del = el('button', 'rx-del', '×');
    del.type = 'button';
    del.setAttribute('aria-label', 'امسح');
    del.addEventListener('click', () => { rxItems.splice(i, 1); renderResults(); });
    row.appendChild(del);
    list.appendChild(row);
  });
  b.appendChild(list);

  if (rxMiss.length){
    const m = el('div', 'rxmiss');
    m.appendChild(el('h4', '', 'أسماء مش موجودة في الكتالوج — ضيفها بالبحث لو موجودة باسم تاني'));
    const tags = el('div', 'tags');
    rxMiss.forEach(n => tags.appendChild(el('span', 'tag2', n)));
    m.appendChild(tags);
    b.appendChild(m);
  }

  const add = el('div', 'rxadd');
  add.appendChild(el('label', '', 'ضيف تحليل بالبحث'));
  const row = el('div', 'arow');
  const inp = document.createElement('input');
  inp.type = 'search';
  inp.placeholder = 'اسم التحليل…';
  const btn = el('button', 'ghost', 'أضف');
  row.appendChild(inp); row.appendChild(btn);
  add.appendChild(row);
  const sug = el('div', 'rxsug');
  add.appendChild(sug);

  const find = () => {
    const q = norm(inp.value);
    sug.innerHTML = '';
    if (!q) return;
    CATALOG.tests.map(t => ({ t, s: score(t, q) })).filter(x => x.s < 99).sort((a, b) => a.s - b.s).slice(0, 5)
      .forEach(x => {
        const sb = el('button');
        sb.type = 'button';
        sb.appendChild(document.createTextNode(x.t.ar || x.t.en));
        sb.appendChild(el('span', '', x.t.price ? `${x.t.price} ${CATALOG.currency}` : 'غير محدد'));
        sb.addEventListener('click', () => {
          if (!rxItems.some(i => i.t.code === x.t.code)) rxItems.push({ name: x.t.ar, t: x.t, exact: true });
          renderResults();
        });
        sug.appendChild(sb);
      });
  };
  inp.addEventListener('input', find);
  btn.addEventListener('click', find);
  b.appendChild(add);

  const bar = el('div', 'rxbar');
  const tot = el('div', 'tot');
  tot.appendChild(el('b', '', `${rxTotal()} ${CATALOG.currency}`));
  tot.appendChild(el('small', '', `${rxItems.length} تحليل`));
  bar.appendChild(tot);
  const conf = el('button', 'primary', 'تأكيد الطلب');
  conf.disabled = !rxItems.length;
  conf.addEventListener('click', renderDone);
  bar.appendChild(conf);
  b.appendChild(bar);
}

function renderDone(){
  const items = rxItems.slice();
  const total = rxTotal();
  const b = rxHead();
  const box = el('div', 'rxdone');
  const ic = el('div', 'ic');
  ic.innerHTML = '<svg viewBox="0 0 24 24"><path d="M9.6 16.2L4.8 11.4l-1.4 1.4 6.2 6.2L20.6 8 19.2 6.6z"/></svg>';
  box.appendChild(ic);
  box.appendChild(el('h3', '', 'تم تجهيز الطلب'));
  box.appendChild(el('p', '', `${items.length} تحليل · الإجمالي ${total} ${CATALOG.currency}`));

  const list = el('div', 'rxlist');
  items.forEach(it => {
    const r = el('div', 'rx-row');
    const m = el('div', 'rx-main');
    m.appendChild(el('div', 'rx-name', it.t.ar || it.t.en));
    m.appendChild(el('div', 'rx-sub', it.t.price ? `${it.t.price} ${CATALOG.currency}` : 'السعر غير محدد'));
    r.appendChild(m);
    list.appendChild(r);
  });
  box.appendChild(list);
  box.appendChild(el('p', 'note', 'الأسعار من آخر تحديث للقائمة — راجعها مع المعمل.'));

  const row = el('div', 'rxbtns');
  const cp = el('button', 'primary', 'انسخ الطلب');
  cp.addEventListener('click', () => {
    const txt = items.map(it => `- ${it.t.ar || it.t.en}${it.t.price ? ' — ' + it.t.price + ' ' + CATALOG.currency : ''}`).join('\n')
      + `\n\nالإجمالي: ${total} ${CATALOG.currency}`;
    if (navigator.clipboard) navigator.clipboard.writeText(txt).catch(() => {});
    cp.textContent = 'اتنسخ ✓';
  });
  const done = el('button', 'ghost', 'خلصت');
  done.addEventListener('click', () => { closeRx(); });
  row.appendChild(cp); row.appendChild(done);
  box.appendChild(row);
  b.appendChild(box);
}

init();
