/* قراءة صورة الروشتة — Cloudflare Worker (ملف واحد، مجاني)
   مفتاح Google AI Studio (Gemini) بيتخزن سر على السيرفر، وعمره ما بيوصل للمتصفح ولا للريبو.

   النشر:
     npx wrangler deploy rx-worker.js --name nile-rx --compatibility-date 2026-12-01
     npx wrangler secret put GEMINI_KEY --name nile-rx      # الصق المفتاح لما يطلبه
   وبعد النشر حط رابط الـWorker في app.js:  const RX = { endpoint: 'https://nile-rx.<account>.workers.dev' };
   (ALLOW_ORIGIN الافتراضي https://nagi-st.github.io — عدّله لو الدومين اتغيّر.)
*/

const MODEL = 'gemini-3.5-flash';   // موديل القراءة
const MAX_B64 = 4000000;          // ~3 MB صورة
const PER_IP_PER_DAY = 40;

const hits = new Map();           // حد بسيط لكل IP (بيتصفّر لو الـisolate اتعاد)

function cors(env){
  return {
    'Access-Control-Allow-Origin': env.ALLOW_ORIGIN || 'https://nagi-st.github.io',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Content-Type': 'application/json; charset=utf-8'
  };
}
function j(obj, status, env){
  return new Response(JSON.stringify(obj), { status: status || 200, headers: cors(env) });
}

const PROMPT = [
  'You read a photo of a medical lab prescription (handwritten or printed, usually Arabic and/or English).',
  'List every laboratory test name written on it, exactly as written, one per line.',
  'Keep abbreviations as they appear (CBC, HbA1c, TSH, Vit D, ALT...).',
  'Do not invent tests. Do not include patient names, dates, phone numbers, medications or diagnoses.',
  'Return JSON only, in this shape: {"tests": ["name1", "name2"]}'
].join(' ');

export default {
  async fetch(req, env){
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(env) });
    const u = new URL(req.url);
    if (req.method === 'GET' && u.pathname === '/models'){
      const r0 = await fetch('https://generativelanguage.googleapis.com/v1beta/models?key=' + env.GEMINI_KEY);
      const d0 = await r0.json().catch(() => null);
      const names = (d0 && d0.models || []).map(m => m.name).filter(Boolean);
      return j({ count: names.length, names: names }, 200, env);
    }
    if (req.method !== 'POST') return j({ error: 'method' }, 405, env);

    const ip = req.headers.get('cf-connecting-ip') || 'unknown';
    const day = new Date().toISOString().slice(0, 10);
    const key = ip + '|' + day;
    const n = hits.get(key) || 0;
    if (n >= PER_IP_PER_DAY) return j({ error: 'busy' }, 429, env);
    hits.set(key, n + 1);
    if (hits.size > 5000) hits.clear();

    let body = null;
    try { body = await req.json(); } catch (e) { return j({ error: 'json' }, 400, env); }
    const image = body && body.image;
    if (!image || typeof image !== 'string' || image.indexOf('data:image/') !== 0) return j({ error: 'image' }, 400, env);
    const comma = image.indexOf(',');
    const mime = image.slice(5, image.indexOf(';'));
    const b64 = image.slice(comma + 1);
    if (!b64 || b64.length > MAX_B64) return j({ error: 'large' }, 413, env);
    if (!env.GEMINI_KEY) return j({ error: 'nokey' }, 500, env);

    const payload = {
      contents: [{ role: 'user', parts: [
        { text: PROMPT },
        { inline_data: { mime_type: mime || 'image/jpeg', data: b64 } }
      ] }],
      generationConfig: { temperature: 0, responseMimeType: 'application/json' }
    };

    let r;
    try {
      r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + MODEL + ':generateContent?key=' + env.GEMINI_KEY, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
      });
    } catch (e) { return j({ error: 'upstream' }, 502, env); }

    if (!r.ok){
      if (r.status === 429) return j({ error: 'busy' }, 429, env);
      const body = await r.text().catch(() => '');
      return j({ error: 'upstream', status: r.status, detail: String(body).slice(0, 400) }, 502, env);
    }
    const d = await r.json().catch(() => null);
    const text = d && d.candidates && d.candidates[0] && d.candidates[0].content
      && d.candidates[0].content.parts && d.candidates[0].content.parts.map(p => p.text || '').join('');
    if (!text) return j({ error: 'empty', tests: [] }, 200, env);

    let tests = [];
    try {
      const m = String(text).match(/\{[\s\S]*\}/);
      const o = JSON.parse(m ? m[0] : text);
      tests = (o.tests || []).map(t => String(t).trim()).filter(Boolean).slice(0, 40);
    } catch (e) {
      tests = String(text).split('\n').map(t => t.replace(/^[-*\d.\s]+/, '').trim()).filter(Boolean).slice(0, 40);
    }
    return j({ tests: tests }, 200, env);
  }
};
