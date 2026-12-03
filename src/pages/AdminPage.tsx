import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  ImagePlus,
  Loader2,
  LogOut,
  MessageCircleHeart,
  Music,
  Plus,
  RotateCcw,
  Save,
  ScrollText,
  ShieldCheck,
  Store,
  Trash2,
  Wallet,
} from 'lucide-react';
import type { AccentTone, ContactPlatform, SiteConfig } from '../config/site.config';
import { useSiteConfig } from '../context/SiteConfigContext';
import { extractYouTubeVideoId } from '../utils/youtube';

type AdminTab = 'store' | 'payment' | 'contacts' | 'rules' | 'security';

interface AdminMeResponse {
  authenticated: boolean;
  admin: { id: number; username: string } | null;
  csrfToken: string | null;
  hasAdmin?: boolean;
}

export function AdminPage() {
  const { config, setConfigLocal, refreshConfig } = useSiteConfig();

  const [checkingAuth, setCheckingAuth] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [hasAdminAccount, setHasAdminAccount] = useState(true);
  const [adminUser, setAdminUser] = useState<{ id: number; username: string } | null>(null);
  const [csrfToken, setCsrfToken] = useState<string>('');

  // Login form
  const [loginUsername, setLoginUsername] = useState('admin');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  // Dashboard state
  const [activeTab, setActiveTab] = useState<AdminTab>('store');
  const [draft, setDraft] = useState<SiteConfig>(() => structuredClone(config));
  const [saving, setSaving] = useState(false);
  const [uploadingField, setUploadingField] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Password change state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [changingCreds, setChangingCreds] = useState(false);

  useEffect(() => {
    setDraft(structuredClone(config));
  }, [config]);

  useEffect(() => {
    void (async () => {
      try {
        const res = await fetch('/api/admin/me', { credentials: 'same-origin' });
        if (res.ok) {
          const data = (await res.json()) as AdminMeResponse;
          setAuthenticated(Boolean(data.authenticated));
          setAdminUser(data.admin);
          setCsrfToken(data.csrfToken || '');
          setHasAdminAccount(data.hasAdmin !== false);
          if (data.admin?.username) {
            setNewUsername(data.admin.username);
          }
        }
      } catch {
        // ignore network error
      } finally {
        setCheckingAuth(false);
      }
    })();
  }, []);

  const showNotice = (type: 'success' | 'error', text: string) => {
    setNotice({ type, text });
    window.setTimeout(() => {
      setNotice((prev) => (prev?.text === text ? null : prev));
    }, 4000);
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setLoggingIn(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: loginUsername.trim(),
          password: loginPassword,
        }),
      });
      const data = (await res.json()) as AdminMeResponse & { error?: string };
      if (!res.ok || !data.authenticated) {
        setLoginError(data.error || 'เข้าสู่ระบบไม่สำเร็จ');
        return;
      }
      setAuthenticated(true);
      setAdminUser(data.admin);
      setCsrfToken(data.csrfToken || '');
      if (data.admin?.username) setNewUsername(data.admin.username);
      setLoginPassword('');
      await refreshConfig();
    } catch {
      setLoginError('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/admin/logout', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'X-CSRF-Token': csrfToken },
      });
    } catch {
      // ignore
    }
    setAuthenticated(false);
    setAdminUser(null);
    setCsrfToken('');
  };

  const handleSaveConfig = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/admin/config', {
        method: 'PUT',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': csrfToken,
        },
        body: JSON.stringify({ config: draft }),
      });
      const data = (await res.json()) as { ok?: boolean; config?: SiteConfig; error?: string };
      if (!res.ok || !data.config) {
        showNotice('error', data.error || 'บันทึกข้อมูลไม่สำเร็จ');
        return;
      }
      setConfigLocal(data.config);
      setDraft(structuredClone(data.config));
      showNotice('success', 'บันทึกข้อมูลขึ้นเว็บไซต์เรียบร้อยแล้ว ♡');
    } catch {
      showNotice('error', 'เกิดข้อผิดพลาดในการเชื่อมต่อ');
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefault = async () => {
    if (!window.confirm('ต้องการคืนค่าข้อมูลทั้งหมดกลับเป็นค่าเริ่มต้นของร้าน @Zaint หรือไม่?')) {
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/admin/config/reset', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'X-CSRF-Token': csrfToken },
      });
      const data = (await res.json()) as { ok?: boolean; config?: SiteConfig; error?: string };
      if (!res.ok || !data.config) {
        showNotice('error', data.error || 'คืนค่าไม่สำเร็จ');
        return;
      }
      setConfigLocal(data.config);
      setDraft(structuredClone(data.config));
      showNotice('success', 'คืนค่าข้อมูลเริ่มต้นเรียบร้อยแล้ว');
    } catch {
      showNotice('error', 'เกิดข้อผิดพลาดในการเชื่อมต่อ');
    } finally {
      setSaving(false);
    }
  };

  const handleUploadFile = async (
    e: ChangeEvent<HTMLInputElement>,
    kind: 'image' | 'audio',
    fieldId: string,
    onUploaded: (url: string) => void
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadingField(fieldId);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('kind', kind);

      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'X-CSRF-Token': csrfToken },
        body: fd,
      });
      const data = (await res.json()) as { ok?: boolean; url?: string; error?: string };
      if (!res.ok || !data.url) {
        showNotice('error', data.error || 'อัปโหลดไฟล์ไม่สำเร็จ');
        return;
      }
      onUploaded(data.url);
      showNotice('success', 'อัปโหลดไฟล์สำเร็จ อย่าลืมกดปุ่ม "บันทึกข้อมูล" ด้านบนนะครับ');
    } catch {
      showNotice('error', 'อัปโหลดไฟล์ไม่สำเร็จ');
    } finally {
      setUploadingField(null);
    }
  };

  const handleChangeCredentials = async (e: FormEvent) => {
    e.preventDefault();
    setChangingCreds(true);
    try {
      const res = await fetch('/api/admin/change-credentials', {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': csrfToken,
        },
        body: JSON.stringify({
          currentPassword,
          newUsername: newUsername.trim(),
          newPassword: newPassword.trim(),
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        admin?: { id: number; username: string };
        error?: string;
      };
      if (!res.ok || !data.ok) {
        showNotice('error', data.error || 'เปลี่ยนข้อมูลผู้ดูแลไม่สำเร็จ');
        return;
      }
      if (data.admin) setAdminUser(data.admin);
      setCurrentPassword('');
      setNewPassword('');
      showNotice('success', 'อัปเดตข้อมูลเข้าสู่ระบบแอดมินเรียบร้อยแล้ว');
    } catch {
      showNotice('error', 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้');
    } finally {
      setChangingCreds(false);
    }
  };

  if (checkingAuth) {
    return (
      <main className="flex min-h-dvh items-center justify-center p-4">
        <div
          className="flex items-center gap-2.5 rounded-full border-2 border-white bg-white/95 px-6 py-3.5 text-sm font-bold text-[#594145] shadow-md"
          style={{ fontFamily: 'var(--font-cute)' }}
        >
          <Loader2 className="size-5 animate-spin text-[#d982a2]" />
          กำลังตรวจสอบสิทธิ์ผู้ดูแล...
        </div>
      </main>
    );
  }

  /* หน้าล็อกอินหลังบ้านสไตล์หลังคากันสาดคาเฟ่พาสเทล @Zaint */
  if (!authenticated) {
    return (
      <main className="flex min-h-dvh items-center justify-center p-4">
        <div className="w-full max-w-[408px] overflow-hidden rounded-[32px] border-4 border-white bg-[#fffdf9] shadow-[0_22px_54px_rgba(136,164,190,0.22)]">
          {/* Cafe Awning Roof */}
          <div className="cafe-awning-wrap" aria-hidden="true">
            <div className="cafe-awning-stripes" />
            <div className="cafe-awning-valance" />
          </div>

          {/* Pastel Stage Header */}
          <div className="zaint-header-stage !px-5 !pt-6 !pb-5">
            <img
              src="/images/stickers/parfait.png"
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute bottom-2 left-3 z-10 w-12 -rotate-6 drop-shadow-xs"
            />
            <img
              src="/images/stickers/macarons.png"
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute top-4 right-3 z-10 w-12 rotate-12 drop-shadow-xs"
            />

            <div className="relative z-10 flex flex-col items-center gap-1">
              <span className="announcement-tag !mb-0">{config.store.name} Admin ♡</span>
              <h1
                className="text-xl font-bold text-[#594145]"
                style={{ fontFamily: 'var(--font-cute)' }}
              >
                เข้าสู่ระบบหลังบ้าน
              </h1>
              <p className="text-xs text-[#856b70]">
                จัดการชื่อร้าน บัญชี QR ลิงก์ติดต่อ และกฎได้จากที่นี่
              </p>
            </div>
          </div>

          {/* Form Body */}
          <div className="p-6">
            {!hasAdminAccount && (
              <div className="mb-4 rounded-2xl border border-[#fbd0e0] bg-[#fff4f8] p-3 text-xs leading-relaxed text-[#7c3e54]">
                ยังไม่ได้ตั้งค่ารหัสผ่านเริ่มต้น กรุณากำหนด{' '}
                <code className="rounded bg-white px-1 py-0.5 font-mono">
                  ADMIN_BOOTSTRAP_PASSWORD
                </code>{' '}
                ในไฟล์ <code className="rounded bg-white px-1 py-0.5 font-mono">.dev.vars</code>{' '}
                หรือคำสั่ง{' '}
                <code className="rounded bg-white px-1 py-0.5 font-mono">
                  npx wrangler secret put ADMIN_BOOTSTRAP_PASSWORD
                </code>
              </div>
            )}

            {loginError && (
              <div className="mb-4 rounded-2xl border border-[#fbd0e0] bg-[#fff4f8] p-3 text-xs font-semibold text-[#9c4c68]">
                {loginError}
              </div>
            )}

            <form onSubmit={handleLogin} className="flex flex-col gap-3.5">
              <label
                className="flex flex-col gap-1 text-xs font-bold text-[#594145]"
                style={{ fontFamily: 'var(--font-cute)' }}
              >
                ชื่อผู้ใช้แอดมิน
                <input
                  type="text"
                  required
                  autoComplete="username"
                  value={loginUsername}
                  onChange={(e) => setLoginUsername(e.target.value)}
                  className="rounded-2xl border-1.5 border-[#cde6f8] bg-[#f8fcff] px-3.5 py-2.5 text-sm font-normal text-[#594145] outline-none focus:border-[#f4b0c8]"
                />
              </label>

              <label
                className="flex flex-col gap-1 text-xs font-bold text-[#594145]"
                style={{ fontFamily: 'var(--font-cute)' }}
              >
                รหัสผ่านหลังบ้าน
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    placeholder="กรอกรหัสผ่าน..."
                    autoComplete="current-password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    className="w-full rounded-2xl border-1.5 border-[#fbd0e0] bg-[#fff9fb] py-2.5 pr-10 pl-3.5 text-sm font-normal text-[#594145] outline-none focus:border-[#9fd3f0]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
                    className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-[#856b70] hover:text-[#594145]"
                  >
                    {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              </label>

              <button
                type="submit"
                disabled={loggingIn}
                className="pastel-action-btn pastel-btn-duo mt-1 !w-full !py-2.5 !text-sm disabled:opacity-60"
              >
                {loggingIn && <Loader2 className="size-4 animate-spin" />}
                <span>เข้าสู่ระบบหลังบ้าน ♡</span>
              </button>
            </form>

            <div className="mt-4 text-center">
              <Link
                to="/"
                style={{ fontFamily: 'var(--font-cute)' }}
                className="text-xs font-bold text-[#856b70] hover:text-[#467a99]"
              >
                ← กลับไปหน้าเว็บหลัก
              </Link>
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-dvh pb-16">
      {/* Sticky Blurred Topbar */}
      <header className="sticky top-0 z-30 border-b-2 border-white bg-white/90 shadow-xs backdrop-blur-md">
        <div className="mx-auto flex max-w-2xl flex-wrap items-center justify-between gap-2 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <Link
              to="/"
              className="pastel-action-btn pastel-btn-sky !px-3 !py-1.5 !text-xs"
            >
              <ExternalLink className="size-3.5" />
              ดูหน้าเว็บจริง
            </Link>
            <span
              className="text-sm font-bold text-[#594145]"
              style={{ fontFamily: 'var(--font-cute)' }}
            >
              หลังบ้าน {draft.store.name}{' '}
              <span className="text-xs font-normal text-[#856b70]">
                ({adminUser?.username})
              </span>
            </span>
          </div>

          <div className="flex items-center gap-2">
            {activeTab !== 'security' && (
              <button
                type="button"
                onClick={handleSaveConfig}
                disabled={saving}
                className="pastel-action-btn pastel-btn-pink !px-4 !py-2 !text-xs disabled:opacity-60"
              >
                {saving ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Save className="size-3.5" />
                )}
                บันทึกข้อมูล
              </button>
            )}

            <button
              type="button"
              onClick={handleLogout}
              title="ออกจากระบบ"
              className="pastel-action-btn !px-3 !py-1.5 !text-xs"
              style={{
                border: '1.5px dashed #e9b8cb',
                background: '#fff7fa',
                color: 'var(--ink-soft)',
              }}
            >
              <LogOut className="size-3.5" />
              ออก
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto flex max-w-2xl flex-col gap-5 px-4 pt-5">
        {notice && (
          <div
            className={`flex items-center gap-2 rounded-2xl border p-3.5 text-sm font-semibold shadow-xs ${
              notice.type === 'success'
                ? 'border-[#b9dff6] bg-[#eef8fd] text-[#3f6f8c]'
                : 'border-[#fbd0e0] bg-[#fff2f7] text-[#9c4c68]'
            }`}
          >
            <CheckCircle2 className="size-4 shrink-0" />
            <span>{notice.text}</span>
          </div>
        )}

        {/* Admin Category Tabs */}
        <nav className="flex flex-wrap gap-2">
          {(
            [
              { id: 'store', label: 'ข้อมูลร้าน & แบนเนอร์', icon: Store },
              { id: 'payment', label: 'บัญชี & QR Code', icon: Wallet },
              { id: 'contacts', label: 'ช่องทางติดต่อ', icon: MessageCircleHeart },
              { id: 'rules', label: 'กฎกลางทั้งหมด', icon: ScrollText },
              { id: 'security', label: 'รหัสผ่านแอดมิน', icon: ShieldCheck },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                style={{ fontFamily: 'var(--font-cute)' }}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold transition-all ${
                  active
                    ? 'border-1.5 border-[#9fd3f0] bg-gradient-to-r from-[#dff1fc] to-[#ffe4ef] text-[#594145] shadow-xs'
                    : 'border border-[#d5e9f8] bg-white/95 text-[#856b70] hover:border-[#f4b0c8]'
                }`}
              >
                <Icon className="size-3.5" />
                {tab.label}
              </button>
            );
          })}
        </nav>

        {/* TAB 1: ข้อมูลร้าน & รูปภาพ */}
        {activeTab === 'store' && (
          <section className="pastel-card flex flex-col gap-4 !p-5">
            <h2
              className="text-base font-bold text-[#594145]"
              style={{ fontFamily: 'var(--font-cute)' }}
            >
              ตั้งค่าข้อมูลโปรไฟล์ร้านและป้ายหน้าต่างคาเฟ่
            </h2>

            <div className="grid gap-3.5 sm:grid-cols-2">
              <label className="flex flex-col gap-1 text-xs font-semibold text-[#6e5559]">
                ข้อความเล็กบนป้ายชื่อร้าน (Eyebrow)
                <input
                  type="text"
                  value={draft.store.bannerPrefix}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      store: { ...draft.store, bannerPrefix: e.target.value },
                    })
                  }
                  className="rounded-2xl border border-[#cde6f8] bg-[#f8fcff] px-3.5 py-2 text-sm text-[#594145] outline-none focus:border-[#f4b0c8]"
                />
              </label>

              <label className="flex flex-col gap-1 text-xs font-semibold text-[#6e5559]">
                ชื่อร้าน (@Handle)
                <input
                  type="text"
                  value={draft.store.name}
                  onChange={(e) =>
                    setDraft({ ...draft, store: { ...draft.store, name: e.target.value } })
                  }
                  className="rounded-2xl border border-[#cde6f8] bg-[#f8fcff] px-3.5 py-2 text-sm font-bold text-[#594145] outline-none focus:border-[#f4b0c8]"
                />
              </label>

              <label className="flex flex-col gap-1 text-xs font-semibold text-[#6e5559] sm:col-span-2">
                ป้ายหัวข้อประกาศหน้าแรก
                <input
                  type="text"
                  value={draft.store.announcementBadge}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      store: { ...draft.store, announcementBadge: e.target.value },
                    })
                  }
                  className="rounded-2xl border border-[#cde6f8] bg-[#f8fcff] px-3.5 py-2 text-sm text-[#594145] outline-none focus:border-[#f4b0c8]"
                />
              </label>
            </div>

            <label className="flex flex-col gap-1 text-xs font-semibold text-[#6e5559]">
              คำอธิบายบริการหน้าแรก (Bio)
              <textarea
                rows={3}
                value={draft.store.description}
                onChange={(e) =>
                  setDraft({ ...draft, store: { ...draft.store, description: e.target.value } })
                }
                className="rounded-2xl border border-[#cde6f8] bg-[#f8fcff] px-3.5 py-2 text-sm text-[#594145] outline-none focus:border-[#f4b0c8]"
              />
            </label>

            <div className="grid gap-3.5 sm:grid-cols-2">
              <label className="flex flex-col gap-1 text-xs font-semibold text-[#6e5559]">
                ลิงก์ตั๋ว Discord หน้าแรก (ดิสแชร์จอ)
                <input
                  type="url"
                  placeholder="https://discord.gg/..."
                  value={draft.store.discordShareUrl}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      store: { ...draft.store, discordShareUrl: e.target.value },
                    })
                  }
                  className="rounded-2xl border border-[#cde6f8] bg-[#f8fcff] px-3.5 py-2 text-sm text-[#594145] outline-none focus:border-[#f4b0c8]"
                />
              </label>

              <label className="flex flex-col gap-1 text-xs font-semibold text-[#6e5559]">
                ข้อความเครดิตท้ายการ์ด
                <input
                  type="text"
                  value={draft.store.footerText}
                  onChange={(e) =>
                    setDraft({ ...draft, store: { ...draft.store, footerText: e.target.value } })
                  }
                  className="rounded-2xl border border-[#cde6f8] bg-[#f8fcff] px-3.5 py-2 text-sm text-[#594145] outline-none focus:border-[#f4b0c8]"
                />
              </label>
            </div>

            {/* อัปโหลดรูปมาสคอตหลัก & รูปพื้นหลังหัวการ์ด */}
            <div className="grid gap-4 pt-2 sm:grid-cols-2">
              <div className="flex flex-col gap-2 rounded-2xl border border-[#fbd0e0] bg-[#fff7fa] p-4">
                <p className="text-xs font-bold text-[#594145]">
                  รูปโลโก้ / โปรไฟล์หลัก (เว้นว่างเพื่อใช้กระต่ายพาร์เฟต์)
                </p>
                {draft.store.logoImageUrl && (
                  <img
                    src={draft.store.logoImageUrl}
                    alt="Avatar preview"
                    className="size-16 rounded-2xl border-2 border-white object-cover shadow-xs"
                  />
                )}
                <div className="flex flex-wrap gap-2">
                  <label className="pastel-action-btn pastel-btn-pink">
                    {uploadingField === 'logo' ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <ImagePlus className="size-3.5" />
                    )}
                    อัปโหลดรูปโลโก้
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      className="hidden"
                      onChange={(e) =>
                        void handleUploadFile(e, 'image', 'logo', (url) =>
                          setDraft((prev) => ({
                            ...prev,
                            store: { ...prev.store, logoImageUrl: url },
                          }))
                        )
                      }
                    />
                  </label>
                  {draft.store.logoImageUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          store: { ...prev.store, logoImageUrl: '' },
                        }))
                      }
                      className="cursor-pointer rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#9c4c68]"
                    >
                      ใช้มาสคอตเริ่มต้น
                    </button>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-2 rounded-2xl border border-[#cde6f8] bg-[#f4fafe] p-4">
                <p className="text-xs font-bold text-[#594145]">
                  ภาพพื้นหลังหัวการ์ด (เว้นว่างเพื่อใช้สีพาสเทลเริ่มต้น)
                </p>
                {draft.store.bannerImageUrl && (
                  <img
                    src={draft.store.bannerImageUrl}
                    alt="Banner preview"
                    className="aspect-[16/7] w-full rounded-xl border border-white object-cover"
                  />
                )}
                <div className="flex flex-wrap gap-2">
                  <label className="pastel-action-btn pastel-btn-sky">
                    {uploadingField === 'banner' ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <ImagePlus className="size-3.5" />
                    )}
                    อัปโหลดพื้นหลังหัวการ์ด
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      className="hidden"
                      onChange={(e) =>
                        void handleUploadFile(e, 'image', 'banner', (url) =>
                          setDraft((prev) => ({
                            ...prev,
                            store: { ...prev.store, bannerImageUrl: url },
                          }))
                        )
                      }
                    />
                  </label>
                  {draft.store.bannerImageUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          store: { ...prev.store, bannerImageUrl: '' },
                        }))
                      }
                      className="cursor-pointer rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#467a99]"
                    >
                      ใช้พื้นหลังเริ่มต้น
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* เพลงประกอบ BGM (รองรับลิงก์ YouTube และไฟล์ MP3) */}
            <div className="flex flex-col gap-2 rounded-2xl border border-[#cde6f8] bg-[#f4fafe] p-4">
              <p className="text-xs font-bold text-[#594145]">
                เพลงประกอบเว็บไซต์ (ใส่ลิงก์ YouTube หรืออัปโหลดไฟล์ MP3 — เว้นว่างเพื่อใช้เสียงกล่องดนตรีพาสเทล)
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  placeholder="วางลิงก์ YouTube (เช่น https://youtu.be/...) หรืออัปโหลด MP3"
                  value={draft.store.bgmUrl}
                  onChange={(e) =>
                    setDraft({ ...draft, store: { ...draft.store, bgmUrl: e.target.value } })
                  }
                  className="min-w-48 flex-1 rounded-2xl border border-[#cde6f8] bg-white px-3.5 py-2 text-xs text-[#594145] outline-none focus:border-[#f4b0c8]"
                />
                <label className="pastel-action-btn pastel-btn-sky">
                  {uploadingField === 'bgm' ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <Music className="size-3.5" />
                  )}
                  อัปโหลด MP3
                  <input
                    type="file"
                    accept="audio/mpeg,audio/wav,audio/ogg"
                    className="hidden"
                    onChange={(e) =>
                      void handleUploadFile(e, 'audio', 'bgm', (url) =>
                        setDraft((prev) => ({
                          ...prev,
                          store: { ...prev.store, bgmUrl: url },
                        }))
                      )
                    }
                  />
                </label>
                {draft.store.bgmUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        store: { ...prev.store, bgmUrl: '' },
                      }))
                    }
                    className="cursor-pointer rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-[#9c4c68]"
                  >
                    ล้างเพลง
                  </button>
                )}
              </div>
              {extractYouTubeVideoId(draft.store.bgmUrl) && (
                <p className="text-[11px] font-semibold text-[#467a99]">
                  ✓ ตรวจพบลิงก์ YouTube แล้ว (Video ID: {extractYouTubeVideoId(draft.store.bgmUrl)}) — กด &ldquo;บันทึกข้อมูล&rdquo; เพื่อใช้งานทันที
                </p>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-[#e8f2fa] pt-3">
              <button
                type="button"
                onClick={handleResetDefault}
                className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-[#856b70] hover:text-[#9c4c68]"
              >
                <RotateCcw className="size-3.5" />
                คืนค่าข้อมูลเริ่มต้นทั้งหมด
              </button>

              <button
                type="button"
                onClick={handleSaveConfig}
                disabled={saving}
                className="pastel-action-btn pastel-btn-pink !px-5 !py-2"
              >
                <Save className="size-3.5" />
                บันทึกการตั้งค่า
              </button>
            </div>
          </section>
        )}

        {/* TAB 2: ชำระเงิน & QR */}
        {activeTab === 'payment' && (
          <div className="flex flex-col gap-4">
            <section className="pastel-card flex flex-col gap-3.5 !p-5">
              <div className="flex items-center justify-between">
                <h2
                  className="text-base font-bold text-[#594145]"
                  style={{ fontFamily: 'var(--font-cute)' }}
                >
                  บัญชีธนาคาร / พร้อมเพย์ / วอเลท
                </h2>
                <button
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({
                      ...prev,
                      payment: {
                        ...prev.payment,
                        accounts: [
                          ...prev.payment.accounts,
                          {
                            id: `acc-${Date.now()}`,
                            enabled: true,
                            channelName: 'บัญชีธนาคาร',
                            accountNumber: '000-0-00000-0',
                            accountName: 'ชื่อบัญชี',
                            badgeColor:
                              prev.payment.accounts.length % 2 === 0 ? 'blue' : 'pink',
                          },
                        ],
                      },
                    }))
                  }
                  className="pastel-action-btn pastel-btn-sky"
                >
                  <Plus className="size-3.5" />
                  เพิ่มบัญชี
                </button>
              </div>

              {draft.payment.accounts.map((acc, idx) => (
                <div
                  key={acc.id}
                  className="flex flex-col gap-2.5 rounded-2xl border border-[#cde6f8] bg-[#f8fcff] p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <label className="inline-flex items-center gap-2 text-xs font-bold text-[#594145]">
                      <input
                        type="checkbox"
                        checked={acc.enabled}
                        onChange={(e) => {
                          const next = [...draft.payment.accounts];
                          next[idx] = { ...acc, enabled: e.target.checked };
                          setDraft({
                            ...draft,
                            payment: { ...draft.payment, accounts: next },
                          });
                        }}
                      />
                      แสดงผลบัญชีนี้
                    </label>

                    <div className="flex items-center gap-2">
                      <select
                        value={acc.badgeColor}
                        onChange={(e) => {
                          const next = [...draft.payment.accounts];
                          next[idx] = {
                            ...acc,
                            badgeColor: e.target.value as AccentTone,
                          };
                          setDraft({
                            ...draft,
                            payment: { ...draft.payment, accounts: next },
                          });
                        }}
                        className="rounded-xl border border-[#cde6f8] bg-white px-2.5 py-1 text-xs font-semibold text-[#594145]"
                      >
                        <option value="blue">โทนฟ้าพาสเทล</option>
                        <option value="pink">โทนชมพูพาสเทล</option>
                      </select>

                      <button
                        type="button"
                        onClick={() => {
                          const next = draft.payment.accounts.filter((_, i) => i !== idx);
                          setDraft({
                            ...draft,
                            payment: { ...draft.payment, accounts: next },
                          });
                        }}
                        className="cursor-pointer rounded-full p-1.5 text-[#9c4c68] hover:bg-[#ffe6f0]"
                        title="ลบบัญชีนี้"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  </div>

                  <div className="grid gap-2.5 sm:grid-cols-3">
                    <input
                      type="text"
                      placeholder="ชื่อธนาคาร / พร้อมเพย์ / วอเลท"
                      value={acc.channelName}
                      onChange={(e) => {
                        const next = [...draft.payment.accounts];
                        next[idx] = { ...acc, channelName: e.target.value };
                        setDraft({ ...draft, payment: { ...draft.payment, accounts: next } });
                      }}
                      className="rounded-xl border border-[#cde6f8] bg-white px-3 py-2 text-xs text-[#594145]"
                    />
                    <input
                      type="text"
                      placeholder="เลขบัญชี / เบอร์วอเลท"
                      value={acc.accountNumber}
                      onChange={(e) => {
                        const next = [...draft.payment.accounts];
                        next[idx] = { ...acc, accountNumber: e.target.value };
                        setDraft({ ...draft, payment: { ...draft.payment, accounts: next } });
                      }}
                      className="rounded-xl border border-[#cde6f8] bg-white px-3 py-2 text-xs font-bold text-[#594145]"
                    />
                    <input
                      type="text"
                      placeholder="ชื่อบัญชี"
                      value={acc.accountName}
                      onChange={(e) => {
                        const next = [...draft.payment.accounts];
                        next[idx] = { ...acc, accountName: e.target.value };
                        setDraft({ ...draft, payment: { ...draft.payment, accounts: next } });
                      }}
                      className="rounded-xl border border-[#cde6f8] bg-white px-3 py-2 text-xs text-[#594145]"
                    />
                  </div>
                </div>
              ))}
            </section>

            {/* รูป QR Code */}
            <section className="pastel-card pastel-card-pink flex flex-col gap-3 !p-5">
              <h2
                className="text-base font-bold text-[#594145]"
                style={{ fontFamily: 'var(--font-cute)' }}
              >
                รูปสแกน QR Code รับเงิน
              </h2>
              {draft.payment.qrImageUrl && (
                <img
                  src={draft.payment.qrImageUrl}
                  alt="QR Preview"
                  className="w-48 rounded-2xl border border-[#fbd0e0] object-contain p-1"
                />
              )}
              <div className="flex flex-wrap gap-2">
                <label className="pastel-action-btn pastel-btn-pink !px-4 !py-2">
                  {uploadingField === 'qr' ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <ImagePlus className="size-3.5" />
                  )}
                  อัปโหลดรูป QR Code
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={(e) =>
                      void handleUploadFile(e, 'image', 'qr', (url) =>
                        setDraft((prev) => ({
                          ...prev,
                          payment: { ...prev.payment, qrImageUrl: url },
                        }))
                      )
                    }
                  />
                </label>
                {draft.payment.qrImageUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        payment: { ...prev.payment, qrImageUrl: '' },
                      }))
                    }
                    className="cursor-pointer rounded-full bg-[#ffe6f0] px-3.5 py-2 text-xs font-semibold text-[#9c4c68]"
                  >
                    ลบรูป QR
                  </button>
                )}
              </div>
            </section>

            {/* ค่าธรรมเนียมวอเลท & กฎการโอน */}
            <section className="pastel-card flex flex-col gap-3.5 !p-5">
              <div className="flex items-center justify-between">
                <h2
                  className="text-base font-bold text-[#594145]"
                  style={{ fontFamily: 'var(--font-cute)' }}
                >
                  ตารางค่าธรรมเนียมวอเลท
                </h2>
                <button
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({
                      ...prev,
                      payment: {
                        ...prev.payment,
                        walletFees: [
                          ...prev.payment.walletFees,
                          { id: `fee-${Date.now()}`, range: '0 - 0', fee: '0' },
                        ],
                      },
                    }))
                  }
                  className="pastel-action-btn pastel-btn-sky"
                >
                  <Plus className="size-3.5" />
                  เพิ่มแถว
                </button>
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                {draft.payment.walletFees.map((f, idx) => (
                  <div key={f.id} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={f.range}
                      placeholder="ช่วงยอดโอน"
                      onChange={(e) => {
                        const next = [...draft.payment.walletFees];
                        next[idx] = { ...f, range: e.target.value };
                        setDraft({ ...draft, payment: { ...draft.payment, walletFees: next } });
                      }}
                      className="w-full rounded-xl border border-[#cde6f8] bg-[#f8fcff] px-3 py-1.5 text-xs"
                    />
                    <input
                      type="text"
                      value={f.fee}
                      placeholder="เนียม"
                      onChange={(e) => {
                        const next = [...draft.payment.walletFees];
                        next[idx] = { ...f, fee: e.target.value };
                        setDraft({ ...draft, payment: { ...draft.payment, walletFees: next } });
                      }}
                      className="w-20 rounded-xl border border-[#cde6f8] bg-[#f8fcff] px-3 py-1.5 text-right text-xs font-bold text-[#9c4c68]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const next = draft.payment.walletFees.filter((_, i) => i !== idx);
                        setDraft({ ...draft, payment: { ...draft.payment, walletFees: next } });
                      }}
                      className="cursor-pointer p-1 text-[#9c4c68]"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                ))}
              </div>

              <label className="mt-2 flex flex-col gap-1 text-xs font-bold text-[#594145]">
                กฎการโอน (บรรทัดละ 1 ข้อ)
                <textarea
                  rows={4}
                  value={draft.payment.transferRules.join('\n')}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      payment: {
                        ...draft.payment,
                        transferRules: e.target.value.split('\n'),
                      },
                    })
                  }
                  className="rounded-2xl border border-[#cde6f8] bg-[#f8fcff] p-3 text-xs leading-relaxed text-[#594145]"
                />
              </label>
            </section>
          </div>
        )}

        {/* TAB 3: ช่องทางติดต่อ */}
        {activeTab === 'contacts' && (
          <section className="pastel-card flex flex-col gap-3.5 !p-5">
            <div className="flex items-center justify-between">
              <h2
                className="text-base font-bold text-[#594145]"
                style={{ fontFamily: 'var(--font-cute)' }}
              >
                จัดการช่องทางติดต่อ (Discord, LINE, Facebook, Instagram)
              </h2>
              <button
                type="button"
                onClick={() =>
                  setDraft((prev) => ({
                    ...prev,
                    contacts: [
                      ...prev.contacts,
                      {
                        id: `ct-${Date.now()}`,
                        platform: 'other',
                        enabled: true,
                        label: 'ช่องทางติดต่อเพิ่มเติม',
                        displayValue: '@zaint',
                        url: 'https://',
                        buttonText: 'เปิดลิงก์',
                      },
                    ],
                  }))
                }
                className="pastel-action-btn pastel-btn-pink"
              >
                <Plus className="size-3.5" />
                เพิ่มช่องทาง
              </button>
            </div>

            {draft.contacts.map((ct, idx) => (
              <div
                key={ct.id}
                className="flex flex-col gap-2.5 rounded-2xl border border-[#cde6f8] bg-[#f8fcff] p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <label className="inline-flex items-center gap-2 text-xs font-bold text-[#594145]">
                    <input
                      type="checkbox"
                      checked={ct.enabled}
                      onChange={(e) => {
                        const next = [...draft.contacts];
                        next[idx] = { ...ct, enabled: e.target.checked };
                        setDraft({ ...draft, contacts: next });
                      }}
                    />
                    แสดงบนหน้า Contact
                  </label>

                  <div className="flex items-center gap-2">
                    <select
                      value={ct.platform}
                      onChange={(e) => {
                        const next = [...draft.contacts];
                        next[idx] = {
                          ...ct,
                          platform: e.target.value as ContactPlatform,
                        };
                        setDraft({ ...draft, contacts: next });
                      }}
                      className="rounded-xl border border-[#cde6f8] bg-white px-2.5 py-1 text-xs font-semibold text-[#594145]"
                    >
                      <option value="discord">Discord</option>
                      <option value="line">LINE</option>
                      <option value="facebook">Facebook</option>
                      <option value="instagram">Instagram</option>
                      <option value="other">อื่น ๆ</option>
                    </select>

                    <button
                      type="button"
                      onClick={() => {
                        const next = draft.contacts.filter((_, i) => i !== idx);
                        setDraft({ ...draft, contacts: next });
                      }}
                      className="cursor-pointer rounded-full p-1 text-[#9c4c68] hover:bg-[#ffe6f0]"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                </div>

                <div className="grid gap-2.5 sm:grid-cols-2">
                  <label className="flex flex-col gap-1 text-[11px] font-semibold text-[#856b70]">
                    ชื่อหัวข้อช่องทาง
                    <input
                      type="text"
                      value={ct.label}
                      onChange={(e) => {
                        const next = [...draft.contacts];
                        next[idx] = { ...ct, label: e.target.value };
                        setDraft({ ...draft, contacts: next });
                      }}
                      className="rounded-xl border border-[#cde6f8] bg-white px-3 py-2 text-xs text-[#594145]"
                    />
                  </label>

                  <label className="flex flex-col gap-1 text-[11px] font-semibold text-[#856b70]">
                    ชื่อ/ไอดีที่แสดงตัวใหญ่
                    <input
                      type="text"
                      value={ct.displayValue}
                      onChange={(e) => {
                        const next = [...draft.contacts];
                        next[idx] = { ...ct, displayValue: e.target.value };
                        setDraft({ ...draft, contacts: next });
                      }}
                      className="rounded-xl border border-[#cde6f8] bg-white px-3 py-2 text-xs font-bold text-[#594145]"
                    />
                  </label>

                  <label className="flex flex-col gap-1 text-[11px] font-semibold text-[#856b70]">
                    ลิงก์ URL เต็ม (https://...)
                    <input
                      type="url"
                      value={ct.url}
                      placeholder="https://..."
                      onChange={(e) => {
                        const next = [...draft.contacts];
                        next[idx] = { ...ct, url: e.target.value };
                        setDraft({ ...draft, contacts: next });
                      }}
                      className="rounded-xl border border-[#cde6f8] bg-white px-3 py-2 text-xs text-[#594145]"
                    />
                  </label>

                  <label className="flex flex-col gap-1 text-[11px] font-semibold text-[#856b70]">
                    ข้อความบนปุ่มกด
                    <input
                      type="text"
                      value={ct.buttonText}
                      onChange={(e) => {
                        const next = [...draft.contacts];
                        next[idx] = { ...ct, buttonText: e.target.value };
                        setDraft({ ...draft, contacts: next });
                      }}
                      className="rounded-xl border border-[#cde6f8] bg-white px-3 py-2 text-xs text-[#594145]"
                    />
                  </label>
                </div>
              </div>
            ))}
          </section>
        )}

        {/* TAB 4: กฎกลางทั้งหมด */}
        {activeTab === 'rules' && (
          <div className="flex flex-col gap-4">
            <div className="pastel-card flex items-center justify-between !px-5 !py-3.5">
              <div>
                <h2
                  className="text-base font-bold text-[#594145]"
                  style={{ fontFamily: 'var(--font-cute)' }}
                >
                  จัดการหมวดหมู่กฎของร้าน
                </h2>
                <p className="text-xs text-[#856b70]">
                  พิมพ์รายการกฎบรรทัดละ 1 ข้อ ระบบจะใส่ดาว ✦ ให้อัตโนมัติ
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setDraft((prev) => ({
                    ...prev,
                    rules: [
                      ...prev.rules,
                      {
                        id: `cat-${Date.now()}`,
                        pillLabel: 'หมวดใหม่',
                        title: 'หัวข้อหมวดกฎใหม่',
                        defaultOpen: false,
                        sections: [
                          {
                            id: `sec-${Date.now()}`,
                            heading: '',
                            items: ['รายละเอียดกฎข้อที่ 1'],
                          },
                        ],
                        alerts: [],
                      },
                    ],
                  }))
                }
                className="pastel-action-btn pastel-btn-sky"
              >
                <Plus className="size-3.5" />
                เพิ่มหมวดกฎ
              </button>
            </div>

            {draft.rules.map((cat, catIdx) => (
              <section key={cat.id} className="pastel-card flex flex-col gap-3.5 !p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e8f2fa] pb-3">
                  <div className="flex flex-1 flex-wrap gap-2">
                    <input
                      type="text"
                      value={cat.pillLabel}
                      placeholder="ชื่อปุ่มลัด"
                      onChange={(e) => {
                        const next = [...draft.rules];
                        next[catIdx] = { ...cat, pillLabel: e.target.value };
                        setDraft({ ...draft, rules: next });
                      }}
                      className="w-32 rounded-xl border border-[#fbd0e0] bg-[#fff5f9] px-3 py-1.5 text-xs font-bold text-[#9c4c68]"
                    />
                    <input
                      type="text"
                      value={cat.title}
                      placeholder="ชื่อหัวข้อหมวดกฎ"
                      onChange={(e) => {
                        const next = [...draft.rules];
                        next[catIdx] = { ...cat, title: e.target.value };
                        setDraft({ ...draft, rules: next });
                      }}
                      className="min-w-48 flex-1 rounded-xl border border-[#cde6f8] bg-[#f8fcff] px-3 py-1.5 text-sm font-bold text-[#594145]"
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6e5559]">
                      <input
                        type="checkbox"
                        checked={Boolean(cat.defaultOpen)}
                        onChange={(e) => {
                          const next = [...draft.rules];
                          next[catIdx] = { ...cat, defaultOpen: e.target.checked };
                          setDraft({ ...draft, rules: next });
                        }}
                      />
                      กางเปิดอัตโนมัติ
                    </label>

                    <button
                      type="button"
                      onClick={() => {
                        if (!window.confirm(`ลบหมวด "${cat.title}" หรือไม่?`)) return;
                        const next = draft.rules.filter((_, i) => i !== catIdx);
                        setDraft({ ...draft, rules: next });
                      }}
                      className="cursor-pointer rounded-full p-1.5 text-[#9c4c68] hover:bg-[#ffe6f0]"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                </div>

                {cat.sections.map((sec, sIdx) => (
                  <div
                    key={sec.id}
                    className="flex flex-col gap-2 rounded-2xl border border-[#cde6f8] bg-[#f8fcff] p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <input
                        type="text"
                        value={sec.heading}
                        placeholder="ชื่อป้ายหัวข้อย่อย (เว้นว่างได้หากไม่มีหัวข้อย่อย)"
                        onChange={(e) => {
                          const nextRules = [...draft.rules];
                          const nextSecs = [...cat.sections];
                          nextSecs[sIdx] = { ...sec, heading: e.target.value };
                          nextRules[catIdx] = { ...cat, sections: nextSecs };
                          setDraft({ ...draft, rules: nextRules });
                        }}
                        className="flex-1 rounded-xl border border-[#cde6f8] bg-white px-3 py-1.5 text-xs font-bold text-[#467a99]"
                      />
                      {cat.sections.length > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            const nextRules = [...draft.rules];
                            const nextSecs = cat.sections.filter((_, i) => i !== sIdx);
                            nextRules[catIdx] = { ...cat, sections: nextSecs };
                            setDraft({ ...draft, rules: nextRules });
                          }}
                          className="cursor-pointer p-1 text-[#9c4c68]"
                          title="ลบหัวข้อย่อย"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      )}
                    </div>

                    <textarea
                      rows={Math.max(3, sec.items.length + 1)}
                      value={sec.items.join('\n')}
                      placeholder="พิมพ์กฎบรรทัดละ 1 ข้อ..."
                      onChange={(e) => {
                        const nextRules = [...draft.rules];
                        const nextSecs = [...cat.sections];
                        nextSecs[sIdx] = { ...sec, items: e.target.value.split('\n') };
                        nextRules[catIdx] = { ...cat, sections: nextSecs };
                        setDraft({ ...draft, rules: nextRules });
                      }}
                      className="rounded-xl border border-[#cde6f8] bg-white p-3 text-xs leading-relaxed text-[#594145]"
                    />
                  </div>
                ))}

                <button
                  type="button"
                  onClick={() => {
                    const nextRules = [...draft.rules];
                    nextRules[catIdx] = {
                      ...cat,
                      sections: [
                        ...cat.sections,
                        {
                          id: `sec-${Date.now()}`,
                          heading: 'หัวข้อย่อยใหม่',
                          items: ['รายละเอียดกฎ...'],
                        },
                      ],
                    };
                    setDraft({ ...draft, rules: nextRules });
                  }}
                  className="inline-flex w-fit cursor-pointer items-center gap-1 rounded-full bg-[#e5f4fc] px-3 py-1 text-xs font-semibold text-[#467a99]"
                >
                  <Plus className="size-3.5" />
                  เพิ่มกลุ่มหัวข้อย่อยในหมวดนี้
                </button>

                <label className="flex flex-col gap-1 text-xs font-bold text-[#8f4762]">
                  กล่องคำเตือนสีชมพูท้ายหมวด (บรรทัดละ 1 กล่อง เว้นว่างได้)
                  <textarea
                    rows={Math.max(2, cat.alerts.length)}
                    value={cat.alerts.join('\n')}
                    placeholder="เช่น การทำย้อนต้องทำจากรหัสที่ใช้เล่นเท่านั้น..."
                    onChange={(e) => {
                      const nextRules = [...draft.rules];
                      const lines = e.target.value
                        .split('\n')
                        .filter((line, idx, arr) => idx < arr.length - 1 || line !== '');
                      nextRules[catIdx] = { ...cat, alerts: lines };
                      setDraft({ ...draft, rules: nextRules });
                    }}
                    className="rounded-2xl border border-[#fbd0e0] bg-[#fff5f9] p-3 text-xs leading-relaxed text-[#594145]"
                  />
                </label>
              </section>
            ))}
          </div>
        )}

        {/* TAB 5: ความปลอดภัย / เปลี่ยนรหัสผ่าน */}
        {activeTab === 'security' && (
          <section className="pastel-card !p-5">
            <h2
              className="mb-1 text-base font-bold text-[#594145]"
              style={{ fontFamily: 'var(--font-cute)' }}
            >
              เปลี่ยนชื่อผู้ใช้และรหัสผ่านผู้ดูแล
            </h2>
            <p className="mb-4 text-xs text-[#856b70]">
              ใช้สำหรับเปลี่ยนข้อมูลเข้าสู่ระบบหน้า Admin ของเจ้าของร้าน
            </p>

            <form onSubmit={handleChangeCredentials} className="flex max-w-md flex-col gap-3.5">
              <label className="flex flex-col gap-1 text-xs font-semibold text-[#6e5559]">
                ชื่อผู้ใช้แอดมิน (Username)
                <input
                  type="text"
                  required
                  minLength={3}
                  value={newUsername}
                  onChange={(e) => setNewUsername(e.target.value)}
                  className="rounded-2xl border border-[#cde6f8] bg-[#f8fcff] px-3.5 py-2 text-sm text-[#594145]"
                />
              </label>

              <label className="flex flex-col gap-1 text-xs font-semibold text-[#6e5559]">
                รหัสผ่านปัจจุบัน (ยืนยันตัวตน)
                <input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="rounded-2xl border border-[#cde6f8] bg-[#f8fcff] px-3.5 py-2 text-sm text-[#594145]"
                />
              </label>

              <label className="flex flex-col gap-1 text-xs font-semibold text-[#6e5559]">
                รหัสผ่านใหม่ (อย่างน้อย 8 ตัวอักษร — เว้นว่างได้หากต้องการเปลี่ยนแค่ชื่อผู้ใช้)
                <input
                  type="password"
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="rounded-2xl border border-[#cde6f8] bg-[#f8fcff] px-3.5 py-2 text-sm text-[#594145]"
                />
              </label>

              <button
                type="submit"
                disabled={changingCreds}
                className="pastel-action-btn pastel-btn-pink mt-1 !w-fit !px-5 !py-2.5 disabled:opacity-60"
              >
                {changingCreds && <Loader2 className="size-3.5 animate-spin" />}
                อัปเดตรหัสผ่านแอดมิน
              </button>
            </form>
          </section>
        )}
      </main>
    </div>
  );
}
