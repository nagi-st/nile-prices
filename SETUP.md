# تشغيل الموقع على سيرفر حقيقي (Firebase مجاني)

الموقع ثابت على GitHub Pages، والباك-إند على Firebase (خطة Spark المجانية، بدون كارت).

## 1) مشروع Firebase
- مشروع واحد اسمه `nile-prices` على حساب mido.robab@gmail.com.
- **Realtime Database** مفعّلة (المنطقة europe-west1)، و**Authentication** فيه
  مزوّد **Email/Password** (لحسابات المعامل والإدارة) و**Anonymous** (احتياطي للشكاوى).
- حساب الإدارة: `mido.robab@gmail.com` — الباسورد في الـvault عند أحمد، مش في الريبو.
- العقدة `admins/<UID بتاع حساب الإدارة> = true` هي اللي بتخلي الحساب ده أدمن.

## 2) قواعد الأمان
الملف `database.rules.json` هو المصدر. تنشره من الكونسول:
Realtime Database → Rules → الصق الملف → Publish.

الملخص:
- `prices`: قراءة للجميع، كتابة للأدمن بس.
- `labs`: الزائر يقدر يقرا المعامل **الموافق عليها** بس (query على status=approved)؛
  المعمل يقدر يكتب سجله هو، وبس، ومن غير ما يوافق على نفسه (status بيفضل pending لحد الأدمن).
- `labEmails`: بريد المعمل — الأدمن وصاحب الحساب بس.
- `complaints`: إنشاء لأي مستخدم مسجّل، وقراءة للأدمن بس.
- `admins`: قراءة للمسجّلين، كتابة ممنوعة من الموقع (بتتعدل من الكونسول).

## 3) ربط الموقع
في أول `app.js`:
```js
const BACKEND = {
  dbUrl: 'https://<project>-default-rtdb.europe-west1.firebasedatabase.app',
  apiKey: '<Firebase Web API key>',
  pricesUrl: '',
  adminEmail: 'mido.robab@gmail.com'
};
```
مفتاح الويب (apiKey) مش سر — هو معرّف المشروع، والحماية بتيجي من القواعد.

## 4) قارئ الروشتة (اختياري، Cloudflare Worker مجاني)
```bash
npx wrangler login
npx wrangler deploy rx-worker.js --name nile-rx --compatibility-date 2026-12-01
npx wrangler secret put GEMINI_KEY --name nile-rx    # مفتاح Google AI Studio — بيتخزن على السيرفر بس
```
وبعدين في `app.js`: `const RX = { endpoint: 'https://nile-rx.<account>.workers.dev' };`
لو `endpoint` فاضي، الشاشة بتفضل على الاختيار اليدوي (ومش بتدّعي إنها قرأت حاجة).

## 5) النشر
ارفع الملفات على فرع `main` في `nagi-st/nile-prices`، **وارفع رقم `VERSION` في `sw.js`**
عشان المتصفحات اللي فتحت الموقع قبل كده تسحب النسخة الجديدة.

## 6) التغييرات من لوحة التحكم
- الدخول: `#/admin` → بريد الإدارة + الباسورد.
- «حفظ» بيكتب في `prices/tests` على السيرفر، فأي جهاز بيفتح الموقع بيشوف السعر الجديد.
- «الموافقات» فيها حسابات المعامل (موافقة/رفض) ودليل المعامل.
