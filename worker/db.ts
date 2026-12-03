import {
  DEFAULT_SITE_CONFIG,
  type AccentTone,
  type BankAccountItem,
  type ContactChannelItem,
  type ContactPlatform,
  type RuleCategory,
  type RuleSubSection,
  type SiteConfig,
  type WalletFeeItem,
} from '../src/config/site.config';
import { hashPassword, sanitizeExternalUrl, sanitizeMediaOrExternalUrl } from './security';

const SITE_CONFIG_KEY = 'site_config_v1';
export const MEDIA_CHUNK_BYTES = 256 * 1024; // 256 KB ต่อแถวใน D1 (ปลอดภัยต่ำกว่าเพดาน 1 MB ของ D1)

export async function ensureSchemaAndBootstrap(env: Env): Promise<{ hasAdmin: boolean }> {
  await env.DB.batch([
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS site_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    )`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS admin_users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
      updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    )`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      csrf_token TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    )`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS rate_limits (
      key TEXT PRIMARY KEY,
      count INTEGER NOT NULL,
      reset_at INTEGER NOT NULL
    )`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS media_files (
      key TEXT PRIMARY KEY,
      content_type TEXT NOT NULL,
      total_size INTEGER NOT NULL,
      sha256 TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    )`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS media_chunks (
      file_key TEXT NOT NULL,
      chunk_index INTEGER NOT NULL,
      data BLOB NOT NULL,
      PRIMARY KEY (file_key, chunk_index)
    )`),
  ]);

  const countRow = await env.DB.prepare('SELECT COUNT(*) as cnt FROM admin_users').first<{
    cnt: number;
  }>();
  if ((countRow?.cnt ?? 0) > 0) {
    return { hasAdmin: true };
  }

  const bootstrapEnv = env as Env & {
    ADMIN_BOOTSTRAP_USERNAME?: string;
    ADMIN_BOOTSTRAP_PASSWORD?: string;
  };
  const username = (bootstrapEnv.ADMIN_BOOTSTRAP_USERNAME || 'admin').trim().slice(0, 64) || 'admin';
  const password = (bootstrapEnv.ADMIN_BOOTSTRAP_PASSWORD || '').trim();

  if (password.length >= 8) {
    const passwordHash = await hashPassword(password);
    await env.DB.prepare(
      'INSERT OR IGNORE INTO admin_users (username, password_hash) VALUES (?, ?)'
    )
      .bind(username, passwordHash)
      .run();
    return { hasAdmin: true };
  }

  return { hasAdmin: false };
}

function cleanText(val: unknown, fallback: string, maxLen: number): string {
  if (typeof val !== 'string') return fallback;
  const trimmed = val.trim().slice(0, maxLen);
  return trimmed;
}

function cleanNonEmptyText(val: unknown, fallback: string, maxLen: number): string {
  const cleaned = cleanText(val, fallback, maxLen);
  return cleaned || fallback;
}

const VALID_PLATFORMS = new Set<ContactPlatform>([
  'discord',
  'line',
  'facebook',
  'instagram',
  'other',
]);

export function sanitizeSiteConfig(raw: unknown): SiteConfig {
  const base = DEFAULT_SITE_CONFIG;
  if (!raw || typeof raw !== 'object') {
    return structuredClone(base);
  }
  const obj = raw as Partial<SiteConfig>;

  const rawStore = obj.store || ({} as Partial<SiteConfig['store']>);
  const store: SiteConfig['store'] = {
    bannerPrefix: cleanNonEmptyText(rawStore.bannerPrefix, base.store.bannerPrefix, 40),
    bannerTitle: cleanNonEmptyText(rawStore.bannerTitle, base.store.bannerTitle, 40),
    name: cleanNonEmptyText(rawStore.name, base.store.name, 60),
    announcementBadge: cleanNonEmptyText(
      rawStore.announcementBadge,
      base.store.announcementBadge,
      60
    ),
    description: cleanNonEmptyText(rawStore.description, base.store.description, 400),
    footerText: cleanNonEmptyText(rawStore.footerText, base.store.footerText, 140),
    bannerImageUrl: sanitizeMediaOrExternalUrl(rawStore.bannerImageUrl),
    logoImageUrl: sanitizeMediaOrExternalUrl(rawStore.logoImageUrl),
    bgmUrl: sanitizeMediaOrExternalUrl(rawStore.bgmUrl),
    discordShareUrl: sanitizeExternalUrl(rawStore.discordShareUrl) || base.store.discordShareUrl,
    discordShareSubtitle: cleanNonEmptyText(
      rawStore.discordShareSubtitle,
      base.store.discordShareSubtitle,
      60
    ),
  };

  const rawPayment = obj.payment || ({} as Partial<SiteConfig['payment']>);
  const rawAccounts = Array.isArray(rawPayment.accounts)
    ? rawPayment.accounts
    : base.payment.accounts;
  const accounts: BankAccountItem[] = rawAccounts.slice(0, 12).map((acc, idx) => {
    const tone: AccentTone = acc?.badgeColor === 'pink' ? 'pink' : 'blue';
    return {
      id: cleanNonEmptyText(acc?.id, `acc-${idx + 1}`, 40),
      enabled: acc?.enabled !== undefined ? Boolean(acc.enabled) : true,
      channelName: cleanNonEmptyText(acc?.channelName, 'บัญชีรับโอน', 80),
      accountNumber: cleanNonEmptyText(acc?.accountNumber, '-', 60),
      accountName: cleanText(acc?.accountName, '', 120),
      badgeColor: tone,
    };
  });

  const rawFees = Array.isArray(rawPayment.walletFees)
    ? rawPayment.walletFees
    : base.payment.walletFees;
  const walletFees: WalletFeeItem[] = rawFees.slice(0, 30).map((f, idx) => ({
    id: cleanNonEmptyText(f?.id, `fee-${idx + 1}`, 40),
    range: cleanNonEmptyText(f?.range, '-', 60),
    fee: cleanNonEmptyText(f?.fee, '0', 40),
  }));

  const rawTransferRules = Array.isArray(rawPayment.transferRules)
    ? rawPayment.transferRules
    : base.payment.transferRules;
  const transferRules = rawTransferRules
    .map((r) => cleanText(r, '', 300))
    .filter(Boolean)
    .slice(0, 20);

  const rawContacts = Array.isArray(obj.contacts) ? obj.contacts : base.contacts;
  const contacts: ContactChannelItem[] = rawContacts.slice(0, 12).map((ct, idx) => {
    const platform: ContactPlatform = VALID_PLATFORMS.has(ct?.platform as ContactPlatform)
      ? (ct.platform as ContactPlatform)
      : 'other';
    return {
      id: cleanNonEmptyText(ct?.id, `ct-${idx + 1}`, 40),
      platform,
      enabled: ct?.enabled !== undefined ? Boolean(ct.enabled) : true,
      label: cleanNonEmptyText(ct?.label, 'ช่องทางติดต่อ', 80),
      displayValue: cleanNonEmptyText(ct?.displayValue, '-', 120),
      url: sanitizeExternalUrl(ct?.url),
      buttonText: cleanNonEmptyText(ct?.buttonText, 'เปิดลิงก์', 50),
    };
  });

  const rawRules = Array.isArray(obj.rules) && obj.rules.length > 0 ? obj.rules : base.rules;
  const rules: RuleCategory[] = rawRules.slice(0, 12).map((cat, cIdx) => {
    const rawSections = Array.isArray(cat?.sections) ? cat.sections : [];
    const sections: RuleSubSection[] = rawSections.slice(0, 15).map((sec, sIdx) => ({
      id: cleanNonEmptyText(sec?.id, `sec-${cIdx + 1}-${sIdx + 1}`, 48),
      heading: cleanText(sec?.heading, '', 120),
      items: (Array.isArray(sec?.items) ? sec.items : [])
        .map((it) => cleanText(it, '', 500))
        .filter(Boolean)
        .slice(0, 40),
    }));
    const alerts = (Array.isArray(cat?.alerts) ? cat.alerts : [])
      .map((al) => cleanText(al, '', 500))
      .filter(Boolean)
      .slice(0, 10);

    return {
      id:
        cleanNonEmptyText(cat?.id, `rule-${cIdx + 1}`, 36)
          .replace(/[^a-zA-Z0-9_-]/g, '-')
          .slice(0, 36) || `rule-${cIdx + 1}`,
      pillLabel: cleanNonEmptyText(cat?.pillLabel, `หมวด ${cIdx + 1}`, 50),
      title: cleanNonEmptyText(cat?.title, `หมวดกฎที่ ${cIdx + 1}`, 120),
      defaultOpen: Boolean(cat?.defaultOpen),
      sections,
      alerts,
    };
  });

  return {
    store,
    payment: {
      accounts,
      qrImageUrl: sanitizeMediaOrExternalUrl(rawPayment.qrImageUrl),
      walletFees,
      transferRules,
    },
    contacts,
    rules,
  };
}

export async function getSiteConfig(db: D1Database): Promise<SiteConfig> {
  const row = await db
    .prepare('SELECT value FROM site_settings WHERE key = ?')
    .bind(SITE_CONFIG_KEY)
    .first<{ value: string }>();

  if (!row?.value) {
    return structuredClone(DEFAULT_SITE_CONFIG);
  }

  try {
    const parsed = JSON.parse(row.value) as unknown;
    return sanitizeSiteConfig(parsed);
  } catch {
    return structuredClone(DEFAULT_SITE_CONFIG);
  }
}

export async function saveSiteConfig(db: D1Database, input: unknown): Promise<SiteConfig> {
  const sanitized = sanitizeSiteConfig(input);
  const nowIso = new Date().toISOString();
  await db
    .prepare(
      'INSERT INTO site_settings (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at'
    )
    .bind(SITE_CONFIG_KEY, JSON.stringify(sanitized), nowIso)
    .run();
  return sanitized;
}

export async function storeMediaInD1(
  db: D1Database,
  key: string,
  contentType: string,
  bytes: Uint8Array,
  sha256: string
): Promise<void> {
  const statements: D1PreparedStatement[] = [
    db.prepare('DELETE FROM media_chunks WHERE file_key = ?').bind(key),
    db
      .prepare(
        'INSERT OR REPLACE INTO media_files (key, content_type, total_size, sha256, created_at) VALUES (?, ?, ?, ?, ?)'
      )
      .bind(key, contentType, bytes.byteLength, sha256, new Date().toISOString()),
  ];

  let chunkIdx = 0;
  for (let offset = 0; offset < bytes.byteLength; offset += MEDIA_CHUNK_BYTES) {
    const slice = bytes.slice(offset, Math.min(offset + MEDIA_CHUNK_BYTES, bytes.byteLength));
    statements.push(
      db
        .prepare('INSERT INTO media_chunks (file_key, chunk_index, data) VALUES (?, ?, ?)')
        .bind(key, chunkIdx, slice.buffer)
    );
    chunkIdx++;
  }

  await db.batch(statements);
}

export async function loadMediaFromD1(
  db: D1Database,
  key: string
): Promise<{ contentType: string; bytes: Uint8Array; sha256: string } | null> {
  const meta = await db
    .prepare('SELECT content_type, total_size, sha256 FROM media_files WHERE key = ?')
    .bind(key)
    .first<{ content_type: string; total_size: number; sha256: string }>();

  if (!meta) return null;

  const chunksRes = await db
    .prepare('SELECT data FROM media_chunks WHERE file_key = ? ORDER BY chunk_index ASC')
    .bind(key)
    .all<{ data: ArrayBuffer | number[] }>();

  const rows = chunksRes.results || [];
  const merged = new Uint8Array(meta.total_size);
  let cursor = 0;
  for (const r of rows) {
    const part =
      r.data instanceof ArrayBuffer ? new Uint8Array(r.data) : new Uint8Array(r.data || []);
    merged.set(part, cursor);
    cursor += part.byteLength;
  }

  return {
    contentType: meta.content_type,
    bytes: merged,
    sha256: meta.sha256,
  };
}
