# ملاحظات كورس MiniRAG بالعربي

نسخة عربية تفاعلية من ملاحظات كورس MiniRAG، مع واجهة RTL والحفاظ على المصطلحات التقنية والأكواد كما هي.

## المحتوى

- 25 فصل لفيديوهات الكورس.
- مواضيع Advanced RAG إضافية.
- أدلة مرجعية و Production RAG Cheatsheet.
- بحث داخل العناوين والنص الكامل.
- دعم الوضع الفاتح والداكن.

## التشغيل المحلي

```bash
python -m http.server 8080
```

ثم افتح:

```text
http://localhost:8080
```

## النشر على Cloudflare Pages

هذا المشروع static فقط ولا يحتاج build.

إعدادات Cloudflare Pages:

- Framework preset: `None`
- Build command: اتركه فارغًا
- Build output directory: `/`
- Root directory: `/`

بعد ربط GitHub repo، أي push جديد على الفرع الرئيسي سيحدث الموقع تلقائيًا.

## الملفات المهمة

- `index.html`: هيكل التطبيق.
- `style.css`: التصميم و RTL.
- `script.js`: تحميل Markdown، البحث، التنقل، والثيم.
- `minirag_course_notes.md`: المحتوى العربي الكامل.

