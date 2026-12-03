import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Sparkles } from 'lucide-react';
import { KawaiiShell } from '../components/KawaiiShell';
import { useSiteConfig } from '../context/SiteConfigContext';

const SERVICE_TAGS = [
  { label: 'ฟีฟาย', tone: 'sky' },
  { label: 'เปส', tone: 'pink' },
  { label: 'เป่า', tone: 'sky' },
  { label: 'แคง', tone: 'pink' },
  { label: 'บอล', tone: 'sky' },
  { label: 'ส่งของขวัญ', tone: 'pink' },
  { label: 'บัตรเปลี่ยนชื่อ', tone: 'sky' },
] as const;

export function HomePage() {
  const { config } = useSiteConfig();
  const { store, payment, contacts, rules } = config;

  const activeAccountCount = payment.accounts.filter((a) => a.enabled).length;
  const activeContactCount = contacts.filter((c) => c.enabled).length;

  const isPlaceholderDiscord =
    !store.discordShareUrl ||
    store.discordShareUrl === 'https://discord.gg/' ||
    store.discordShareUrl === '#';

  return (
    <KawaiiShell
      bannerPrefix={store.bannerPrefix}
      bannerTitle={store.name}
      mascotSticker="/images/stickers/parfait.png"
      leftPeeker="/images/stickers/biscuit.png"
      rightPeeker="/images/stickers/macarons.png"
    >
      {/* กล่องประกาศร้านเส้นประพาสเทล */}
      <div className="announcement-box">
        <span className="announcement-tag">
          <Sparkles className="size-3 text-[#d97b9c]" />
          <span>{store.announcementBadge}</span>
        </span>
        <p className="announcement-desc">{store.description}</p>
      </div>

      {/* ป้ายเมนูบริการของร้าน @Zaint ให้รู้ทันทีว่ารับกลางอะไรบ้าง */}
      <div className="service-menu-chips" aria-label="รายการบริการของร้าน">
        {SERVICE_TAGS.map((tag) => (
          <span
            key={tag.label}
            className={`service-chip ${
              tag.tone === 'sky' ? 'service-chip-sky' : 'service-chip-pink'
            }`}
          >
            <span
              aria-hidden="true"
              className={tag.tone === 'sky' ? 'text-[#6cb4dc]' : 'text-[#e892b0]'}
            >
              ✦
            </span>
            {tag.label}
          </span>
        ))}
      </div>

      {/* ตั๋วคูปอง Discord แชร์จอ (Perforated Ticket เอกลักษณ์เฉพาะ @Zaint) */}
      {isPlaceholderDiscord ? (
        <Link to="/contact" className="discord-ticket">
          <span className="ticket-icon-box" aria-hidden="true">
            <img src="/images/stickers/dango.png" alt="" />
          </span>
          <span className="min-w-0 flex-1 text-left">
            <span
              className="block truncate text-sm font-bold text-[#594145]"
              style={{ fontFamily: 'var(--font-cute)' }}
            >
              Discord แชร์จอ
            </span>
            <span className="block truncate text-xs text-[#856b70]">
              {store.discordShareSubtitle}
            </span>
          </span>
          <span className="ticket-Action-pill inline-flex items-center gap-1">
            เข้าดิส <ArrowUpRight className="size-3.5" />
          </span>
        </Link>
      ) : (
        <a
          href={store.discordShareUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="discord-ticket"
        >
          <span className="ticket-icon-box" aria-hidden="true">
            <img src="/images/stickers/dango.png" alt="" />
          </span>
          <span className="min-w-0 flex-1 text-left">
            <span
              className="block truncate text-sm font-bold text-[#594145]"
              style={{ fontFamily: 'var(--font-cute)' }}
            >
              Discord แชร์จอ
            </span>
            <span className="block truncate text-xs text-[#856b70]">
              {store.discordShareSubtitle}
            </span>
          </span>
          <span className="ticket-Action-pill inline-flex items-center gap-1">
            เข้าดิส <ArrowUpRight className="size-3.5" />
          </span>
        </a>
      )}

      {/* Bento Grid 2 คอลัมน์: Payment (ฟ้าพาสเทลนม) & Contact (ชมพูพาสเทลนม) */}
      <nav aria-label="เมนูหลัก">
        <div className="bento-grid">
          <Link to="/payment" className="bento-card bento-sky">
            <div className="bento-sticker-bubble" aria-hidden="true">
              <img src="/images/stickers/biscuit.png" alt="" />
            </div>
            <span className="bento-title">ชำระเงิน</span>
            <span className="bento-sub">บัญชี · วอเลท & QR</span>
            <span className="bento-badge text-[#467a99]">
              {activeAccountCount > 0 ? `พร้อมโอน ${activeAccountCount} ช่องทาง` : 'ดูช่องทางโอน'} <ArrowRight className="size-3" />
            </span>
          </Link>

          <Link to="/contact" className="bento-card bento-pink">
            <div className="bento-sticker-bubble" aria-hidden="true">
              <img src="/images/stickers/pudding.png" alt="" />
            </div>
            <span className="bento-title">ช่องทางติดต่อ</span>
            <span className="bento-sub">Discord · LINE · FB · IG</span>
            <span className="bento-badge text-[#a85472]">
              ครบ {activeContactCount} ช่องทาง <ArrowRight className="size-3" />
            </span>
          </Link>
        </div>

        {/* การ์ดใหญ่อ่านกฎกลาง พร้อมปุ่มกดข้ามไปหมวดกฎที่ต้องการได้ทันที */}
        <div className="rules-wide-card">
          <Link to="/rules" className="flex items-center gap-3 text-left no-underline">
            <div className="bento-sticker-bubble !mb-0 shrink-0" aria-hidden="true">
              <img src="/images/stickers/crepe.png" alt="" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="bento-title">แจ้งกฎกลาง & กฎการเช็ก</span>
                <span
                  className="inline-flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-bold text-[#a85472]"
                  style={{ fontFamily: 'var(--font-cute)' }}
                >
                  อ่านทั้งหมด <ArrowRight className="size-3" />
                </span>
              </div>
              <p className="mt-0.5 text-xs text-[#856b70]">
                รวมกฎปืน กฎเช็ก ติดดำ/แบน และกฎค้าน พร้อมช่องค้นหากฎด่วน
              </p>
            </div>
          </Link>

          {/* ปุ่มลัดเจาะเข้าแต่ละหมวดกฎโดยตรง */}
          <div className="mt-3 flex flex-wrap gap-1.5 border-t border-dashed border-[#ebd5e2] pt-2.5">
            {rules.map((cat, idx) => (
              <Link
                key={cat.id}
                to={`/rules#${cat.id}`}
                style={{ fontFamily: 'var(--font-cute)' }}
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold no-underline transition-transform hover:-translate-y-0.5 ${
                  idx % 2 === 0
                    ? 'border-[#fbd0e0] bg-white/90 text-[#9c4c68]'
                    : 'border-[#c5e5f8] bg-white/90 text-[#467a99]'
                }`}
              >
                #{cat.pillLabel}
              </Link>
            ))}
          </div>
        </div>
      </nav>

      {/* ขั้นตอนการใช้บริการคนกลาง 3 ขั้นตอนสั้น ๆ */}
      <section className="steps-mini-strip" aria-label="ขั้นตอนการใช้บริการ">
        <div className="step-mini-item">
          <span className="step-num-pill bg-[#e5f4fc] text-[#467a99]">STEP 01</span>
          <span
            className="text-xs font-bold text-[#594145]"
            style={{ fontFamily: 'var(--font-cute)' }}
          >
            แจ้งกฎก่อนกด
          </span>
          <span className="text-[10px] text-[#856b70]">ตกลงกฎในกลุ่มให้ครบ</span>
        </div>

        <div className="step-mini-item">
          <span className="step-num-pill bg-[#fff0f5] text-[#a85472]">STEP 02</span>
          <span
            className="text-xs font-bold text-[#594145]"
            style={{ fontFamily: 'var(--font-cute)' }}
          >
            โอนยอดเข้ากลาง
          </span>
          <span className="text-[10px] text-[#856b70]">พร้อมเพย์ / วอเลท</span>
        </div>

        <div className="step-mini-item">
          <span className="step-num-pill bg-[#e5f4fc] text-[#467a99]">STEP 03</span>
          <span
            className="text-xs font-bold text-[#594145]"
            style={{ fontFamily: 'var(--font-cute)' }}
          >
            จบเกมรับยอดไว
          </span>
          <span className="text-[10px] text-[#856b70]">ตัดสินโปร่งใสตามกฎ</span>
        </div>
      </section>
    </KawaiiShell>
  );
}
