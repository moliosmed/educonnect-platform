# EduConnect — منصة الدروس الخصوصية عن بعد

**الكود المصدري:** https://github.com/moliosmed/educonnect-platform

مشروع ويب كامل (Full-stack) مبني من الـ PDF: **Software Project Proposal & Roadmap — EduConnect**.
المنصة تربط المدرّسين والطلبة لحجز جلسات دروس واستشارات عن بعد (بدون أي حضور مادي)، مع منع الحجز المزدوج وصلاحيات حسب الدور.

## التقنيات
- **Frontend:** React 19 + Vite + React Router (واجهة متجاوبة).
- **Backend:** Node.js + Express 4 + REST API + JWT + bcrypt + Zod.
- **قاعدة البيانات:** PostgreSQL. محلياً يستعمل `PGlite` (محرك PostgreSQL حقيقي داخل WASM) لتشتغل بدون أي تثبيت. مع `DATABASE_URL` ينتقل تلقائياً لخادم PostgreSQL حقيقي (`pg`).
- **الاختبارات:** `node:test` — تغطي التسجيل، الدخول، الصلاحيات، منع الحجز المزدوج، ودورة الحجز كاملة.

## التشغيل السريع
```bash
cd C:\Users\FTRTTSPWBF\educonnect-platform
npm install && npm install --prefix server && npm install --prefix client
npm run seed          # بيانات تجريبية (اختياري)
npm run dev           # API على :4000 و الواجهة على :5173
```
افتح `http://localhost:5173`.

> عند أول تشغيل، الـ API يضيف البيانات التجريبية تلقائياً إذا كانت قاعدة البيانات فارغة. لتعطيل ذلك: `AUTO_SEED=false`.

### حسابات تجريبية
| الدور | البريد | كلمة المرور |
|---|---|---|
| مدرّس | `youssef@educonnect.ma` | `Demo1234!` |
| مدرّس | `aicha@educonnect.ma` | `Demo1234!` |
| طالب | `salma@educonnect.ma` | `Demo1234!` |

## استعمال PostgreSQL حقيقي (اختياري)
```bash
docker compose up -d
# ثم أنشئ server/.env أو .env في جذر المشروع:
DATABASE_URL=postgres://educonnect:educonnect@localhost:5432/educonnect
JWT_SECRET=change-this-secret-in-production
npm run seed
```
الـ `docker-compose.yml` موجود في جذر المشروع. بدون `DATABASE_URL` لا حاجة لـ Docker إطلاقاً.

## الأوامر
| الأمر | الغرض |
|---|---|
| `npm run dev` | تشغيل الـ API + الواجهة معاً (إعادة تحميل تلقائية) |
| `npm run build` | بناء نسخة الإنتاج للواجهة في `client/dist` |
| `npm test` | تشغيل اختبارات الـ API |
| `npm run seed` | إدخال بيانات تجريبية (مرة واحدة فقط) |
| `npm start` | تشغيل الـ API فقط |

## بنية المجلدات
```
educonnect-platform/
├── client/          # React + Vite
│   └── src/{components,pages}
├── server/          # Express API
│   ├── config/      # قاعدة البيانات، تهيئة الـ schema، البيئة
│   ├── controllers/ # منطق الأعمال
│   ├── middleware/  # المصادقة والصلاحيات
│   ├── models/      # schema.sql
│   ├── routes/      # مسارات REST
│   └── utils/       # validation / errors / serialization
├── tests/           # اختبارات التكامل
├── docker-compose.yml
└── .env.example
```

## الـ API
| الطريقة | المسار | الصلاحية | الوظيفة |
|---|---|---|---|
| POST | `/api/auth/register` | عام | إنشاء حساب طالب/مدرّس |
| POST | `/api/auth/login` | عام | تسجيل الدخول وإرجاع JWT |
| GET | `/api/auth/me` | مسجّل | بيانات الحساب الحالي |
| GET | `/api/services?q=&category=&maxPrice=&tutorId=` | عام | تصفية وتصفح الخدمات |
| GET | `/api/services/:id` | عام | تفاصيل خدمة |
| POST | `/api/services` | مدرّس | نشر خدمة جديدة |
| DELETE | `/api/services/:id` | المالك | حذف خدمة |
| GET | `/api/availability/:tutorId?date=` | عام | الساعات المتاحة (مع حالة الحجز) |
| POST | `/api/availability` | مدرّس | إضافة ساعات متاحة |
| DELETE | `/api/availability/:id` | المالك | حذف ساعة |
| POST | `/api/bookings` | طالب | طلب حجز مع فحص التعارض |
| GET | `/api/bookings?status=` | مسجّل | حجوزاتي (حسب الدور) |
| PATCH | `/api/bookings/:id` | مدرّس | تأكيد/إلغاء + رابط الاجتماع |
| DELETE | `/api/bookings/:id` | طالب | إلغاء الحجز |

## منع الحجز المزدوج
يتم على مستويين:
1. فحص داخل transaction قبل الإدراج، مع خطأ `409` واضح.
2. **Unique partial index** في قاعدة البيانات:
   ```sql
   CREATE UNIQUE INDEX bookings_no_double_booking ON bookings (tutor_id, date, time_slot)
   WHERE status IN ('pending', 'confirmed');
   ```
   حتى لو وصل طلبان في نفس اللحظة، قاعدة البيانات ترفض الثاني.

## النشر (Production)
**رابط تجريبي مباشر:** https://educonnect-platform-jet.vercel.app

تم تجهيز ملفات النشر مسبقاً:
- `vercel.json` + `api/[...path].js` → الواجهة static والـ API كـ serverless function على Vercel. تم التحقق بـ `vercel build` محلياً.
- `railway.json` → بديل لنشر الـ API كخدمة دائمة مع PostgreSQL.
- `.github/workflows/ci.yml` → اختبارات + بناء عند كل push.
- `.env.production.example` → المتغيرات المطلوبة.

**النشر الحالي:** المشروع منشور على Vercel ويتصل بقاعدة **Neon PostgreSQL دائمة** عبر `DATABASE_URL` (تم التحقق من بقاء البيانات بعد إعادة التسجيل). `AUTO_SEED=false` في الإنتاج، وتم إدخال البيانات التجريبية مرة واحدة يدوياً.

## الملاحظات
- كلمات المرور مخزّنة كـ bcrypt hash، والجلسات عبر JWT (7 أيام).
- المدخلات مُتحقّق منها بـ Zod على السيرفر، والأخطاء موحّدة.
- الواجهة تتواصل مع `/api` عبر Vite proxy، ويمكن تغييرها بـ `VITE_API_URL` للإنتاج.
