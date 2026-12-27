#!/usr/bin/env python3
"""يبني catalog.json من تصدير البرنامج: tests-YYYY-MM-DD.csv
الاستخدام: python3 build_data.py tests-2026-12-27.csv
الأعمدة المتوقعة: code,nameEn,nameAr,category,department,sampleType,price,unit,normalRange,tatHours,status
عمود اختياري: discount (نسبة الخصم المسموح)
"""
import csv, json, sys, io, datetime, os

CAT_AR = {
    'hematology':'دم','chemistry':'كيمياء','hormones':'هرمونات','serology':'سيرولوجي',
    'urine & stool':'بول وبراز','coagulation':'تجلط','coagulation profile':'تجلط',
    'tumors markers':'أورام','tumor markers':'أورام','pregnancy tests':'حمل',
    'semen analysis':'سائل منوي','microbiology':'ميكروبيولوجي','immunology':'مناعة',
    'cardiac markers':'قلب','general':'عام','blood glucose':'سكر','lipids profile':'دهون',
    'kidney functions':'كلى','liver functions':'كبد','serodiagnosis':'سيرولوجي',
    'serum electrolytes':'أملاح','thyroid hormones':'غدة درقية','thyroid':'غدة درقية',
    'blood picture':'دم','virology':'فيروسات','hepatitis':'كبد وبائي','hepatitis markers':'كبد وبائي',
    'molecular / pcr':'جزيئي','urinalysis':'بول','csf':'سائل نخاعي','parasitology':'طفيليات',
}

def clean(s):
    return (s or '').strip().strip('"')

def main(path):
    raw = open(path, 'rb').read()
    txt = raw.decode('utf-8-sig', errors='replace')
    rows = list(csv.DictReader(io.StringIO(txt)))
    tests, seen = [], {}
    for r in rows:
        status = clean(r.get('status')).lower()
        if status and status not in ('active',):
            continue
        code = clean(r.get('code'))
        if not code:
            continue
        t = {
            'code': code,
            'en': clean(r.get('nameEn')),
            'ar': clean(r.get('nameAr')) or clean(r.get('nameEn')),
            'price': int(float(clean(r.get('price')) or 0)),
            'unit': clean(r.get('unit')),
            'sample': clean(r.get('sampleType')),
            'range': clean(r.get('normalRange')),
            'catEn': clean(r.get('category')) or clean(r.get('department')),
        }
        disc = clean(r.get('discount') or r.get('discountPct') or r.get('discountPercent') or '').replace('%', '').strip()
        if disc:
            try:
                t['discount'] = int(float(disc))
            except ValueError:
                pass
        t['cat'] = CAT_AR.get(t['catEn'].lower(), t['catEn'] or 'عام')
        key = (t['en'] or t['ar']).lower()
        # لو الاسم مكرر: نحتفظ باللي ليه سعر
        if key in seen:
            if t['price'] and not tests[seen[key]]['price']:
                tests[seen[key]] = t
            continue
        seen[key] = len(tests)
        tests.append(t)
    out = {
        'lab': {'name': 'رابطة معامل أبو حمص', 'nameEn': 'Abu Homs Labs Association',
                'phone': '', 'whatsapp': ''},
        'currency': 'ج.م',
        'updated': datetime.date.today().isoformat(),
        'tests': tests,
    }
    json.dump(out, open('catalog.json', 'w'), ensure_ascii=False, indent=1)
    priced = sum(1 for t in tests if t['price'] > 0)
    print(f'{len(rows)} صف في الملف → {len(tests)} تحليل بعد إزالة التكرار')
    print(f'فيهم سعر: {priced} · من غير سعر: {len(tests)-priced}')
    print(f'من غير وحدة: {sum(1 for t in tests if not t["unit"])} · من غير عينة: {sum(1 for t in tests if not t["sample"])} · من غير مدى: {sum(1 for t in tests if not t["range"])}')

if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else 'tests.csv')
