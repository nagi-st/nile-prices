/* Price List — معمل النيل
   أوفلاين-فيرست: الكتالوج مدمج + كاش محلي + تحديث صامت من ملف الأسعار. */

/* ---------- إعدادات الباك-إند ----------
   فاضي = وضع تجريبي (الحفظ محلي بس).
   بعد إنشاء Firebase: نضع رابط الداتابيز ومفتاح الويب. */
const BACKEND = {
  dbUrl: 'https://nile-prices-default-rtdb.europe-west1.firebasedatabase.app',
  apiKey: 'AIzaSyB1QJlnI8ifKLxGwTvuBn6XCF4T3UVn_bQ',
  pricesUrl: ''          // بديل ثابت: رابط prices.json لو مفيش باك-إند
};
/* الباك-إند مربوط: الأسعار والشكاوى والمعامل بتتزامن بين كل الأجهزة. */
const CONNECTED = !!(BACKEND.dbUrl && BACKEND.apiKey);
const CACHE_KEY  = 'pricelist.catalog.v1';

let CATALOG = { lab:{name:'',phone:''}, currency:'ج.م', updated:'', tests:[] };
let BASE = null;   // الكتالوج المدمج زي ما هو — مرجعنا لو قاعدة البيانات فاضية
let view = [];
let activeCat = 'الكل';

const $ = (s) => document.querySelector(s);
const el = (t, c, txt) => { const n = document.createElement(t); if (c) n.className = c; if (txt != null) n.textContent = txt; return n; };


/* ---------- أيقونات (SVG مرسومة هنا — مفيش صور من مصدر خارجي) ---------- */
const ICONS = {
  chem:    '<path d="M9.4 3.2h5.2"/><path d="M10.9 3.2v6.1L6.3 17a2.2 2.2 0 0 0 1.9 3.4h7.6a2.2 2.2 0 0 0 1.9-3.4L13.1 9.3V3.2"/><path d="M8.2 14.6h7.6"/>',
  hormone: '<circle cx="7.2" cy="8.2" r="2.3"/><circle cx="16.8" cy="8.2" r="2.3"/><circle cx="12" cy="16.6" r="2.3"/><path d="M9.3 9.4l1.9 5.1M14.7 9.4l-1.9 5.1M9.6 8.2h4.8"/>',
  blood:   '<path d="M12 3.4c3.1 3.5 5.4 6.4 5.4 9.1a5.4 5.4 0 1 1-10.8 0c0-2.7 2.3-5.6 5.4-9.1Z"/><circle cx="12" cy="13.7" r="1.9"/>',
  sero:    '<path d="M9.2 3.2h5.6"/><path d="M10.4 3.2v12.3a2.4 2.4 0 0 0 4.8 0V3.2"/><path d="M10.4 12.1h4.8"/>',
  urine:   '<path d="M7.8 4.2h8.4l-1.3 14.4a2.1 2.1 0 0 1-2.1 1.9h-1.6a2.1 2.1 0 0 1-2.1-1.9L7.8 4.2Z"/><path d="M8.3 12.4h7.4"/>',
  lipid:   '<path d="M12 3.2c3.1 3.6 5.4 6.5 5.4 9.2a5.4 5.4 0 1 1-10.8 0c0-2.7 2.3-5.6 5.4-9.2Z"/><path d="M8.8 13c1.1.8 2.1.8 3.2 0s2.1-.8 3.2 0"/>',
  thyroid: '<path d="M9.6 9.4C8 8.8 6.3 9.6 5.7 11.2c-.7 1.8.3 3.8 2 4.4 1.6.6 3.3-.2 3.9-1.8"/><path d="M14.4 9.4c1.6-.6 3.3.2 3.9 1.8.7 1.8-.3 3.8-2 4.4-1.6.6-3.3-.2-3.9-1.8"/><path d="M12 6.2v11.4"/>',
  immune:  '<path d="M12 11.4v9"/><path d="M12 11.4 6.6 4.6M12 11.4l5.4-6.8"/><circle cx="6.2" cy="4.2" r="1.5"/><circle cx="17.8" cy="4.2" r="1.5"/><circle cx="12" cy="20.6" r="1.5"/>',
  heart:   '<path d="M12 20.2s-7-4.5-7-8.9A4.1 4.1 0 0 1 12 8.6a4.1 4.1 0 0 1 7 2.7c0 4.4-7 8.9-7 8.9Z"/>',
  preg:    '<path d="M12 20s-6.2-3.9-6.2-8A3.7 3.7 0 0 1 12 9.5a3.7 3.7 0 0 1 6.2 2.5c0 4.1-6.2 8-6.2 8Z"/><circle cx="12" cy="5.8" r="2.2"/>',
  tumor:   '<circle cx="12" cy="12" r="6.2"/><circle cx="10.1" cy="10.4" r="1.6"/><circle cx="14" cy="13.7" r="1.9"/>',
  coag:    '<path d="M12 3.4c3.1 3.5 5.4 6.4 5.4 9.1a5.4 5.4 0 1 1-10.8 0c0-2.7 2.3-5.6 5.4-9.1Z"/><path d="M9.5 13.1h5M12 10.6v5"/>',
  semen:   '<circle cx="8.6" cy="9.2" r="2.5"/><path d="M10.7 11c2 1.5 3.6 3.3 4.4 5.3"/><path d="M15.1 16.3l2.6 2.2M15.1 16.3l-2.2 2.6"/>',
  grid:    '<rect x="4.4" y="4.4" width="6.2" height="6.2" rx="1.7"/><rect x="13.4" y="4.4" width="6.2" height="6.2" rx="1.7"/><rect x="4.4" y="13.4" width="6.2" height="6.2" rx="1.7"/><rect x="13.4" y="13.4" width="6.2" height="6.2" rx="1.7"/>',
  tag:     '<path d="M4.4 4.4h7.1l8.1 8.1-7.1 7.1-8.1-8.1z"/><circle cx="8.3" cy="8.3" r="1.3"/>',
  book:    '<path d="M12 6.4C10.4 5.1 8.4 4.4 5.4 4.4H4.2v13.2h1.2c3 0 5 .7 6.6 2 1.6-1.3 3.6-2 6.6-2h1.2V4.4h-1.2c-3 0-5 .7-6.6 2z"/><path d="M12 6.4v13.2"/>',
  building:'<rect x="4.6" y="3.6" width="9.2" height="17" rx="1.9"/><path d="M13.8 9.8h4.2a1.7 1.7 0 0 1 1.7 1.7v9.1"/><path d="M7.6 7.6h2.2M7.6 11.2h2.2M7.6 14.8h2.2"/><path d="M3.2 20.6h17.6"/>',
  lab:     '<path d="M9.4 3.2h5.2"/><path d="M10.9 3.2v6.1L6.3 17a2.2 2.2 0 0 0 1.9 3.4h7.6a2.2 2.2 0 0 0 1.9-3.4L13.1 9.3V3.2"/><path d="M8.2 14.6h7.6"/>',
  cam:     '<path d="M4.4 8.6A2.6 2.6 0 0 1 7 6h1.3l1.1-1.7h5.2L15.7 6H17a2.6 2.6 0 0 1 2.6 2.6v8A2.6 2.6 0 0 1 17 19.2H7a2.6 2.6 0 0 1-2.6-2.6z"/><circle cx="12" cy="12.4" r="3.2"/>',
  chat:    '<path d="M4.6 4.6h14.8v10.6H9.2l-4.6 3.7z"/><path d="M8 8.4h8M8 11.4h5"/>',
  shield:  '<path d="M12 3.2l7.4 2.9v5.3c0 4.6-3.1 8.6-7.4 9.5-4.3-.9-7.4-4.9-7.4-9.5V6.1z"/><path d="M9.2 12.2l2 2 3.6-3.8"/>',
  info:    '<circle cx="12" cy="12" r="8.2"/><path d="M12 11.2v5.4"/><circle cx="12" cy="7.9" r=".95"/>',
  user:    '<circle cx="12" cy="8.4" r="3.4"/><path d="M5.6 20.4a6.4 6.4 0 0 1 12.8 0"/>'
};
function icon(name, cls){
  const d = ICONS[name] || ICONS.grid;
  const sp = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  sp.setAttribute('viewBox', '0 0 24 24');
  sp.setAttribute('aria-hidden', 'true');
  sp.setAttribute('fill', 'none');
  sp.setAttribute('stroke', 'currentColor');
  sp.setAttribute('stroke-width', '1.7');
  sp.setAttribute('stroke-linecap', 'round');
  sp.setAttribute('stroke-linejoin', 'round');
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
  // نفس شكل التاريخ اللي في باقي الشاشة (fmtDate) + الساعة، عشان مايبقوش شكلين على نفس الصفحة
  const day = fmtDate(d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'));
  let time = '';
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
    if (data && Array.isArray(data.tests) && data.tests.length) BASE = JSON.parse(JSON.stringify(data));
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
let remotePriceDate = null;   // تاريخ آخر تغيير حقيقي في الأسعار (من السيرفر) — مش تاريخ الملف المدمج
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
  remotePriceDate = upd || null;   // الإشعار بيعتمد على ده بس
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
    /* قاعدة البيانات فاضية = مفيش أسعار متعدّلة من الإدارة، فأي تعديل محفوظ على
       الجهاز ده بقى قديم ومينفعش يفضل معروض. نرجع للكتالوج المدمج. */
    if (BASE && (!remote || (typeof remote === 'object' && !Object.keys(remote).length))){
      remotePriceDate = null;
      CATALOG = merge(BASE, null);
      writeCache({ updated: CATALOG.updated, tests: CATALOG.tests });
      paint(); paintUpd();
      return;
    }
    if (applyPrices(remote)){
      writeCache({ updated: CATALOG.updated, tests: CATALOG.tests });
      paint();
    }
  } catch (e) { /* أوفلاين: مفيش رسالة */ }
}

/* ---------- إشعار «الأسعار اتحدثت» + تصدير القائمة PDF ---------- */
let noticeFor = null;
function checkPriceNotice(){
  const box = $('#priceNotice');
  if (!box) return;
  const upd = remotePriceDate;            // مفيش تعديل محفوظ = مفيش إشعار خالص
  let seen = null;
  try { seen = localStorage.getItem('pricesSeen'); } catch (e) {}
  if (!upd){                               // مفيش تعديل محفوظ لسه: نسجّل «شوفت الحالة دي» ونسكت
    if (!seen){ try { localStorage.setItem('pricesSeen', 'none'); } catch (e) {} }
    box.hidden = true; return;
  }
  if (!seen){ try { localStorage.setItem('pricesSeen', upd); } catch (e) {} box.hidden = true; return; }  // أول فتح: مفيش إشعار
  if (seen === upd){ box.hidden = true; return; }
  if (noticeFor === upd) return;                       // ظاهر بالفعل — سيبيه لحد ما يتأكّد
  box.innerHTML = '';
  const t = document.createElement('div');
  t.className = 'pn-txt';
  t.textContent = 'الأسعار اتحدثت — آخر تغيير في الأسعار: ' + fmtDate(upd) + '. راجعها قبل ما تحسب أي طلب.';
  const ok = document.createElement('button');
  ok.type = 'button'; ok.className = 'pn-ok'; ok.textContent = 'تمام';
  ok.addEventListener('click', () => {
    try { localStorage.setItem('pricesSeen', upd); } catch (e) {}
    box.hidden = true;
  });
  box.appendChild(t); box.appendChild(ok);
  box.hidden = false;
  noticeFor = upd;
}

function escHtml(x){
  return String(x == null ? '' : x).replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]));
}

function buildPrintList(){
  const box = $('#printList');
  if (!box) return;
  const freq = new Map();
  CATALOG.tests.forEach(t => { if (t.cat) freq.set(t.cat, (freq.get(t.cat) || 0) + 1); });
  const cats = [...freq.keys()].sort((a, b) => freq.get(b) - freq.get(a));
  const h = [];
  h.push('<div class="pl-head">');
  h.push('<h1>قائمة أسعار التحاليل</h1>');
  h.push('<p class="pl-assoc">رابطة معامل أبو حمص</p>');
  h.push('<p class="pl-meta">آخر تحديث للأسعار: ' + escHtml(fmtDate(CATALOG.updated)) + ' · ' + CATALOG.tests.length + ' تحليل · الأسعار بالجنيه المصري</p>');
  h.push('</div>');
  cats.forEach(c => {
    h.push('<div class="pl-cat"><h2>' + escHtml(c) + '</h2><table>');
    CATALOG.tests.filter(t => t.cat === c).forEach(t => {
      h.push('<tr><td class="pl-n">' + escHtml(t.ar || t.en) + '</td><td class="pl-c">' + escHtml(t.code || '') + '</td><td class="pl-p">' + escHtml(t.price || '') + '</td></tr>');
    });
    h.push('</table></div>');
  });
  box.innerHTML = h.join('');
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
    $('#count').textContent = `${list.length} tests · ${covered} available`;
    $('#count').dir = 'ltr';
    $('#updated').textContent = '';
  } else {
    $('#count').dir = 'rtl';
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
  checkPriceNotice();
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
  if (t.discount) pcol.appendChild(el('span', 't-disc', 'خصم مسموح ' + t.discount + '٪'));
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
  libBtn.innerHTML = '<svg viewBox="0 0 24 24"><path d="M14 4h6v6"/><path d="M20 4 11 13"/><path d="M18 14v5.4H4.6V6H10"/></svg>';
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
    cta.innerHTML = '<svg viewBox="0 0 24 24"><path d="M8.4 3.6H6a2.4 2.4 0 0 0-2.4 2.4c0 8 6.4 14.4 14.4 14.4a2.4 2.4 0 0 0 2.4-2.4v-2.4l-4-1.6-2 2a13.4 13.4 0 0 1-6.4-6.4l2-2z"/></svg>';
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
    const meta = c === 'الكل' ? { icon:'grid' } : (CAT_META[c] || { icon:'grid' });
    const ic = icon(meta.icon, 'chip-ic');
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
  const authed = !!adminSession();
  if ($('#email')){ $('#email').hidden = false; }
  $('#adminLock').hidden = authed;
  $('#adminPanel').hidden = !authed;
  if (authed){ paintNotif(); paintAdmin(); loadComplaints(); loadLabs(); paintAdminDir(); }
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
    const raw = val == null ? '' : String(val);
    if (!raw.trim()) i.placeholder = 'مش متسجلة';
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
    if (key !== 'price' && key !== 'discount' && /[A-Za-z]/.test(raw)){
      l.appendChild(el('small', 'fld-hint', key === 'range'
        ? 'المدى مسجل بالإنجليزي في البيانات الأصلية'
        : 'القيمة مسجلة بالإنجليزي في البيانات الأصلية'));
    }
    return l;
  };
  f.appendChild(mk('price', 'السعر', t.price || ''));
  f.appendChild(mk('discount', 'الخصم المسموح ٪', t.discount == null ? '' : t.discount));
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
  let ok = false, why = '';

  if (BACKEND.dbUrl){
    const r = await dbFetch('/prices/tests.json', { method: 'PATCH', body: patch }, ADMIN_AUTH_KEY);
    if (r.ok){
      await dbFetch('/prices/meta.json', { method: 'PATCH', body: { updated } }, ADMIN_AUTH_KEY);
      ok = true;
    } else if (r.status === 401 || r.status === 403){
      authWrite(ADMIN_AUTH_KEY, null);
      why = 'الجلسة انتهت — سجّل دخول تاني';
    } else if (r.offline){
      why = 'مفيش نت — التعديل ما اتحفظش، جرّب تاني';
    } else {
      why = 'السيرفر رفض الحفظ (' + r.status + ') — التعديل ما اتحفظش';
    }
  } else {
    ok = true; // وضع تجريبي: الحفظ محلي
  }

  btn.disabled = false; btn.textContent = 'حفظ';
  if (!ok){
    toast(why);
    if (!adminSession()){ $('#adminPanel').hidden = true; $('#adminLock').hidden = false; }
    return;                       // القيم تفضل في الخانات زي ما هي
  }
  changes.forEach((v, code) => { const t = CATALOG.tests.find(x => x.code === code); if (t) Object.assign(t, v); });
  CATALOG.updated = updated;
  writeCache({ updated, tests: CATALOG.tests });
  changes.clear();
  $('#saveBar').hidden = true;
  paint(); paintAdmin();
  toast('تم الحفظ — الأسعار وصلت لكل الأجهزة');
}

/* ---------- فايربيز: الدخول والتوكن ---------- */
const ADMIN_AUTH_KEY = 'pricelist.admin.auth.v1';
const LAB_AUTH_KEY   = 'pricelist.lab.auth.v1';

function authRead(key){ try { return JSON.parse(sessionStorage.getItem(key) || 'null'); } catch (e) { return null; } }
function authWrite(key, v){ try { if (v) sessionStorage.setItem(key, JSON.stringify(v)); else sessionStorage.removeItem(key); } catch (e) {} }

async function fbPost(path, body){
  try {
    const r = await fetch('https://identitytoolkit.googleapis.com/v1/accounts:' + path + '?key=' + BACKEND.apiKey,
      { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const d = await r.json().catch(() => ({}));
    const code = (d && d.error && d.error.message) || '';
    return { ok: r.ok, d: d || {}, code: code };
  } catch (e) { return { ok: false, d: {}, code: 'OFFLINE' }; }
}
async function fbSignIn(email, password){
  const { ok, d } = await fbPost('signInWithPassword', { email: email, password: password, returnSecureToken: true });
  if (!ok) return null;
  return { idToken: d.idToken, refreshToken: d.refreshToken, email: d.email, uid: d.localId, at: Date.now() };
}
async function fbRefresh(v){
  if (!v || !v.refreshToken) return null;
  try {
    const r = await fetch('https://securetoken.googleapis.com/v1/token?key=' + BACKEND.apiKey,
      { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(v.refreshToken) });
    if (!r.ok) return null;
    const d = await r.json();
    return { idToken: d.id_token, refreshToken: d.refresh_token || v.refreshToken, email: v.email, uid: d.user_id, at: Date.now() };
  } catch (e) { return null; }
}
/* توكن صالح للكتابة — يجدّده لو قرب يخلص (صلاحيته ساعة) */
async function tokenFor(key){
  const v = authRead(key);
  if (!v) return '';
  if (Date.now() - (v.at || 0) > 50 * 60 * 1000){
    const n = await fbRefresh(v);
    if (n){ authWrite(key, n); return n.idToken; }
  }
  return v.idToken;
}
function adminSession(){
  const v = authRead(ADMIN_AUTH_KEY);
  if (!v || !v.idToken) return null;
  return v;
}

/* ---------- نداءات قاعدة البيانات ---------- */
function dbUrl(path){ return BACKEND.dbUrl.replace(/\/$/, '') + path; }
async function dbFetch(path, opts, key){
  const t = key ? await tokenFor(key) : '';
  const sep = path.indexOf('?') === -1 ? '?' : '&';
  const url = dbUrl(path) + sep + 'auth=' + encodeURIComponent(t || '');
  const o = Object.assign({ cache: 'no-store' }, opts || {});
  if (o.body !== undefined && typeof o.body !== 'string'){
    o.body = JSON.stringify(o.body);
    o.headers = Object.assign({ 'Content-Type': 'application/json' }, o.headers || {});
  }
  try { return await fetch(url, o); }
  catch (e) { return { ok: false, status: 0, offline: true, json: async () => null }; }
}
async function dbJson(path, opts, key){
  const r = await dbFetch(path, opts, key);
  if (!r.ok) return null;
  try { return await r.json(); } catch (e) { return null; }
}
function dbQuery(s){ return encodeURIComponent(JSON.stringify(s)); }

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
  const srow = document.querySelector('#searchWrap .searchrow'); if (srow) srow.style.display = (m === 'labs') ? 'none' : '';
  const bs = $('#brandSub'); if (bs) bs.textContent = (m === 'labs') ? 'دليل معامل أبو حمص' : 'قائمة أسعار التحاليل';
  const lb = document.getElementById('labsBackRow'); if (lb) lb.hidden = (m !== 'labs');
  const qi = $('#q');
  if (qi) qi.placeholder = (m === 'library') ? 'Search a test… English or Arabic' : 'اكتب اسم التحليل… عربي أو إنجليزي';
  paint();
}

function libCard(t){
  const b = el('button', 'test lib');
  const top = el('div', 't-top');
  const cm = catMeta(t);
  const ico = el('div', 't-ico');
  ico.appendChild(icon(cm.icon));
  top.appendChild(ico);
  const names = el('div', 't-names');
  names.appendChild(el('span', 't-ar', t.en || t.ar));
  names.appendChild(el('span', 't-en', t.code || ''));
  top.appendChild(names);
  const has = !!libEntry(t.code);
  const badge = el('div', 'lib-badge' + (has ? ' ok' : ''));
  badge.textContent = has ? 'Available' : 'Coming soon';
  top.appendChild(badge);
  b.appendChild(top);
  b.addEventListener('click', () => openLibrary(t));
  return b;
}

const SAMPLE_EN = {'دم':'Blood','بول':'Urine','سيرم':'Serum','مسحة':'Swab','براز':'Stool','سائل منوي':'Semen','دم EDTA':'Blood (EDTA tube)','بلازما سيترات':'Plasma (citrate tube)','سائل نخاعي':'Cerebrospinal fluid','بلغم':'Sputum'};

function libFacts(t){
  const box = el('div', 'lib-facts');
  const rows = [
    ['Sample', SAMPLE_EN[t.sample] || t.sample || '—'],
    ['Unit', t.unit || '—'],
    ['Reference range', rangeWithUnit(t) || '—']
  ];
  rows.forEach(([k, v]) => {
    const c = el('div', 'lib-fact');
    c.appendChild(el('div', 'lib-k', k));
    c.appendChild(el('div', 'lib-fv', v));
    box.appendChild(c);
  });
  return box;
}

function openLibrary(t){
  const e = libEntry(t.code);
  const body = $('#libBody');
  body.innerHTML = '';
  const head = el('div', 'lib-head');
  head.appendChild(el('h3', '', t.en || t.ar));
  head.appendChild(el('div', 'lib-sub', (t.catEn ? t.catEn + ' · ' : '') + (t.code || '')));
  body.appendChild(head);
  body.appendChild(libFacts(t));

  if (!e){
    const soon = el('div', 'lib-soon');
    soon.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 110 20 10 10 0 010-20zm1 5h-2v6h2V7zm0 8h-2v2h2v-2z"/></svg>';
    soon.appendChild(el('b', '', 'Coming soon'));
    soon.appendChild(el('span', '', 'Medical content for this test is still being collected from a trusted source. Nothing is written without a citation.'));
    body.appendChild(soon);
  } else {
    const isNhs = e.source && /nhs\.uk/.test(e.source.url || '');
    const blocks = isNhs
      ? [['About the condition', e.about || e.meaning]]
      : [
          ['About the condition', e.about],
          ['What it measures', e.meaning || e.summary],
          ['When it is ordered', e.when || e.significance],
          ['Sample & preparation', e.notes || e.info]
        ].filter(([, v]) => v);
    blocks.forEach(([k, v]) => {
      const c = el('div', 'lib-card');
      c.appendChild(el('div', 'lib-k', k));
      c.appendChild(el('div', 'lib-v', v));
      body.appendChild(c);
    });
    if (e.source){
      const src = el('div', 'lib-src');
      src.appendChild(el('div', 'lib-k', 'Source'));
      const a = el('a');
      a.href = e.source.url; a.target = '_blank'; a.rel = 'noopener';
      a.textContent = e.source.name;
      src.appendChild(a);
      const u = el('div', 'lib-url', e.source.url);
      src.appendChild(u);
      if (e.source.attribution) src.appendChild(el('div', 'lib-attr', e.source.attribution));
      body.appendChild(src);
    } else if (e.note){
      const n = el('div', 'lib-nosrc');
      n.appendChild(el('b', '', 'No sourced explanation yet'));
      n.appendChild(el('span', '', e.note));
      body.appendChild(n);
    }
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
/* ---------- حسابات المعامل ---------- */
/* حساب المعمل = سجل المعمل في الدليل: التسجيل بيفتح صفحة الشكاوى وطلب إضافة المعمل،
   والإدارة بس هي اللي بتوافق. */
const LABS_KEY = 'pricelist.labs.v1';          // كاش آخر قراءة من السيرفر
const SESSION_KEY = 'pricelist.session';

function readLabs(){ try { return JSON.parse(localStorage.getItem(LABS_KEY) || '{}'); } catch (e) { return {}; } }
function writeLabs(o){ try { localStorage.setItem(LABS_KEY, JSON.stringify(o || {})); } catch (e) {} }
function session(){ try { return JSON.parse(sessionStorage.getItem(SESSION_KEY) || 'null'); } catch (e) { return null; } }
function setSession(v){ if (v) sessionStorage.setItem(SESSION_KEY, JSON.stringify(v)); else sessionStorage.removeItem(SESSION_KEY); }
function myLab(){ const s = session(); if (!s) return null; return readLabs()[s.uid] || null; }
function myStatus(){
  const s = session(); if (!s) return '';
  const l = readLabs()[s.uid];
  return (l && l.status) || s.status || 'pending';
}
function isApproved(){ return myStatus() === 'approved'; }
function statusText(st){ return { pending: 'منتظر موافقة الإدارة', approved: 'موافق عليه', rejected: 'مرفوض' }[st] || st || ''; }

async function refreshMyLab(){
  const s = session();
  if (!s || !BACKEND.dbUrl) return null;
  const lab = await dbJson('/labs/' + s.uid + '.json', null, LAB_AUTH_KEY);
  if (lab && typeof lab === 'object'){
    const c = readLabs();
    c[s.uid] = Object.assign({ id: s.uid }, lab);
    writeLabs(c);
    s.status = lab.status || 'pending';
    s.name = lab.name || s.name;
    setSession(s);
    return lab;
  }
  return null;
}

async function doSignup(){
  const name = $('#sName').value.trim();
  const email = $('#sEmail').value.trim().toLowerCase();
  const pass = $('#sPass').value;
  const msg = $('#signupMsg');
  msg.hidden = false;
  if (!name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || pass.length < 8){
    msg.textContent = 'اكتب اسم المعمل وبريد صحيح وباسورد ٨ حروف على الأقل'; return;
  }
  if (!CONNECTED){ msg.textContent = 'التسجيل محتاج اتصال بالسيرفر'; return; }
  msg.textContent = 'جارٍ إنشاء الحساب…';
  const { ok, d, code } = await fbPost('signUp', { email: email, password: pass, returnSecureToken: true });
  if (!ok){
    msg.textContent = code === 'EMAIL_EXISTS' ? 'البريد ده متسجل قبل كده — جرّب تبويب الدخول'
      : code === 'OFFLINE' ? 'مفيش نت — جرّب تاني' : 'مقدرناش نعمل الحساب — جرّب تاني';
    return;
  }
  const uid = d.localId;
  authWrite(LAB_AUTH_KEY, { idToken: d.idToken, refreshToken: d.refreshToken, email: email, uid: uid, at: Date.now() });
  const now = new Date().toISOString();
  const rec = { name: name, status: 'pending', createdAt: now, updatedAt: now };
  const w = await dbFetch('/labs/' + uid + '.json', { method: 'PUT', body: rec }, LAB_AUTH_KEY);
  if (!w.ok){ msg.textContent = 'الحساب اتعمل بس التسجيل ما اتحفظش — جرّب تسجيل الدخول تاني'; return; }
  await dbFetch('/labEmails/' + uid + '.json', { method: 'PUT', body: JSON.stringify(email) }, LAB_AUTH_KEY);
  const c = readLabs(); c[uid] = Object.assign({ id: uid }, rec); writeLabs(c);
  setSession({ uid: uid, name: name, email: email, status: 'pending' });
  showGate();
  toast('تم إنشاء الحساب — طلبك مستني موافقة الإدارة');
}

async function doLogin(){
  const email = $('#lEmail').value.trim().toLowerCase();
  const pass = $('#lPass').value;
  const msg = $('#authMsg'); msg.hidden = false;
  if (!email || !pass){ msg.textContent = 'اكتب البريد والباسورد'; return; }
  if (!CONNECTED){ msg.textContent = 'الدخول محتاج اتصال بالسيرفر'; return; }
  msg.textContent = 'جارٍ الدخول…';
  const v = await fbSignIn(email, pass);
  if (!v){ msg.textContent = 'البريد أو الباسورد غلط'; return; }
  authWrite(LAB_AUTH_KEY, v);
  const lab = await dbJson('/labs/' + v.uid + '.json', null, LAB_AUTH_KEY) || {};
  if (lab && typeof lab === 'object' && lab.name){
    const c = readLabs(); c[v.uid] = Object.assign({ id: v.uid }, lab); writeLabs(c);
  }
  setSession({ uid: v.uid, name: lab.name || '', email: email, status: lab.status || 'pending' });
  msg.textContent = '';
  showGate();
}

function showGate(){
  const s = session();
  const signedIn = !!s;
  $('#authBox').hidden = signedIn;
  $('#complaintForm').hidden = true;
  $('#complaintDone').hidden = true;
  $('#cGate').hidden = true;
  if (!signedIn){ $('#authBox').hidden = false; return; }
  const st = myStatus();
  if (st === 'approved'){ $('#complaintForm').hidden = false; return; }
  $('#cGate').hidden = false;
  if (st === 'rejected'){
    $('#gateTitle').textContent = 'طلب التسجيل مرفوض';
    $('#gateText').textContent = 'كلم إدارة الرابطة لو في حاجة غلط في بيانات معملك، أو عدّل بياناتك من «أضف معملك» وابعتها تاني.';
  } else {
    $('#gateTitle').textContent = 'طلبك منتظر موافقة الإدارة';
    $('#gateText').textContent = 'هنبلغك أول ما يتم الموافقة على حساب معملك.';
  }
}

/* لوحة التحكم: كل حسابات المعامل + الموافقة */
async function loadLabs(){
  const box = $('#labsList');
  if (!box) return;
  let list = [];
  if (CONNECTED && adminSession()){
    const o = await dbJson('/labs.json', null, ADMIN_AUTH_KEY);
    if (o && typeof o === 'object'){
      const emails = await dbJson('/labEmails.json', null, ADMIN_AUTH_KEY) || {};
      const map = {};
      Object.keys(o).forEach(id => { map[id] = Object.assign({ id: id, email: emails[id] || '' }, o[id]); });
      writeLabs(map);
    }
    list = Object.keys(readLabs()).map(id => readLabs()[id]);
  } else {
    list = Object.keys(readLabs()).map(id => readLabs()[id]);
  }
  list.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  box.innerHTML = '';
  const pending = list.filter(l => l.status === 'pending').length;
  if ($('#lCount')){ $('#lCount').hidden = !pending; $('#lCount').textContent = String(pending); }
  if ($('#labAccCount')) $('#labAccCount').textContent = list.length ? String(list.length) : '';
  if (!list.length){
    box.appendChild(el('div', 'sub-empty', 'مفيش حسابات معامل مسجلة لحد الآن — الحساب بيتعمل من صفحة «شكوى على سعر» أو «أضف معملك».'));
    return;
  }
  list.forEach(l => box.appendChild(labCard(l)));
}

function labCard(l){
  const c = el('div', 'ccard');
  const body = el('div', 'cbody');
  body.appendChild(el('div', 'ctest', l.name || l.email || 'معمل'));
  const m = el('div', 'cmeta');
  m.textContent = [l.email, l.phone, l.status ? statusText(l.status) : '', fmtDate(String(l.createdAt || '').slice(0, 10))]
    .filter(Boolean).join(' · ');
  body.appendChild(m);
  if (l.address) body.appendChild(el('div', 'cmeta', l.address));
  c.appendChild(body);
  const wrap = el('div', 'labbtns');
  if (l.status !== 'approved'){
    const ok = el('button', 'mini ok', 'موافقة');
    ok.addEventListener('click', () => setLabStatus(l.id, 'approved'));
    wrap.appendChild(ok);
  }
  if (l.status !== 'rejected'){
    const no = el('button', 'mini no', 'رفض');
    no.addEventListener('click', () => setLabStatus(l.id, 'rejected'));
    wrap.appendChild(no);
  }
  if (wrap.children.length) c.appendChild(wrap);
  return c;
}

async function setLabStatus(id, status){
  if (CONNECTED){
    const r = await dbFetch('/labs/' + id + '/status.json', { method: 'PUT', body: JSON.stringify(status) }, ADMIN_AUTH_KEY);
    if (!r.ok){ toast('مفيش نت — ما اتحفظش'); return; }
    const c = readLabs(); if (c[id]) { c[id].status = status; writeLabs(c); }
    const d = readDir(); if (d[id]) { d[id].status = status; writeDir(); }
  } else {
    const labs = readLabs(); if (labs[id]) { labs[id].status = status; writeLabs(labs); }
  }
  loadLabs(); paintAdminDir(); renderTiles();
  toast(status === 'approved' ? 'تمت الموافقة — المعمل بقى ظاهر في الدليل' : 'تم الرفض');
}
/* ---------- الشكوى ---------- */
const COMPLAINTS_KEY = 'pricelist.complaints.v1';
let photoData = null;

function openComplaint(){
  $('#complaint').hidden = false;
  document.body.style.overflow = 'hidden';
  if (!CONNECTED){ complaintSoon(); return; }
  showGate();
  refreshMyLab().then(() => { if (!$('#complaint').hidden) showGate(); });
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
  compress(file, 1200, 0.72).then(async b64 => {
    if (b64 && b64.length > 650000) b64 = await compress(file, 900, 0.6);
    photoData = b64;
  }).catch(() => { photoData = null; });
}
function compress(file, max = 1200, q = 0.72){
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
  if (!isApproved()){ showGate(); toast('الشكاوى للأعضاء الموافق عليهم'); return; }
  const rec = {
    createdAt: new Date().toISOString(),
    test: test, price: Number($('#cPrice').value.replace(/[^\d]/g, '')) || 0,
    lab: lab, note: $('#cNote').value.trim(), from: $('#cFrom').value.trim(),
    image: photoData || ''
  };
  const btn = $('#cSend');
  btn.disabled = true; btn.textContent = 'جارٍ الإرسال…';
  let ok = false, why = '';
  if (CONNECTED){
    const r = await dbFetch('/complaints.json', { method: 'POST', body: rec }, LAB_AUTH_KEY);
    ok = r.ok;
    if (!ok){
      why = r.offline ? 'مفيش نت — الشكوى ما اتبعتتش، جرّب تاني'
        : (r.status === 401 || r.status === 403) ? 'الجلسة انتهت — سجّل دخول تاني'
        : r.status === 400 ? 'الشكوى كبيرة أوي — جرّب صورة أصغر'
        : 'الشكوى ما اتبعتتش (' + r.status + ') — جرّب تاني';
    }
  } else {
    const list = readComplaints(); list.unshift(rec);
    writeComplaints(list);
    ok = true;
  }
  btn.disabled = false; btn.textContent = 'إرسال الشكوى';
  if (!ok){ toast(why); return; }
  /* شاشة «وصلت» بتظهر بعد ما السيرفر يقبل الشكوى بس */
  $('#complaintForm').hidden = true;
  $('#complaintDone').hidden = false;
  $('#photoPrev').hidden = true; $('#photoEmpty').hidden = false;
  ['cTest','cPrice','cLab','cNote','cFrom'].forEach(id => { const x = $('#' + id); if (x) x.value = ''; });
  photoData = null;
}
function readComplaints(){
  try { return JSON.parse(localStorage.getItem(COMPLAINTS_KEY) || '[]'); } catch (e) { return []; }
}
function writeComplaints(list){ try { localStorage.setItem(COMPLAINTS_KEY, JSON.stringify(list || [])); } catch (e) {} }

async function loadComplaints(){
  let list = [];
  if (CONNECTED && adminSession()){
    const o = await dbJson('/complaints.json', null, ADMIN_AUTH_KEY);
    if (o && typeof o === 'object'){
      list = Object.keys(o).map(id => Object.assign({ id: id }, o[id]))
        .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
      writeComplaints(list);
    } else {
      list = readComplaints();
    }
  } else {
    list = readComplaints();
  }
  const box = $('#complaintsList');
  if (!box) return;
  box.innerHTML = '';
  if (!list.length){
    box.appendChild(el('div', 'cempty', 'مفيش شكاوى لسه. أي شكوى من الزملاء هتظهر هنا.'));
    if ($('#cCount')) $('#cCount').hidden = true;
    return;
  }
  if ($('#cCount')){ $('#cCount').hidden = false; $('#cCount').textContent = String(list.length); }
  list.forEach(c => box.appendChild(complaintCard(c)));
}
function complaintCard(c){
  const card = el('div', 'ccard');
  if (c.image && String(c.image).indexOf('data:') === 0){
    const img = el('img', 'cthumb'); img.src = c.image; img.alt = '';
    card.appendChild(img);
  } else {
    const ph = el('div', 'cthumb ph');
    ph.innerHTML = '<svg viewBox="0 0 24 24"><path d="M9 3l-1.5 2H4a2 2 0 00-2 2v11a2 2 0 002 2h16a2 2 0 002-2V7a2 2 0 00-2-2h-3.5L15 3H9zm3 5a5 5 0 110 10 5 5 0 010-10z"/></svg>';
    card.appendChild(ph);
  }
  const body = el('div', 'cbody');
  body.appendChild(el('div', 'ctest', c.test || 'شكوى سعر'));
  const m = el('div', 'cmeta');
  m.textContent = [c.lab, c.from, fmtDate(String(c.createdAt || '').slice(0, 10))].filter(Boolean).join(' · ');
  body.appendChild(m);
  if (c.note) body.appendChild(el('div', 'cmeta', c.note));
  card.appendChild(body);
  const p = el('div', 'cprice', c.price ? c.price + ' ج.م' : '');
  card.appendChild(p);
  return card;
}
const DEMO_COMPLAINTS = [];
/* ---------- تحديث أسعار من ملف (استيراد/تصدير CSV) ---------- */
const CSV_HEAD = {
  code: /^(code|test ?code|كود|الكود|رمز|كود التحليل|كود الاختبار)$/i,
  price: /^(price|سعر|السعر|سعر البيع)$/i,
  discount: /^(discount|خصم|الخصم|الخصم المسموح|خصم مسموح|الخصم المسموح ٪)$/i
};
let bulkPlanData = null;

function toLatinDigits(s){
  return String(s == null ? '' : s)
    .replace(/[\u0660-\u0669]/g, c => '٠١٢٣٤٥٦٧٨٩'.indexOf(c))
    .replace(/[\u06F0-\u06F9]/g, c => '۰۱۲۳۴۵۶۷۸۹'.indexOf(c));
}
function csvNum(s){
  const t = toLatinDigits(s).replace(/[^\d.\-]/g, '');
  if (!/\d/.test(t)) return null;
  const n = Number(t);
  return isFinite(n) ? n : null;
}
function csvDelim(line){
  const c = { ',': (line.match(/,/g) || []).length, ';': (line.match(/;/g) || []).length, '\t': (line.match(/\t/g) || []).length };
  return Object.keys(c).sort((a, b) => c[b] - c[a])[0];
}
function csvSplit(line, d){
  const out = []; let cur = '', q = false;
  for (let i = 0; i < line.length; i++){
    const ch = line[i];
    if (q){
      if (ch === '"'){ if (line[i + 1] === '"'){ cur += '"'; i++; } else q = false; }
      else cur += ch;
    } else if (ch === '"') q = true;
    else if (ch === d){ out.push(cur); cur = ''; }
    else cur += ch;
  }
  out.push(cur);
  return out.map(s => s.trim());
}
function csvRows(text){
  const t = String(text || '').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const lines = t.split('\n').filter(l => l.trim() !== '');
  if (!lines.length) return [];
  const d = csvDelim(lines[0]);
  return lines.map(l => csvSplit(l, d));
}
function bulkPlan(rows){
  if (!rows.length) return { error: 'الملف فاضي' };
  const idx = { code: -1, price: -1, discount: -1 };
  rows[0].forEach((c, i) => {
    const k = String(c).replace(/[\s_]+/g, ' ').trim();
    if (idx.code < 0 && CSV_HEAD.code.test(k)) idx.code = i;
    else if (idx.price < 0 && CSV_HEAD.price.test(k)) idx.price = i;
    else if (idx.discount < 0 && CSV_HEAD.discount.test(k)) idx.discount = i;
  });
  const hasHead = idx.code >= 0 || idx.price >= 0;
  let start = 0;
  if (hasHead){ start = 1; if (idx.code < 0) idx.code = 0; }
  else { idx.code = 0; idx.price = 1; idx.discount = 2; }
  if (idx.price < 0) return { error: 'مفيش عمود للسعر في الملف' };

  const byCode = new Map();
  CATALOG.tests.forEach(t => byCode.set(String(t.code || '').trim().toUpperCase(), t));

  const out = new Map();
  const notFound = [];
  let skipped = 0, unchanged = 0, read = 0;
  for (let r = start; r < rows.length; r++){
    const row = rows[r];
    const code = String(row[idx.code] == null ? '' : row[idx.code]).trim();
    const price = csvNum(row[idx.price]);
    let disc;
    if (idx.discount >= 0 && String(row[idx.discount] == null ? '' : row[idx.discount]).trim() !== ''){
      disc = csvNum(row[idx.discount]);
      if (disc == null || disc < 0 || disc > 100){ skipped++; continue; }
    }
    if (!code){ skipped++; continue; }
    if (price == null || price < 0){ skipped++; continue; }
    read++;
    const t = byCode.get(code.toUpperCase());
    if (!t){ if (notFound.indexOf(code) < 0) notFound.push(code); continue; }
    const priceDiff = Number(t.price) !== price;
    const discDiff = disc != null && Number(t.discount) !== disc;
    if (!priceDiff && !discDiff){ unchanged++; continue; }
    out.set(t.code, {
      code: t.code, ar: t.ar || '', en: t.en || '',
      oldPrice: t.price, price, oldDiscount: t.discount,
      discount: disc == null ? t.discount : disc,
      priceDiff, discDiff
    });
  }
  return { rows: rows.length - start, read, skipped, unchanged, notFound, changes: [...out.values()] };
}
function bulkShow(){
  const box = $('#bulkPreview');
  const p = bulkPlanData;
  if (!p || p.error){ box.hidden = true; return; }
  box.innerHTML = '';
  const head = el('div', 'bulk-line');
  head.textContent = p.rows + ' صف في الملف · ' + p.changes.length + ' تعديل · ' + p.notFound.length + ' كود مش موجود' + (p.skipped ? ' · ' + p.skipped + ' صف مش مقروء' : '');
  box.appendChild(head);

  if (p.notFound.length){
    const nf = el('div', 'bulk-nf');
    nf.appendChild(el('b', '', 'الكودات اللي مش موجودة:'));
    const list = el('div', 'bulk-codes');
    p.notFound.slice(0, 20).forEach(c => list.appendChild(el('span', 'bulk-code', c)));
    if (p.notFound.length > 20) list.appendChild(el('span', 'bulk-code', '+' + (p.notFound.length - 20)));
    nf.appendChild(list);
    box.appendChild(nf);
  }
  if (p.changes.length){
    const tbl = el('div', 'bulk-table');
    const hr = el('div', 'bulk-tr bulk-th');
    hr.appendChild(el('span', '', 'الكود'));
    hr.appendChild(el('span', '', 'السعر'));
    hr.appendChild(el('span', '', 'الخصم المسموح'));
    tbl.appendChild(hr);
    p.changes.slice(0, 8).forEach(c => {
      const tr = el('div', 'bulk-tr');
      tr.appendChild(el('span', 'bulk-code-cell', c.code));
      tr.appendChild(el('span', '', (c.priceDiff ? '\u2066' + c.oldPrice + ' → ' + c.price + '\u2069' : '—')));
      tr.appendChild(el('span', '', (c.discDiff ? '\u2066' + (c.oldDiscount == null ? '—' : c.oldDiscount) + ' → ' + c.discount + '\u2069' : '—')));
      tbl.appendChild(tr);
    });
    box.appendChild(tbl);
    if (p.changes.length > 8){
      const more = el('div', 'bulk-more');
      more.textContent = 'و ' + (p.changes.length - 8) + ' تعديل كمان في نفس الدفعة';
      box.appendChild(more);
    }
    const acts = el('div', 'bulk-acts');
    const ok = el('button', 'primary', 'تطبيق ' + p.changes.length + ' تعديل');
    ok.addEventListener('click', bulkApply);
    const no = el('button', 'ghost', 'إلغاء');
    no.addEventListener('click', () => { bulkPlanData = null; box.hidden = true; $('#bulkFile').value = ''; });
    acts.appendChild(ok); acts.appendChild(no);
    box.appendChild(acts);
  } else {
    box.appendChild(el('div', 'bulk-line', 'مفيش أي تعديل — الأسعار في الملف زي اللي عندنا.'));
  }
  box.hidden = false;
}
async function bulkApply(){
  const p = bulkPlanData;
  if (!p || !p.changes.length) return;
  const btns = document.querySelectorAll('#bulkPreview button');
  btns.forEach(b => { b.disabled = true; });
  const patch = {};
  p.changes.forEach(c => {
    patch[c.code] = {};
    if (c.priceDiff) patch[c.code].price = c.price;
    if (c.discDiff) patch[c.code].discount = c.discount;
  });
  const updated = new Date().toISOString().slice(0, 10);
  let ok = false, why = '';
  if (BACKEND.dbUrl){
    const r = await dbFetch('/prices/tests.json', { method: 'PATCH', body: patch }, ADMIN_AUTH_KEY);
    if (r.ok){
      await dbFetch('/prices/meta.json', { method: 'PATCH', body: { updated } }, ADMIN_AUTH_KEY);
      ok = true;
    } else if (r.status === 401 || r.status === 403){ authWrite(ADMIN_AUTH_KEY, null); why = 'الجلسة انتهت — سجّل دخول تاني'; }
    else if (r.offline){ why = 'مفيش نت — مفيش حاجة اتحفظت، جرّب تاني'; }
    else { why = 'السيرفر رفض الحفظ (' + r.status + ') — مفيش حاجة اتحفظت'; }
  } else { ok = true; }
  btns.forEach(b => { b.disabled = false; });
  if (!ok){
    $('#bulkResult').hidden = false;
    $('#bulkResult').textContent = why;
    if (!adminSession()){ $('#adminPanel').hidden = true; $('#adminLock').hidden = false; }
    return;
  }
  p.changes.forEach(c => {
    const t = CATALOG.tests.find(x => x.code === c.code);
    if (t){ if (c.priceDiff) t.price = c.price; if (c.discDiff) t.discount = c.discount; }
  });
  CATALOG.updated = updated;
  writeCache({ updated, tests: CATALOG.tests });
  const applied = p.changes.length;
  const nf = p.notFound.length;
  const sk = p.skipped;
  bulkPlanData = null;
  $('#bulkPreview').hidden = true;
  $('#bulkFile').value = '';
  $('#bulkResult').hidden = false;
  $('#bulkResult').textContent = 'اتحدث ' + applied + ' سعر، و ' + nf + ' كود مش موجود' + (sk ? ' · ' + sk + ' صف مش مقروء' : '');
  paint(); paintAdmin();
  toast('تم تحديث ' + applied + ' سعر');
}
function bulkExport(){
  const rows = [['code', 'price', 'discount', 'ar', 'en']];
  CATALOG.tests.forEach(t => rows.push([t.code || '', t.price == null ? '' : t.price, t.discount == null ? '' : t.discount, t.ar || '', t.en || '']));
  const csv = '\uFEFF' + rows.map(r => r.map(v => {
    const s = String(v);
    return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'abu-hamoss-prices-' + (CATALOG.updated || new Date().toISOString().slice(0, 10)) + '.csv';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  $('#bulkResult').hidden = false;
  $('#bulkResult').textContent = 'اتصدّر ملف فيه ' + CATALOG.tests.length + ' تحليل — عدّله وارفعه تاني من نفس الشاشة';
}

/* ---------- ربط ---------- */
let inited = false;
function init(){
  if (inited) return;   // الدالة بتتنادى مرتين (سطر init() تحت + DOMContentLoaded) — الأحداث كانت بتتربط مرتين
  inited = true;
  $('#q').addEventListener('input', paint);
  $('#clearBtn').addEventListener('click', () => { $('#q').value = ''; paint(); $('#q').focus(); });
  $('#sheetBg').addEventListener('click', closeSheet);
  $('#sheetClose').addEventListener('click', closeSheet);
  $('#adminBack').addEventListener('click', closeAdmin);
  $('#aq').addEventListener('input', paintAdmin);
  $('#saveBtn').addEventListener('click', save);
  const bf = $('#bulkFile');
  if (bf) bf.addEventListener('change', e => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    const rd = new FileReader();
    rd.onload = () => {
      $('#bulkResult').hidden = true;
      const p = bulkPlan(csvRows(String(rd.result || '')));
      bulkPlanData = p.error ? null : p;
      if (p.error){ $('#bulkPreview').hidden = true; $('#bulkResult').hidden = false; $('#bulkResult').textContent = p.error; return; }
      bulkShow();
    };
    rd.readAsText(f, 'UTF-8');
  });
  const bx = $('#bulkExport');
  if (bx) bx.addEventListener('click', bulkExport);
  $('#loginBtn').addEventListener('click', async () => {
    const email = ((($('#email') && $('#email').value.trim()) || '') + '').toLowerCase();
    const p = $('#pass').value;
    const msg = $('#lockMsg');
    msg.hidden = false;
    if (!CONNECTED){ msg.textContent = 'لوحة التحكم محتاجة اتصال بالسيرفر'; return; }
    if (!email){ msg.textContent = 'اكتب البريد الإلكتروني'; return; }
    if (!p){ msg.textContent = 'اكتب الباسورد'; return; }
    msg.textContent = 'جارٍ الدخول…';
    $('#loginBtn').disabled = true;
    const v = await fbSignIn(email, p);
    $('#loginBtn').disabled = false;
    if (v && v.idToken){
      authWrite(ADMIN_AUTH_KEY, v);
      $('#pass').value = '';
      msg.hidden = true;
      $('#adminLock').hidden = true;
      $('#adminPanel').hidden = false;
      paintNotif(); paintAdmin(); loadComplaints(); loadLabs(); paintAdminDir();
    } else {
      authWrite(ADMIN_AUTH_KEY, null);
      msg.textContent = 'البريد أو الباسورد غلط';
    }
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
  const pb = $('#pdfBtn');
  if (pb) pb.addEventListener('click', () => {
    buildPrintList();
    document.body.classList.add('printing');
    setTimeout(() => window.print(), 120);
  });
  window.addEventListener('afterprint', () => document.body.classList.remove('printing'));
  if (window.AndroidApp) {
    const ac = $('#appCard');
    if (ac) ac.innerHTML = '<h4>تطبيق أندرويد</h4><p>إنت شغّال على التطبيق دلوقتي — الأسعار بتتحدّث لوحدها من الموقع.</p>';
  }
  $('#rxBack').addEventListener('click', closeRx);
  loadBase().then(() => loadLibrary()).then(() => { paintCats(); paint(); refreshPrices(); renderTiles(); checkLabNotice(); paintUpd(); applyHash(); });
  /* updateViaCache:'none' — عشان الملف sw.js نفسه مايتخزنش في كاش المتصفح،
     وأي رفع جديد للأسعار/الكود يوصل للأجهزة على طول. */
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => r.update()).catch(() => {});
}
document.addEventListener('DOMContentLoaded', init);




/* ================= الشاشة الرئيسية (مربعات) ================= */
const G_LOGO = '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.4 5.4 2.5 13.2l7.8 6.1C12.2 13.4 17.6 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-2.8-.4-4.1H24v8.2h12.6c-.3 2.1-1.6 5.2-4.6 7.3l7.5 5.8c4.4-4.1 6.6-10 6.6-17.2z"/><path fill="#FBBC05" d="M10.3 28.7A14.6 14.6 0 019.5 24c0-1.6.3-3.2.8-4.7l-7.8-6.1A24 24 0 000 24c0 3.9.9 7.5 2.5 10.8l7.8-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.6-5.8l-7.5-5.8c-2 1.4-4.7 2.4-8.1 2.4-6.4 0-11.8-3.9-13.7-9.5l-7.8 6.1C6.4 42.6 14.6 48 24 48z"/></svg>';

function renderTiles(){
  const box = $('#tiles');
  if (!box) return;
  box.innerHTML = '';
  const g = session();
  const mine = g ? myLab() : null;
  const nb = notifCount();
  const tiles = [
    { id:'prices',    title:'قائمة الأسعار', sub:`${CATALOG.tests.length} تحليل بأسعارهم`, icon:'tag',      c:'#0e6ba8', bg:'#e8f2fa' },
    { id:'labs',      title:'دليل المعامل',  sub: CONNECTED ? 'معامل أبو حمص المسجلة' : 'هيتفعّل قريب',                  icon:'building', c:'#0f8a86', bg:'#e4f5f3' },
    { id:'library',   title:'مكتبة التحاليل', sub:'شرح التحاليل ومصادرها',                  icon:'book',     c:'#8a6bb0', bg:'#f1ecf8' },
    { id:'rx',        title:'قراءة روشتة',   sub:'اختار التحاليل واحسب الطلب',            icon:'cam',      c:'#b04a52', bg:'#fbeced' },
    { id:'complaint', title:'الشكاوى',       sub: CONNECTED ? 'بلّغ عن سعر مخالف' : 'هتشتغل قريب',                      icon:'chat',     c:'#9a7433', bg:'#f7efdf' },
    { id:'account',   title: mine ? (mine.name || 'معملي') : (g ? 'حسابي' : 'تسجيل الدخول'),
      sub: !CONNECTED ? 'هيتفعّل قريب'
           : mine ? (mine.status === 'approved' ? 'معملك ظاهر في الدليل' : 'طلبك تحت المراجعة')
           : (g ? g.email : 'بحساب المعمل'),
      icon:'user', c:'#0b2b45', bg:'#e9eef4' },
    { id:'admin',     title:'مدير النظام',   sub: !CONNECTED ? 'هيتفعّل قريب' : nb ? (nb === 1 ? 'عنصر جديد محتاج مراجعتك' : `${nb} عناصر جديدة محتاجة مراجعتك`) : 'الإشعارات والموافقات والأسعار',
      icon:'shield', c:'#123f5f', bg:'#e6eef5', badge: nb },
    { id:'about',     title:'حول البرنامج',  sub:'عن الرابطة وبيانات التواصل',             icon:'info',     c:'#5d7a92', bg:'#eef3f7' }
  ];
  const homeBox = $('#home');
  if (homeBox) homeBox.querySelectorAll('.home-slim,.home-foot').forEach(n => n.remove());
  let gi = 0;
  tiles.forEach(t => {
    if (t.id === 'about') return;
    const b = el('button', 'tile' + (gi++ === 0 ? ' feat' : ''));
    b.type = 'button';
    const ic = el('span', 'tile-ic');
    if (t.google){ ic.innerHTML = G_LOGO; ic.classList.add('g'); }
    else ic.appendChild(icon(t.icon));
    if (t.badge) ic.appendChild(el('span', 'tile-badge', t.badge > 9 ? '9+' : String(t.badge)));
    b.appendChild(ic);
    const body = el('span', 'tile-body');
    body.appendChild(el('span', 'tile-t', t.title));
    body.appendChild(el('span', 'tile-s', t.sub));
    b.appendChild(body);
    if (gi === 1){
      const go = el('span', 'tile-go');
      go.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>';
      b.appendChild(go);
    }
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
  if (homeBox){
    const slim = el('button', 'home-slim');
    slim.type = 'button';
    slim.innerHTML = '<span class="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.2"/><path d="M12 11.2v5.4"/><circle cx="12" cy="7.9" r=".95"/></svg></span>'
      + '<span>حول البرنامج — عن الرابطة وبيانات التواصل</span>'
      + '<span class="go"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg></span>';
    slim.addEventListener('click', openAbout);
    homeBox.appendChild(slim);
    const foot = el('div', 'home-foot');
    foot.innerHTML = '<div class="syncrow"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M19.4 12a7.4 7.4 0 1 1-2.2-5.2"/><path d="M19.7 4.4v4.7h-4.7"/></svg><span>آخر تغيير في الأسعار: ' + fmtDate(CATALOG.updated) + '</span></div>'
      + '<div class="ver">رابطة معامل أبو حمص · ' + CATALOG.tests.length + ' تحليل</div>';
    homeBox.appendChild(foot);
  }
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
/* ================= دليل المعامل ================= */
/* الدليل = المعامل اللي الإدارة وافقت عليها، مخزّنة في /labs على السيرفر.
   الكاش المحلي للعرض السريع وللإشعارات بس. */
const DIR_KEY = 'pricelist.dir.v1';
let DIR = null;
let labFormCtx = null;   // { mode:'add'|'edit', id }
let dirLoading = false;

function readDir(){
  if (DIR) return DIR;
  try { DIR = JSON.parse(localStorage.getItem(DIR_KEY) || '{}'); } catch (e) { DIR = {}; }
  return DIR;
}
function writeDir(){ try { localStorage.setItem(DIR_KEY, JSON.stringify(DIR || {})); } catch (e) {} }

async function loadDir(force){
  if (!CONNECTED) return readDir();
  if (dirLoading && !force) return readDir();
  dirLoading = true;
  const o = await dbJson('/labs.json?orderBy=' + dbQuery('status') + '&equalTo=' + dbQuery('approved'));
  dirLoading = false;
  if (o && typeof o === 'object'){
    const map = {};
    Object.keys(o).forEach(id => { map[id] = Object.assign({ id: id }, o[id]); });
    DIR = map; writeDir();
  }
  return readDir();
}

/* الدخول/التسجيل جوه صفحة «أضف معملك» */
function labAuthCard(b){
  const card = el('div', 'card');
  card.appendChild(el('p', 'intro', 'عشان تضيف معملك في الدليل، دخّل بحساب المعمل (نفس الحساب اللي بتبعت بيه الشكاوى). بريدك مش بيظهر في الدليل.'));
  card.appendChild(el('label', '', 'بريد المعمل'));
  const em = document.createElement('input');
  em.id = 'gEmail'; em.type = 'email'; em.dir = 'ltr'; em.autocomplete = 'username';
  card.appendChild(em);
  card.appendChild(el('label', '', 'الباسورد'));
  const pw = document.createElement('input');
  pw.id = 'gPass'; pw.type = 'password'; pw.autocomplete = 'current-password';
  card.appendChild(pw);
  const msg = el('div', 'lock-msg'); msg.hidden = true;
  card.appendChild(msg);
  const row = el('div', 'rxbtns');
  const login = el('button', 'primary', 'دخول');
  login.addEventListener('click', async () => {
    const email = em.value.trim().toLowerCase();
    if (!email || !pw.value){ msg.hidden = false; msg.textContent = 'اكتب البريد والباسورد'; return; }
    msg.hidden = false; msg.textContent = 'جارٍ الدخول…';
    const v = await fbSignIn(email, pw.value);
    if (!v){ msg.textContent = 'البريد أو الباسورد غلط'; return; }
    authWrite(LAB_AUTH_KEY, v);
    const lab = await dbJson('/labs/' + v.uid + '.json', null, LAB_AUTH_KEY) || {};
    if (lab && lab.name){ const c = readLabs(); c[v.uid] = Object.assign({ id: v.uid }, lab); writeLabs(c); }
    setSession({ uid: v.uid, name: lab.name || '', email: email, status: lab.status || 'pending' });
    renderLabForm(); renderTiles();
  });
  row.appendChild(login);
  const signup = el('button', 'ghost', 'حساب جديد');
  signup.addEventListener('click', () => {
    closeAddLab();
    location.hash = '#/complaint';
    setTimeout(() => { const t = $('#tabSignup'); if (t) t.click(); }, 60);
  });
  row.appendChild(signup);
  card.appendChild(row);
  b.appendChild(card);
}

function openAddLab(id){
  $('#addLab').hidden = false;
  document.body.style.overflow = 'hidden';
  $('#fabRx').hidden = true;
  labFormCtx = id ? { mode: 'edit', id: id } : { mode: 'add' };
  $('#addLabTitle').textContent = id ? 'بيانات معملي' : 'أضف معملك';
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
  const s = session();
  if (!s){ labAuthCard(b); return; }
  const lab = myLab() || {};
  const card = el('div', 'card');
  card.appendChild(el('p', 'intro', 'داخل بحساب: ' + (s.email || '') + ' — ' + statusText(myStatus())));
  const mk = (label, id, val, ph) => {
    card.appendChild(el('label', '', label));
    const i = document.createElement('input');
    i.id = id; i.value = val || ''; i.placeholder = ph || '';
    if (id === 'fPhone'){ i.dir = 'ltr'; i.inputMode = 'tel'; }
    card.appendChild(i);
    return i;
  };
  mk('اسم المعمل', 'fName', lab.name, 'معمل …');
  mk('مدير المعمل', 'fManager', lab.manager, 'د. …');
  mk('عنوان المعمل', 'fAddress', lab.address, 'الشارع / علامة مميزة');
  mk('رقم التواصل', 'fPhone', lab.phone, '01xxxxxxxxx');

  const msg = el('div', 'lock-msg');
  msg.hidden = true;
  card.appendChild(msg);
  const save = el('button', 'primary', lab.status === 'approved' ? 'حفظ التعديلات' : 'إرسال طلب الانضمام');
  save.addEventListener('click', () => saveLab(msg));
  card.appendChild(save);
  const out = el('button', 'linkbtn', 'خروج من الحساب');
  out.addEventListener('click', () => { setSession(null); renderLabForm(); renderTiles(); });
  card.appendChild(out);
  b.appendChild(card);
}

async function saveLab(msg){
  const name = $('#fName').value.trim();
  const manager = $('#fManager').value.trim();
  const address = $('#fAddress').value.trim();
  const phone = $('#fPhone').value.replace(/[^\d+]/g, '');
  const s = session();
  msg.hidden = false;
  if (!s){ msg.textContent = 'سجّل دخول الأول'; return; }
  if (!name || !manager || !address || phone.length < 8){
    msg.textContent = 'اكمل البيانات: اسم المعمل، المدير، العنوان، ورقم تواصل صحيح';
    return;
  }
  if (!CONNECTED){ msg.textContent = 'الحفظ محتاج اتصال بالسيرفر'; return; }
  const now = new Date().toISOString();
  const prev = myLab() || {};
  const status = prev.status === 'approved' ? 'approved' : 'pending';
  const rec = { name: name, manager: manager, address: address, phone: phone, status: status,
                createdAt: prev.createdAt || now, updatedAt: now };
  msg.textContent = 'جارٍ الحفظ…';
  const r = await dbFetch('/labs/' + s.uid + '.json', { method: 'PUT', body: rec }, LAB_AUTH_KEY);
  if (!r.ok){
    msg.textContent = r.offline ? 'مفيش نت — البيانات ما اتحفظتش، جرّب تاني' : 'السيرفر رفض الحفظ (' + r.status + ')';
    return;
  }
  await dbFetch('/labEmails/' + s.uid + '.json', { method: 'PUT', body: JSON.stringify(s.email || '') }, LAB_AUTH_KEY);
  const c = readLabs(); c[s.uid] = Object.assign({ id: s.uid, email: s.email }, rec); writeLabs(c);
  s.name = name; s.status = status; setSession(s);
  DIR = null; try { localStorage.removeItem(DIR_KEY); } catch (e) {}
  const b2 = $('#addLabBody'); b2.innerHTML = '';
  const box = el('div', 'pendbox');
  box.innerHTML = '<div class="ic"><svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 100 20 10 10 0 000-20zm1 5v6h-2V7h2zm0 8v2h-2v-2h2z"/></svg></div>';
  box.appendChild(el('h3', '', status === 'approved' ? 'تم الحفظ' : 'تم إرسال طلبك'));
  box.appendChild(el('p', '', status === 'approved'
    ? 'بيانات معملك اتحدّثت في الدليل.'
    : 'سيتم مراجعة بياناتك والموافقة على طلب الانضمام. هيظهر معملك في الدليل بعد الموافقة.'));
  const back = el('button', 'primary');
  back.style.marginTop = '16px';
  back.textContent = 'تمام';
  back.addEventListener('click', () => { closeAddLab(); openList('labs'); });
  box.appendChild(back);
  b2.appendChild(box);
  renderTiles();
}

/* عرض الدليل للزوار */
async function paintDir(){
  if (!CONNECTED){ dirSoon(); return; }
  $('#count').textContent = 'دليل المعامل';
  $('#count').dir = 'rtl';
  $('#updated').textContent = '';
  const box = $('#list');
  box.innerHTML = '';
  const loading = el('div', 'dirstatus', 'بنحمّل دليل المعامل…');
  box.appendChild(loading);
  let backRow = document.getElementById('labsBackRow');
  if (!backRow){
    backRow = el('div', 'dirback');
    backRow.id = 'labsBackRow';
    const backBtn = el('button', 'back');
    backBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg><span>رجوع</span>';
    backBtn.addEventListener('click', goHome);
    backRow.appendChild(backBtn);
    const m = $('#main');
    m.insertBefore(backRow, m.firstChild);
  }
  backRow.hidden = false;
  const dir = await loadDir();
  box.innerHTML = '';
  const s = session();
  const mine = s ? dir[s.uid] : null;
  const approved = Object.keys(dir).map(k => dir[k]).filter(l => l.status === 'approved')
    .sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'ar'));

  $('#count').textContent = approved.length + ' معمل';
  $('#updated').textContent = '';
  $('#upd2').textContent = fmtDate(CATALOG.updated);
  $('#empty').hidden = true;

  const bar = el('div', 'dirbar');
  bar.appendChild(el('span', 'muted', s ? ('داخل بحساب: ' + (s.email || '')) : 'الإضافة محتاجة حساب معمل'));
  const add = el('button', 'primary', mine ? 'بيانات معملي' : 'أضف معملك');
  add.addEventListener('click', () => openAddLab(s ? s.uid : null));
  bar.appendChild(add);
  box.appendChild(bar);

  if (mine && mine.status !== 'approved'){
    const st = el('div', 'dirstatus');
    st.textContent = mine.status === 'pending'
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
  approved.forEach(l => box.appendChild(labCardPublic(l)));
}

function labCardPublic(l){
  const c = el('div', 'labcard');
  c.appendChild(el('h3', '', l.name || ''));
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
    call.innerHTML = '<svg viewBox="0 0 24 24"><path d="M8.4 3.6H6a2.4 2.4 0 0 0-2.4 2.4c0 8 6.4 14.4 14.4 14.4a2.4 2.4 0 0 0 2.4-2.4v-2.4l-4-1.6-2 2a13.4 13.4 0 0 1-6.4-6.4l2-2z"/></svg>';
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
  return c;
}

/* إدارة الدليل من لوحة التحكم */
async function paintAdminDir(){
  const box = $('#dirList');
  if (!box) return;
  if (!adminSession()) return;
  const o = await dbJson('/labs.json', null, ADMIN_AUTH_KEY);
  const list = o && typeof o === 'object'
    ? Object.keys(o).map(id => Object.assign({ id: id }, o[id]))
    : Object.keys(readLabs()).map(id => readLabs()[id]);
  list.sort((a, b) => {
    const rank = { pending: 0, approved: 1, rejected: 2 };
    return ((rank[a.status] === undefined ? 3 : rank[a.status]) - (rank[b.status] === undefined ? 3 : rank[b.status]))
      || String(a.name || '').localeCompare(String(b.name || ''), 'ar');
  });
  if ($('#dirCount')) $('#dirCount').textContent = list.length ? String(list.length) : '';
  box.innerHTML = '';
  if (!list.length){ box.appendChild(el('div', 'sub-empty', 'مفيش معامل في الدليل لحد الآن.')); return; }
  list.forEach(l => {
    const c = el('div', 'labcard');
    const h = el('h3');
    h.appendChild(document.createTextNode(l.name || ''));
    h.appendChild(el('span', 'st ' + (l.status || 'pending'), statusText(l.status)));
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
    const del = el('button', '', 'حذف');
    del.addEventListener('click', () => {
      if (!confirm('تحذف «' + (l.name || '') + '» من الدليل؟')) return;
      deleteLab(l.id);
    });
    acts.appendChild(del);
    c.appendChild(acts);
    box.appendChild(c);
  });
}

async function setDirStatus(id, status){
  if (CONNECTED){
    const r = await dbFetch('/labs/' + id + '/status.json', { method: 'PUT', body: JSON.stringify(status) }, ADMIN_AUTH_KEY);
    if (!r.ok){ toast('مفيش نت — ما اتحفظش'); return; }
  }
  const c = readLabs(); if (c[id]) { c[id].status = status; writeLabs(c); }
  const d = readDir(); if (d[id]) { d[id].status = status; writeDir(); }
  paintAdminDir(); loadLabs(); renderTiles();
  toast(status === 'approved' ? 'تمت الموافقة' : 'تم الرفض');
}

async function deleteLab(id){
  if (CONNECTED){
    const r = await dbFetch('/labs/' + id + '.json', { method: 'DELETE' }, ADMIN_AUTH_KEY);
    if (!r.ok){ toast('مفيش نت — ما اتحذفش'); return; }
  }
  const c = readLabs(); delete c[id]; writeLabs(c);
  const d = readDir(); delete d[id]; writeDir();
  paintAdminDir(); loadLabs(); paint(); renderTiles();
}

/* إشعار للمعمل لما يفتح الموقع */
async function checkLabNotice(){
  if (!session()) return;
  await refreshMyLab();
  const mine = myLab();
  if (!mine) return;
  const seen = localStorage.getItem('pricelist.dirseen');
  if (seen === mine.status) return;
  localStorage.setItem('pricelist.dirseen', mine.status);
  if (mine.status === 'approved') toast('تمت الموافقة على معملك — بقى ظاهر في دليل المعامل');
  else if (mine.status === 'rejected') toast('طلب انضمام معملك اترفض — تقدر تعدّل البيانات وتبعته تاني');
}
const RX = { endpoint: 'https://nile-rx.mido-robab.workers.dev' };   // Worker قراءة الروشتة (المفتاح على السيرفر)

/* ------------------------------------------------------------------
   اختصارات خط الدكاترة — بتتطبق على الأسماء اللي القارئ بيرجّعها.
   كل اختصار بيوصل لعيلة تحاليل موجودة فعلًا في الكتالوج (679 تحليل).
   لو العيلة فيها أكتر من تحليل مسعّر، الموقع بيسأل الفني يختار —
   مش بيختار لوحده أبدًا.
   ------------------------------------------------------------------ */
const RX_FAMILIES = {
  hemoglobin: ['HGB'],                                            // هيموجلوبين 40 (قرار أحمد: HB = HGB، وHb% تفضل بالكتالوج للطلب اليدوي)
  hbs:        ['HBSAG', 'HBSHEPAT2', 'HEPATITI5', 'HBSHEPATIT'],  // HBs Ag x3 / HBs Ab
  hba1c:      ['HbA1C', 'GLYCOSYLAT'],
  t3:         ['Total T3', 'FREET3'],
  ft3:        ['FT3', 'T3FREEFT3'],
  t4:         ['Total T4', 'FREET4'],
  ft4:        ['FT4', 'T4FREEFT4'],
  toxo_igm:   ['TOXOPLAS4'],                                       // TOXOPLASMOSIS IgM
  toxo_igg:   ['TOXOPLAS3'],                                       // TOXOPLASMOSIS IgG
  bloodgroup: ['BLOODGROUP', 'BLOODGRO2', 'BLOODGRO3'],
  widal:      ['WIDALLTEST', 'Direct Agglutination test for Widal']
};
const RX_ALIAS = {
  hb: 'hemoglobin', hgb: 'hemoglobin', hemoglobin: 'hemoglobin', haemoglobin: 'hemoglobin',
  hb1c: 'hemoglobin', hbic: 'hemoglobin', hblc: 'hemoglobin',
  hbs: 'hbs', hbsag: 'hbs', hbsab: 'hbs',
  hba1c: 'hba1c',
  t3: 't3', t4: 't4', ft3: 'ft3', ft4: 'ft4',
  tox: 'toxo', toxo: 'toxo', toxop: 'toxo', toxopl: 'toxo', toxopla: 'toxo', toxoplasm: 'toxo',
  toxpl: 'toxo', toxpla: 'toxo', toxplasm: 'toxo', toxplasma: 'toxo', toxoplasma: 'toxo', toxoplasmosis: 'toxo',
  bg: 'bloodgroup', abo: 'bloodgroup', rh: 'bloodgroup',
  widal: 'widal'
};
const RX_KEY = 'pricelist.rx.v1';
let rxItems = [], rxMiss = [], rxAsk = [], rxPhoto = '', rxBusy = false, rxManual = false;
let rxMode = 'read';   // 'read' = قراءة روشتة · 'price' = تسعير روشتة (نفس القراية، وغرض تاني)

function openRx(){
  $('#rx').hidden = false;
  document.body.style.overflow = 'hidden';
  $('#fabRx').hidden = true;
  if (location.hash !== '#/rx') history.replaceState(null, '', '#/rx');
  rxItems = []; rxMiss = []; rxPhoto = ''; rxBusy = false;
  /* لو خدمة القراية مربوطة، ابدأ بشاشة تصوير الروشتة. لو لأ، الاختيار اليدوي. */
  rxManual = !RX.endpoint;
  if (RX.endpoint) renderPick(''); else renderResults();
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
  $('#rxTitle').textContent = 'روشتة';
  const intro = el('div', 'rxintro');
  intro.appendChild(el('h3', '', 'الروشتة بالصورة — اقراها أو سعّرها'));
  intro.appendChild(el('p', '', 'نفس الصورة وغرضين مختلفين. القراية بالذكاء الاصطناعي مش مضمونة بالكامل مع خط الدكاترة — هتراجع الأسماء بنفسك قبل ما تعتمد.'));
  b.appendChild(intro);

  b.appendChild(rxSection('read', 'قراءة روشتة', 'بنطلّع أسماء التحاليل من الصورة، وتراجعها وتضيفها للطلب.'));
  b.appendChild(rxSection('price', 'تسعير روشتة', 'بنقرا الروشتة، ونسعّر كل تحليل نعرفه، ونديك الإجمالي — عرض سعر جاهز للنسخ أو الطباعة.'));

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

function rxSection(mode, title, desc){
  const card = el('div', 'rxsec' + (rxMode === mode ? ' on' : ''));
  card.appendChild(el('h3', '', title));
  card.appendChild(el('p', '', desc));
  const btn = el('button', 'primary', mode === 'read' ? 'صوّر الروشتة' : 'صوّر روشتة للسعر');
  btn.type = 'button';
  btn.addEventListener('click', () => { rxMode = mode; pickFile(); });
  card.appendChild(btn);
  return card;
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
  const go = el('button', 'primary', rxMode === 'price' ? 'سعّر التحاليل' : 'اقرا التحاليل');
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

  rxItems = []; rxMiss = []; rxAsk = [];
  res.names.forEach(n => {
    const m = rxMatch(n);
    if (m && m.ask) rxAsk.push({ name: n, opts: m.ask });
    else if (m) rxItems.push({ name: n, t: m.t, exact: m.exact });
    else rxMiss.push(n);
  });
  if (!rxItems.length && !rxMiss.length && !rxAsk.length){ renderFail({ empty: true }); return; }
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
  // اختصار من خط الدكاترة (HB, HBs, T3, Toxplasm…): بنترجمه لعيلة موجودة في الكتالوج.
  // بيتشيّك قبل المطابقة الحرفية، عشان «HB» متتقريش «Hb%» لوحدها من غير ما نسأل.
  const toks = q.split(' ');
  const fam = RX_ALIAS[toks[0]];
  if (fam){
    if (fam === 'toxo'){
      // توكسوبلازما: بنمشي على اللي مكتوب في الروشتة. «Toxplasm» لوحدها من غير فئة
      // = IgM (زي روشتة أحمد)، و«IgG» بتتحول لـIgG، ولو مكتوب الاتنين بنسأل.
      // «IgG/M» أو «IgM/IgG» = القارئ بيخمّن الفئة، مش مكتوبة — بنرجع للي أحمد قاله: IgM.
      const igmTok = toks.includes('igm') || toks.includes('m');
      const iggTok = toks.includes('igg') || toks.includes('iggm');
      const one = RX_FAMILIES[iggTok && !igmTok ? 'toxo_igg' : 'toxo_igm'][0];
      const t = CATALOG.tests.find(x => x.code === one);
      if (t) return { t: t, exact: false, alias: true };
    }
    // «Hb%» لو مكتوبة كده فعلًا على الورق تفضل Hb% (10) — الاختصار HB بس هو اللي بيروح لهيموجلوبين
    if (fam === 'hemoglobin' && /hb\s*%/i.test(name)){
      const hb2 = CATALOG.tests.find(t => t.code === 'HB2');
      if (hb2) return { t: hb2, exact: false, alias: true };
    }
    const opts = (RX_FAMILIES[fam] || []).map(c => CATALOG.tests.find(t => t.code === c)).filter(Boolean);
    if (opts.length === 1) return { t: opts[0], exact: false, alias: true };
    if (opts.length > 1) return { ask: opts, alias: true };
  }

  const exact = CATALOG.tests.find(t => norm(t.ar) === q || norm(t.en) === q || norm(t.code) === q);
  if (exact) return { t: exact, exact: true };

  const scored = CATALOG.tests.map(t => ({ t, s: score(t, q) })).filter(x => x.s < 99).sort((a, b) => a.s - b.s);
  if (!scored.length) return null;
  const best = scored.filter(x => x.s === scored[0].s);
  if (best.length > 1) return { ask: best.slice(0, 5).map(x => x.t) };
  return { t: scored[0].t, exact: false };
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
  $('#rxTitle').textContent = rxMode === 'price' ? 'تسعير روشتة' : 'قراءة روشتة';
  if (rxManual && !RX.endpoint){
    const note = el('div', 'soon');
    note.innerHTML = soonHtml('قراية صورة الروشتة هتشتغل قريب', 'دلوقتي اختار التحاليل بنفسك من البحث تحت، والسعر الإجمالي بيتحسب على طول.', 'قريبًا');
    b.appendChild(note);
  }
  const sum = el('div', 'rxsum');
  sum.appendChild(el('span', '', rxManual ? `${rxItems.length} تحليل في الطلب` : `لقينا ${rxItems.length + rxMiss.length + rxAsk.length} اسم`));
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

  if (rxAsk.length){
    const q = el('div', 'rxask');
    q.appendChild(el('h4', '', 'محتاجين تختار — القارئ مش متأكد من الاسم'));
    rxAsk.forEach((a, ai) => {
      const card = el('div', 'rx-ask');
      const nm = el('div', 'rx-name');
      nm.appendChild(document.createTextNode(`اتقرت «${a.name}»`));
      nm.appendChild(el('span', 'rx-flag chk', 'راجع الاسم'));
      card.appendChild(nm);
      card.appendChild(el('div', 'rx-sub', 'اختار التحليل الصح من الكتالوج — مفيش سعر لحد ما تختار.'));
      const opts = el('div', 'rxask-opts');
      a.opts.forEach(t => {
        const ob = document.createElement('button');
        ob.type = 'button';
        ob.appendChild(document.createTextNode(t.ar || t.en));
        ob.appendChild(el('span', '', `${t.code} · ${t.price ? t.price + ' ' + CATALOG.currency : 'السعر غير محدد'}`));
        ob.addEventListener('click', () => {
          if (!rxItems.some(i => i.t.code === t.code)) rxItems.push({ name: a.name, t: t, exact: true });
          rxAsk.splice(ai, 1);
          renderResults();
        });
        opts.appendChild(ob);
      });
      const skip = el('button', 'linkbtn', 'مش هي — سيبها');
      skip.type = 'button';
      skip.addEventListener('click', () => { rxMiss.push(a.name); rxAsk.splice(ai, 1); renderResults(); });
      opts.appendChild(skip);
      card.appendChild(opts);
      q.appendChild(card);
    });
    b.appendChild(q);
  }

  if (rxMiss.length){
    const m = el('div', 'rxmiss');
    m.appendChild(el('h4', '', 'مش موجود في القايمة — راجع الاسم'));
    m.appendChild(el('p', '', 'الأسماء دي اتقرت ومش لاقيينها في الـ679 تحليل. دوس على الاسم وهيدوّر عليه في الكتالوج — غالبًا مكتوبة بشكل تاني، مش إن التحليل مش موجود.'));
    const tags = el('div', 'tags');
    rxMiss.forEach(n => {
      const t = document.createElement('button');
      t.type = 'button';
      t.className = 'tag2';
      t.appendChild(document.createTextNode(n));
      t.appendChild(el('span', 'rx-flag chk', 'راجع الاسم'));
      t.addEventListener('click', () => { inp.value = n; find(); inp.focus(); });
      tags.appendChild(t);
    });
    m.appendChild(tags);
    b.appendChild(m);
  }


  const bar = el('div', 'rxbar');
  const tot = el('div', 'tot');
  tot.appendChild(el('b', '', `${rxTotal()} ${CATALOG.currency}`));
  tot.appendChild(el('small', '', `${rxItems.length} تحليل`));
  bar.appendChild(tot);
  const conf = el('button', 'primary', rxMode === 'price' ? 'عرض السعر' : 'تأكيد الطلب');
  conf.disabled = !rxItems.length;
  if (rxAsk.length) bar.appendChild(el('small', 'rxpend', `فيه ${rxAsk.length} اسم مستني اختيارك فوق`));
  conf.addEventListener('click', rxMode === 'price' ? renderQuote : renderDone);
  bar.appendChild(conf);
  b.appendChild(bar);
}

function renderQuote(){
  const items = rxItems.slice();
  const total = rxTotal();
  const left = rxAsk.map(a => a.name).concat(rxMiss);
  const b = rxHead();
  $('#rxTitle').textContent = 'تسعير روشتة';

  const box = el('div', 'rxdone rxquote');
  box.appendChild(el('h3', '', 'عرض سعر روشتة'));
  box.appendChild(el('p', '', `${items.length} تحليل · ${new Date().toLocaleDateString('ar-EG')}`));

  const list = el('div', 'rxlist');
  items.forEach(it => {
    const r = el('div', 'rx-row');
    const m = el('div', 'rx-main');
    const nm = el('div', 'rx-name');
    nm.appendChild(document.createTextNode(it.t.ar || it.t.en));
    nm.appendChild(el('span', 'rx-code', it.t.code || ''));
    m.appendChild(nm);
    m.appendChild(el('div', 'rx-sub', it.t.price ? `${it.t.price} ${CATALOG.currency}` : 'السعر غير محدد'));
    r.appendChild(m);
    list.appendChild(r);
  });
  box.appendChild(list);

  if (left.length){
    const m = el('div', 'rxmiss');
    m.appendChild(el('h4', '', 'في الروشتة ومش مسعّر'));
    m.appendChild(el('p', '', 'الأسماء دي اتقرت ومش لاقيينها بسعر في القايمة — راجعها قبل ما تبعته للعميل.'));
    const tags = el('div', 'tags');
    left.forEach(n => tags.appendChild(el('span', 'tag2', n)));
    m.appendChild(tags);
    box.appendChild(m);
  }

  const totRow = el('div', 'rxquotetot');
  totRow.appendChild(el('span', '', 'الإجمالي'));
  totRow.appendChild(el('b', '', `${total} ${CATALOG.currency}`));
  box.appendChild(totRow);
  box.appendChild(el('p', 'note', 'الأسعار من آخر تحديث لقايمة الرابطة — راجعها مع المعمل قبل الاعتماد.'));

  const row = el('div', 'rxbtns');
  const cp = el('button', 'ghost', 'انسخ عرض السعر');
  cp.addEventListener('click', () => {
    const txt = items.map(it => `- ${it.t.ar || it.t.en} — ${it.t.price ? it.t.price + ' ' + CATALOG.currency : 'السعر غير محدد'}`).join('\n')
      + (left.length ? `\n\nمش مسعّر: ${left.join('، ')}` : '')
      + `\n\nالإجمالي: ${total} ${CATALOG.currency}`;
    if (navigator.clipboard) navigator.clipboard.writeText(txt).catch(() => {});
    cp.textContent = 'اتنسخ ✓';
  });
  const wa = el('button', 'primary', 'ابعت على واتساب');
  wa.addEventListener('click', () => {
    const lines = ['عرض سعر روشتة — رابطة معامل أبو حمص'];
    items.forEach(it => lines.push('• ' + (it.t.ar || it.t.en) + ' — ' + (it.t.price ? it.t.price + ' ' + CATALOG.currency : 'السعر غير محدد')));
    if (left.length) lines.push('مش مسعّر: ' + left.join('، '));
    lines.push('');
    lines.push('الإجمالي: ' + total + ' ' + CATALOG.currency);
    const txt = lines.join('\n');
    if (navigator.share){
      navigator.share({ title: 'عرض سعر روشتة', text: txt }).catch(() => {});
    } else {
      window.open('https://wa.me/?text=' + encodeURIComponent(txt), '_blank');
    }
  });
  const pr = el('button', 'ghost', 'طباعة');
  pr.addEventListener('click', () => window.print());
  const done = el('button', 'ghost', 'خلصت');
  done.addEventListener('click', () => { closeRx(); });
  row.appendChild(wa); row.appendChild(cp); row.appendChild(pr); row.appendChild(done);
  box.appendChild(row);
  b.appendChild(box);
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
