# Onlayn test platformasi: backend

NestJS 12, TypeScript, PostgreSQL 16, TypeORM, Redis (BullMQ).

## Tuzilma

Har modul bir xil tartibda: `*.controller.ts` (yo'llar), `*.service.ts` (logika), `dto/` (kiruvchi ma'lumot),
`entities/` (jadvallar), `*.module.ts` (bog'lash).

```
src/
  config/          .env tekshiruvi va sozlamalar (ConfigModule)
  common/          guard, dekorator, filter, enum, konstanta va API matnlari
  database/        ulanish, migratsiyalar, seed
  auth/ tokens/    ro'yxatdan o'tish, OTP, JWT
  users/ groups/ subjects/
  tests/           test, savol, biriktirish
  attempts/        test ishlash, baholash, tekshirish, navbat va cron
  reports/         hisobot va CSV/XLSX/PDF eksport
  notifications/ telegram/ files/ audit/ health/
```

Sozlamalar `.env` da, standart qiymatlari `src/config/env.ts` da. API matnlari
`src/common/constants/messages.constants.ts`, ogohlantirishlar `src/notifications/notification.templates.ts` da.

## Ishga tushirish

Node.js 22.12+ va Docker kerak. Buyruqlarni birma-bir bajaring, xato chiqsa keyingisiga o'tmang.

```bash
npm install
npm run setup                 # .env yaratadi va administrator parolini ko'rsatadi
docker compose up -d --wait   # PostgreSQL (55432-port) va Redis (56379-port)
npm run build
npm run migration:run
npm run seed:admin
npm run start:dev
```

- API: http://localhost:3000/api
- Swagger: http://localhost:3000/docs (productionda o'chiq)

SMTP sozlanmagan bo'lsa, development rejimida tasdiqlash kodi server konsoliga chiqadi.

## Test ishlash tartibi (frontend uchun)

1. `GET /api/my/tests`: tayinlangan testlar va holati.
2. `POST /api/tests/:id/attempts`: boshlash. Uzilib qolsa, shu so'rov o'sha urinishni qaytaradi.
3. Taymer `deadlineAt - serverTime` farqidan hisoblanadi, qurilma soatidan emas.
4. `PUT /api/attempts/:id/answers`: har javobdan keyin avtosaqlash.
5. `POST /api/attempts/:id/violations`: tab almashtirish, nusxalash va hokazo.
6. `POST /api/attempts/:id/submit`: yakunlash va natija.

Savol matni va formulalar (LaTeX) bazada o'zgartirilmasdan saqlanadi. Frontend ularni
oddiy matn sifatida chiqarsin (React'da `dangerouslySetInnerHTML` ishlatmang), formulani KaTeX bilan chizsin.

## Qoidalar

- `ADMIN` hammasini ko'radi. `TEACHER` faqat o'z testlari va guruhlarini boshqaradi.
- Ko'p javobli savolda barcha to'g'ri variant tanlansagina ball beriladi.
- Ochiq savolda `acceptedAnswers` bo'sh bo'lsa, o'qituvchi qo'lda baholaydi.
- `scorePolicy`, `answersPolicy`, `solutionsPolicy`:
  - `AFTER_SUBMIT`: topshirgach. Javob va yechim uchun urinishlar ham tugagan bo'lishi kerak.
  - `AFTER_END`: test yopilgach (`endsAt` majburiy).
  - `MANUAL`: `POST /api/tests/:id/release` orqali.
- Boshlangan urinish savollar nusxasi bilan ishlaydi, keyingi tahrir unga ta'sir qilmaydi.
- Hisobotda har o'quvchining eng yaxshi, to'liq baholangan urinishi olinadi.

## Testlar

```bash
docker compose exec postgres createdb -U testuser test_platform_test
npm test
```

`.env` dagi baza ishlatilmaydi: `test_platform_test` bazasi har safar tozalanadi.

## Productionga chiqarish

- `NODE_ENV=production`, kuchli `JWT_SECRET`, `CORS_ORIGINS`, `SMTP_URL`.
- .env dagi `POSTGRES_PASSWORD` ni almashtiring (baza birinchi marta yaratilishidan oldin), HTTPS uchun oldiga nginx qo'ying va `TRUST_PROXY=1` qiling.
- `docker compose --profile full up -d --build`, so'ng `docker compose exec api npm run seed:admin`.
- SMS orqali kod: `src/notifications/channels/sms.service.ts` ga provayder ulanadi. Ungacha productionda telefon bilan ro'yxatdan o'tish ishlamaydi.
- Telegram-bot: `.env` dagi `TELEGRAM_*` ni to'ldiring va webhook o'rnating:

```bash
curl "https://api.telegram.org/bot<TOKEN>/setWebhook" \
  --data-urlencode "url=https://<domen>/api/telegram/webhook" \
  --data-urlencode "secret_token=<TELEGRAM_WEBHOOK_SECRET>"
```

## Sxemani o'zgartirish

Kerakli `*.entity.ts` ni tahrirlang, keyin:

```bash
npm run migration:generate -- src/database/migrations/Nomi
npm run build && npm run migration:run
```
