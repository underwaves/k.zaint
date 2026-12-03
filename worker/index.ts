import { Hono, type Context } from 'hono';
import { DEFAULT_SITE_CONFIG } from '../src/config/site.config';
import {
  ensureSchemaAndBootstrap,
  getSiteConfig,
  loadMediaFromD1,
  saveSiteConfig,
  storeMediaInD1,
} from './db';
import {
  ADMIN_COOKIE,
  buildClearCookie,
  buildSessionCookie,
  checkRateLimit,
  createAdminSession,
  detectAllowedMediaMime,
  generateRandomHex,
  getAdminSession,
  getClientIp,
  hashPassword,
  MAX_PASSWORD_LENGTH,
  sha256Hex,
  verifyOriginAndCsrf,
  verifyPassword,
  verifyPasswordConstantTime,
  type AdminSessionInfo,
} from './security';

const app = new Hono<{ Bindings: Env }>();

function isHttpsRequest(url: string): boolean {
  return url.startsWith('https://');
}

// Security headers & observability structured logging
app.use('*', async (c, next) => {
  await next();
  const res = c.res;
  const headers = new Headers(res.headers);
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  if (!headers.has('X-Frame-Options')) {
    headers.set('X-Frame-Options', 'SAMEORIGIN');
  }
  headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');

  if (!headers.has('Content-Security-Policy')) {
    headers.set(
      'Content-Security-Policy',
      "default-src 'self'; script-src 'self' https://www.youtube.com https://s.ytimg.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' https: data: blob:; media-src 'self' https: blob:; frame-src 'self' https://www.youtube.com https://www.youtube-nocookie.com; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'self'; form-action 'self'"
    );
  }

  if (isHttpsRequest(c.req.url)) {
    headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }

  if (c.req.path.startsWith('/api/admin')) {
    headers.set('Cache-Control', 'private, no-store, max-age=0');
  }

  c.res = new Response(res.body, {
    status: res.status,
    statusText: res.statusText,
    headers,
  });
});

app.onError((err, c) => {
  console.error(
    JSON.stringify({
      message: 'unhandled_worker_error',
      path: c.req.path,
      method: c.req.method,
      error: err instanceof Error ? err.message : String(err),
    })
  );
  if (c.req.path.startsWith('/api/')) {
    return c.json({ error: 'เกิดข้อผิดพลาดภายในระบบ กรุณาลองใหม่อีกครั้ง' }, 500);
  }
  return c.text('Internal Server Error', 500);
});

async function requireAdmin(
  c: Context<{ Bindings: Env }>,
  requireCsrf = false
): Promise<{ session: AdminSessionInfo } | { response: Response }> {
  const session = await getAdminSession(c);
  if (!session) {
    return { response: c.json({ error: 'กรุณาเข้าสู่ระบบผู้ดูแลร้านก่อน' }, 401) };
  }
  if (requireCsrf) {
    const ok = await verifyOriginAndCsrf(c, session.csrfToken);
    if (!ok) {
      return { response: c.json({ error: 'คำขอไม่ผ่านการตรวจสอบความปลอดภัย (CSRF)' }, 403) };
    }
  }
  return { session };
}

// Public Config API
app.get('/api/config', async (c) => {
  await ensureSchemaAndBootstrap(c.env);
  const config = await getSiteConfig(c.env.DB);
  return c.json(
    { config },
    200,
    {
      'Cache-Control': 'no-cache',
    }
  );
});

// Serve uploaded media from D1
app.get('/media/:key', async (c) => {
  const key = c.req.param('key').trim();
  if (!/^[a-zA-Z0-9._-]{3,100}$/.test(key)) {
    return c.notFound();
  }

  await ensureSchemaAndBootstrap(c.env);
  const media = await loadMediaFromD1(c.env.DB, key);
  if (!media) {
    return c.notFound();
  }

  const etag = `"${media.sha256.slice(0, 32)}"`;
  if (c.req.header('if-none-match') === etag) {
    return new Response(null, { status: 304, headers: { ETag: etag } });
  }

  const ab = new ArrayBuffer(media.bytes.byteLength);
  new Uint8Array(ab).set(media.bytes);

  return new Response(ab, {
    status: 200,
    headers: {
      'Content-Type': media.contentType,
      'Content-Length': String(media.bytes.byteLength),
      'Content-Disposition': 'inline',
      'Content-Security-Policy': "default-src 'none'; sandbox",
      ETag: etag,
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  });
});

// Admin Session Check
app.get('/api/admin/me', async (c) => {
  const { hasAdmin } = await ensureSchemaAndBootstrap(c.env);
  const session = await getAdminSession(c);
  if (!session) {
    return c.json({ authenticated: false, admin: null, csrfToken: null, hasAdmin });
  }
  const admin = await c.env.DB.prepare('SELECT id, username FROM admin_users WHERE id = ?')
    .bind(session.userId)
    .first<{ id: number; username: string }>();
  if (!admin) {
    return c.json({ authenticated: false, admin: null, csrfToken: null, hasAdmin });
  }
  return c.json({
    authenticated: true,
    admin,
    csrfToken: session.csrfToken,
    hasAdmin: true,
  });
});

// Admin Login
app.post('/api/admin/login', async (c) => {
  const { hasAdmin } = await ensureSchemaAndBootstrap(c.env);
  if (!(await verifyOriginAndCsrf(c))) {
    return c.json({ error: 'คำขอไม่ผ่านการตรวจสอบแหล่งที่มา' }, 403);
  }

  if (!hasAdmin) {
    return c.json(
      {
        error:
          'ยังไม่ได้ตั้งค่ารหัสผ่านเริ่มต้น กรุณาตั้งค่า ADMIN_BOOTSTRAP_PASSWORD ใน .dev.vars หรือผ่านคำสั่ง wrangler secret put ADMIN_BOOTSTRAP_PASSWORD',
      },
      503
    );
  }

  const ip = getClientIp(c);
  const rl = await checkRateLimit(c.env.DB, `admin_login:${ip}`, 10, 900);
  if (!rl.allowed) {
    return c.json({ error: 'พยายามเข้าสู่ระบบหลายครั้งเกินไป กรุณารอ 15 นาที' }, 429);
  }

  const body = await c.req
    .json<{ username?: string; password?: string }>()
    .catch(() => ({} as { username?: string; password?: string }));
  const username = (body.username || '').trim().slice(0, 64);
  const password = body.password || '';

  if (username) {
    const userRl = await checkRateLimit(
      c.env.DB,
      `admin_login_user:${username.toLowerCase()}`,
      10,
      900
    );
    if (!userRl.allowed) {
      return c.json({ error: 'พยายามเข้าสู่ระบบหลายครั้งเกินไป กรุณารอ 15 นาที' }, 429);
    }
  }

  const user = await c.env.DB.prepare(
    'SELECT id, username, password_hash FROM admin_users WHERE username = ?'
  )
    .bind(username)
    .first<{ id: number; username: string; password_hash: string }>();

  const valid = await verifyPasswordConstantTime(password, user?.password_hash);
  if (!user || !valid) {
    return c.json({ error: 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง' }, 401);
  }

  const { sessionId, csrfToken, maxAgeSeconds } = await createAdminSession(c.env.DB, user.id);
  c.header(
    'Set-Cookie',
    buildSessionCookie(ADMIN_COOKIE, sessionId, maxAgeSeconds, isHttpsRequest(c.req.url))
  );

  console.log(
    JSON.stringify({ message: 'admin_login_success', adminId: user.id, username: user.username })
  );

  return c.json({
    authenticated: true,
    admin: { id: user.id, username: user.username },
    csrfToken,
  });
});

// Admin Logout
app.post('/api/admin/logout', async (c) => {
  const session = await getAdminSession(c);
  if (session) {
    const ok = await verifyOriginAndCsrf(c, session.csrfToken);
    if (!ok) {
      return c.json({ error: 'CSRF token ไม่ถูกต้อง' }, 403);
    }
    await c.env.DB.prepare('DELETE FROM sessions WHERE id = ?').bind(session.sessionId).run();
  }
  c.header('Set-Cookie', buildClearCookie(ADMIN_COOKIE, isHttpsRequest(c.req.url)));
  return c.json({ ok: true });
});

// Admin Update Site Config
app.put('/api/admin/config', async (c) => {
  const auth = await requireAdmin(c, true);
  if ('response' in auth) return auth.response;

  const contentLength = Number(c.req.header('content-length') || '0');
  if (Number.isFinite(contentLength) && contentLength > 200_000) {
    return c.json({ error: 'ขนาดข้อมูลการตั้งค่าใหญ่เกินไป' }, 413);
  }

  const body = await c.req.json<{ config?: unknown }>().catch(() => ({ config: null }));
  if (!body.config) {
    return c.json({ error: 'ข้อมูลการตั้งค่าไม่ถูกต้อง' }, 400);
  }

  const saved = await saveSiteConfig(c.env.DB, body.config);
  console.log(
    JSON.stringify({ message: 'admin_config_updated', adminUserId: auth.session.userId })
  );
  return c.json({ ok: true, config: saved });
});

// Admin Reset Config to Default
app.post('/api/admin/config/reset', async (c) => {
  const auth = await requireAdmin(c, true);
  if ('response' in auth) return auth.response;

  const saved = await saveSiteConfig(c.env.DB, DEFAULT_SITE_CONFIG);
  return c.json({ ok: true, config: saved });
});

// Admin Upload Media (QR Code, Banner, Logo, BGM Audio)
app.post('/api/admin/upload', async (c) => {
  const auth = await requireAdmin(c, true);
  if ('response' in auth) return auth.response;

  const ip = getClientIp(c);
  const rl = await checkRateLimit(c.env.DB, `admin_upload:${ip}`, 30, 900);
  if (!rl.allowed) {
    return c.json({ error: 'อัปโหลดไฟล์ถี่เกินไป กรุณารอสักครู่แล้วลองใหม่' }, 429);
  }

  const formData = await c.req.formData().catch(() => null);
  if (!formData) {
    return c.json({ error: 'รูปแบบข้อมูลอัปโหลดไม่ถูกต้อง' }, 400);
  }

  const file = formData.get('file');
  const kindRaw = String(formData.get('kind') || 'image');
  const kind: 'image' | 'audio' = kindRaw === 'audio' ? 'audio' : 'image';

  if (!(file instanceof File)) {
    return c.json({ error: 'ไม่พบไฟล์ที่ต้องการอัปโหลด' }, 400);
  }

  const maxBytes = kind === 'audio' ? 4 * 1024 * 1024 : 2.5 * 1024 * 1024;
  if (file.size <= 0 || file.size > maxBytes) {
    return c.json(
      {
        error:
          kind === 'audio'
            ? 'ไฟล์เสียงต้องมีขนาดไม่เกิน 4 MB'
            : 'รูปภาพต้องมีขนาดไม่เกิน 2.5 MB',
      },
      400
    );
  }

  const arrayBuf = await file.arrayBuffer();
  const bytes = new Uint8Array(arrayBuf);
  const detectedMime = detectAllowedMediaMime(bytes, kind);
  if (!detectedMime) {
    return c.json(
      {
        error:
          kind === 'audio'
            ? 'รองรับเฉพาะไฟล์เสียง MP3, WAV หรือ OGG เท่านั้น'
            : 'รองรับเฉพาะไฟล์รูปภาพ PNG, JPG, WEBP หรือ GIF เท่านั้น',
      },
      400
    );
  }

  const extMap: Record<string, string> = {
    'image/png': 'png',
    'image/jpeg': 'jpg',
    'image/webp': 'webp',
    'image/gif': 'gif',
    'audio/mpeg': 'mp3',
    'audio/wav': 'wav',
    'audio/ogg': 'ogg',
  };
  const ext = extMap[detectedMime] || 'bin';
  const digest = await sha256Hex(arrayBuf);
  const key = `${kind}-${Date.now()}-${generateRandomHex(6)}.${ext}`;

  await storeMediaInD1(c.env.DB, key, detectedMime, bytes, digest);

  return c.json({
    ok: true,
    url: `/media/${key}`,
    contentType: detectedMime,
    size: bytes.byteLength,
  });
});

// Admin Change Username / Password
app.post('/api/admin/change-credentials', async (c) => {
  const auth = await requireAdmin(c, true);
  if ('response' in auth) return auth.response;

  const ip = getClientIp(c);
  const rl = await checkRateLimit(c.env.DB, `admin_chcred:${ip}`, 8, 900);
  if (!rl.allowed) {
    return c.json({ error: 'ลองแก้ไขข้อมูลหลายครั้งเกินไป กรุณารอ 15 นาที' }, 429);
  }

  const body = await c.req
    .json<{ currentPassword?: string; newUsername?: string; newPassword?: string }>()
    .catch(
      () => ({} as { currentPassword?: string; newUsername?: string; newPassword?: string })
    );

  const currentPassword = body.currentPassword || '';
  const newUsername = (body.newUsername || '').trim().slice(0, 64);
  const newPassword = (body.newPassword || '').trim();

  const admin = await c.env.DB.prepare(
    'SELECT id, username, password_hash FROM admin_users WHERE id = ?'
  )
    .bind(auth.session.userId)
    .first<{ id: number; username: string; password_hash: string }>();

  if (!admin) {
    return c.json({ error: 'ไม่พบบัญชีผู้ดูแล' }, 404);
  }

  const validCurrent = await verifyPassword(currentPassword, admin.password_hash);
  if (!validCurrent) {
    return c.json({ error: 'รหัสผ่านปัจจุบันไม่ถูกต้อง' }, 400);
  }

  const targetUsername = newUsername || admin.username;
  if (!/^[a-zA-Z0-9._-]{3,64}$/.test(targetUsername)) {
    return c.json(
      { error: 'ชื่อผู้ใช้ต้องยาว 3–64 ตัวอักษร และใช้ได้เฉพาะ a-z, A-Z, 0-9, ., _, -' },
      400
    );
  }

  let targetHash = admin.password_hash;
  if (newPassword) {
    if (newPassword.length < 8 || newPassword.length > MAX_PASSWORD_LENGTH) {
      return c.json({ error: 'รหัสผ่านใหม่ต้องมีความยาว 8–128 ตัวอักษร' }, 400);
    }
    targetHash = await hashPassword(newPassword);
  }

  await c.env.DB.prepare(
    'UPDATE admin_users SET username = ?, password_hash = ?, updated_at = ? WHERE id = ?'
  )
    .bind(targetUsername, targetHash, new Date().toISOString(), admin.id)
    .run();

  // เพิกถอนเซสชันอื่นทั้งหมดของบัญชีนี้ทันทีเมื่อเปลี่ยนรหัสผ่านหรือชื่อผู้ใช้
  await c.env.DB.prepare('DELETE FROM sessions WHERE user_id = ? AND id != ?')
    .bind(admin.id, auth.session.sessionId)
    .run();

  return c.json({
    ok: true,
    admin: { id: admin.id, username: targetUsername },
  });
});

app.all('/api/*', (c) => c.json({ error: 'ไม่พบเส้นทาง API ที่ร้องขอ' }, 404));

// Fallback สำหรับ SPA assets บน Cloudflare Workers
app.all('*', async (c) => {
  if (c.env.ASSETS) {
    return c.env.ASSETS.fetch(c.req.raw);
  }
  return c.notFound();
});

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    return app.fetch(request, env, ctx);
  },
} satisfies ExportedHandler<Env>;
