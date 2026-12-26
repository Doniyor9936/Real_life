// .env yaratadi: maxfiy kalit va administrator paroli tasodifiy tanlanadi. Mavjud .env ga tegmaydi.
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

if (existsSync('.env')) {
  console.log('.env allaqachon bor, o‘zgartirilmadi');
} else {
  const password = randomBytes(9).toString('base64url');
  const text = readFileSync('.env.example', 'utf8')
    .replace(/^JWT_SECRET=$/m, `JWT_SECRET=${randomBytes(32).toString('hex')}`)
    .replace(/^ADMIN_EMAIL=$/m, 'ADMIN_EMAIL=admin@example.uz')
    .replace(/^ADMIN_PASSWORD=$/m, `ADMIN_PASSWORD=${password}`);
  writeFileSync('.env', text, { mode: 0o600 });
  console.log(`.env yaratildi. Administrator: admin@example.uz, parol: ${password}`);
}
