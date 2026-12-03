import { useEffect, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ChevronLeft,
  Home,
  MessageCircleHeart,
  Music2,
  Pause,
  ScrollText,
  Settings,
  Share2,
  Wallet,
} from 'lucide-react';
import { useSiteConfig } from '../context/SiteConfigContext';

interface KawaiiShellProps {
  children: ReactNode;
  bannerPrefix?: string;
  bannerTitle?: string;
  mascotSticker?: string;
  leftPeeker?: string;
  rightPeeker?: string;
  pageSubtitle?: string;
  showSubnav?: boolean;
}

const FALLING_STICKERS = [
  { cls: 'fm-1', src: '/images/stickers/parfait.png' },
  { cls: 'fm-2', src: '/images/stickers/macarons.png' },
  { cls: 'fm-3', src: '/images/stickers/biscuit.png' },
  { cls: 'fm-4', src: '/images/stickers/scoop.png' },
  { cls: 'fm-5', src: '/images/stickers/crepe.png' },
  { cls: 'fm-6', src: '/images/stickers/pudding.png' },
  { cls: 'fm-7', src: '/images/stickers/dango.png' },
  { cls: 'fm-8', src: '/images/stickers/macarons.png' },
  { cls: 'fm-9', src: '/images/stickers/pudding.png' },
  { cls: 'fm-10', src: '/images/stickers/biscuit.png' },
];

const BUNNY_QUOTES = [
  'พร้อมรับกลางเดิมพัน ทักเช็กคิวได้ตลอดเลยน้า ♡',
  'ฟีฟาย · เปส · เป่า · แคง · บอล ครบจบในที่เดียว ✦',
  'รับส่งของขวัญ & บัตรเปลี่ยนชื่อด้วยนะคะ ♡',
  'อย่าลืมแจ้งกฎก่อนกดทุกครั้งเพื่อความไวในการตัดสินน้า~',
];

function formatClock(d: Date): string {
  return d.toLocaleTimeString('th-TH', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

export function KawaiiShell({
  children,
  bannerPrefix,
  bannerTitle,
  mascotSticker = '/images/stickers/parfait.png',
  leftPeeker = '/images/stickers/biscuit.png',
  rightPeeker = '/images/stickers/macarons.png',
  pageSubtitle,
  showSubnav = false,
}: KawaiiShellProps) {
  const {
    config,
    toastMessage,
    toastVisible,
    showToast,
    musicPlaying,
    toggleMusic,
  } = useSiteConfig();
  const { pathname } = useLocation();
  const { store } = config;

  const [quoteIdx, setQuoteIdx] = useState(0);
  const [clock, setClock] = useState(() => formatClock(new Date()));

  useEffect(() => {
    const id = window.setInterval(() => setClock(formatClock(new Date())), 15000);
    return () => window.clearInterval(id);
  }, []);

  const displayPrefix = bannerPrefix || store.bannerPrefix || 'sweet middleman';
  const displayTitle = bannerTitle || store.bannerTitle || store.name;
  const hasCustomLogo = Boolean(store.logoImageUrl) && pathname === '/';
  const avatarSrc = hasCustomLogo ? store.logoImageUrl : mascotSticker;

  const handleShare = async () => {
    const shareData = {
      title: `${store.name} ♡ รับกลางเดิมพัน`,
      text: store.description,
      url: window.location.href,
    };
    if (navigator.share) {
      try {
        await navigator.share(shareData);
        return;
      } catch {
        // user cancelled -> copy instead
      }
    }
    try {
      await navigator.clipboard.writeText(window.location.href);
      showToast(`คัดลอกลิงก์ร้าน ${store.name} เรียบร้อยแล้ว ♡`);
    } catch {
      showToast('คัดลอกลิงก์เรียบร้อยแล้ว ♡');
    }
  };

  return (
    <div className="zaint-viewport">
      {/* พื้นหลังลายจุดพาสเทลนุ่ม ๆ + สติกเกอร์กระต่ายขนมหวานลอยลงมา */}
      <div className="ambient-bg" aria-hidden="true">
        <div className="bg-dot-grid" />
        <div className="cloud cloud-1" />
        <div className="cloud cloud-2" />
        <div className="cloud cloud-3" />

        <span className="bg-glint glint-1">✦</span>
        <span className="bg-glint glint-2">♡</span>
        <span className="bg-glint glint-3">✧</span>
        <span className="bg-glint glint-4">✦</span>
        <span className="bg-glint glint-5">♡</span>
        <span className="bg-glint glint-6">✧</span>

        <div className="falling-layer">
          {FALLING_STICKERS.map((item) => (
            <img
              key={item.cls}
              className={`fall-mini ${item.cls}`}
              src={item.src}
              alt=""
              loading="lazy"
            />
          ))}
        </div>
      </div>

      {/* หน้าต่างร้านคาเฟ่พาสเทลเอกลักษณ์เฉพาะ @Zaint */}
      <main className="zaint-window" aria-label={`เว็บไซต์ร้าน ${store.name}`}>
        {/* หลังคากันสาดคาเฟ่ลายทาง พาสเทลฟ้า-ครีม-ชมพู */}
        <div className="cafe-awning-wrap" aria-hidden="true">
          <div className="cafe-awning-stripes" />
          <div className="cafe-awning-valance" />
        </div>

        {/* ส่วนหัวหน้าต่างร้าน + มาสคอตกระต่าย + ป้ายชื่อร้าน */}
        <header className="zaint-header-stage">
          {store.bannerImageUrl && (
            <img
              src={store.bannerImageUrl}
              alt=""
              aria-hidden="true"
              className="zaint-header-custom-bg"
            />
          )}

          {/* แถบสถานะด้านบน (ย้อนกลับ / สถานะเปิดร้าน + เวลา / ปุ่มเพลง) */}
          <div className="stage-top-bar">
            {showSubnav ? (
              <Link to="/" className="pastel-chip-btn">
                <ChevronLeft className="size-3.5 text-[#8f4762]" />
                <span>หน้าแรก</span>
              </Link>
            ) : (
              <span className="status-open-pill">
                <span className="status-dot" aria-hidden="true" />
                <span>OPEN · {clock}</span>
              </span>
            )}

            <button
              type="button"
              onClick={() => void toggleMusic()}
              aria-pressed={musicPlaying}
              aria-label={musicPlaying ? 'หยุดเพลง' : 'เปิดเพลง'}
              className="pastel-chip-btn"
            >
              {musicPlaying ? (
                <>
                  <Pause className="size-3.5 text-[#a85472]" />
                  <span>หยุดเพลง</span>
                </>
              ) : (
                <>
                  <Music2 className="size-3.5 text-[#467a99]" />
                  <span>เปิดเพลง</span>
                </>
              )}
            </button>
          </div>

          {/* เวทีมาสคอตกระต่ายขนมหวาน + บอลลูนคำพูดกดเปลี่ยนข้อความได้ */}
          <div className="mascot-showcase">
            {!showSubnav && (
              <button
                type="button"
                onClick={() => setQuoteIdx((i) => (i + 1) % BUNNY_QUOTES.length)}
                title="คลิกเพื่อดูข้อความจากน้องกระต่าย"
                className="speech-bubble-btn"
              >
                {BUNNY_QUOTES[quoteIdx]}
              </button>
            )}

            <div className="mascot-stage-row">
              <img
                src={leftPeeker}
                alt=""
                aria-hidden="true"
                className="side-peeker left"
              />

              <Link to="/" aria-label={`หน้าแรก ${store.name}`} className="block">
                <div className={`mascot-arch-frame ${hasCustomLogo ? 'is-cover' : ''}`}>
                  <img src={avatarSrc} alt={`มาสคอตร้าน ${store.name}`} loading="eager" />
                </div>
              </Link>

              <img
                src={rightPeeker}
                alt=""
                aria-hidden="true"
                className="side-peeker right"
              />
            </div>

            {/* ป้ายไม้พาสเทลชื่อร้าน */}
            <div className="signboard-plaque">
              <span className="signboard-eyebrow">{displayPrefix}</span>
              <h1 className="signboard-title">{displayTitle}</h1>
            </div>
          </div>
        </header>

        {/* ส่วนเนื้อหาสมุดโน้ตตารางพาสเทล */}
        <section className="zaint-body">
          {showSubnav && (
            <>
              <nav className="subnav-pills" aria-label="สลับหน้าเมนูหลัก">
                <Link
                  to="/"
                  className={`subnav-pill ${pathname === '/' ? 'is-active' : ''}`}
                >
                  <Home className="size-3.5" />
                  หน้าแรก
                </Link>
                <Link
                  to="/payment"
                  className={`subnav-pill ${pathname === '/payment' ? 'is-active' : ''}`}
                >
                  <Wallet className="size-3.5" />
                  ชำระเงิน
                </Link>
                <Link
                  to="/contact"
                  className={`subnav-pill ${pathname === '/contact' ? 'is-active' : ''}`}
                >
                  <MessageCircleHeart className="size-3.5" />
                  ติดต่อ
                </Link>
                <Link
                  to="/rules"
                  className={`subnav-pill ${pathname === '/rules' ? 'is-active' : ''}`}
                >
                  <ScrollText className="size-3.5" />
                  กฎกลาง
                </Link>
              </nav>

              {pageSubtitle && (
                <div className="mb-3.5 text-center">
                  <span className="announcement-tag">{pageSubtitle}</span>
                </div>
              )}
            </>
          )}

          {children}
        </section>

        {/* ส่วนท้ายถาดขนมกระต่ายพาสเทล */}
        <footer className="zaint-footer">
          <div className="dessert-shelf" aria-hidden="true">
            <img className="shelf-item shelf-1" src="/images/stickers/parfait.png" alt="" />
            <img className="shelf-item shelf-2" src="/images/stickers/biscuit.png" alt="" />
            <img className="shelf-item shelf-3" src="/images/stickers/pudding.png" alt="" />
            <img className="shelf-item shelf-4" src="/images/stickers/dango.png" alt="" />
          </div>

          <div className="footer-actions">
            <button
              type="button"
              onClick={() => void handleShare()}
              className="pastel-action-btn pastel-btn-sky"
            >
              <Share2 className="size-3.5" />
              <span>แชร์หน้าเว็บ</span>
            </button>

            <button
              type="button"
              onClick={() => void toggleMusic()}
              className="pastel-action-btn pastel-btn-pink"
            >
              {musicPlaying ? (
                <>
                  <Pause className="size-3.5" />
                  <span>หยุดเพลง</span>
                </>
              ) : (
                <>
                  <Music2 className="size-3.5" />
                  <span>เพลงประกอบ</span>
                </>
              )}
            </button>

            <Link
              to="/admin"
              className="pastel-action-btn"
              style={{
                border: '1.5px dashed #e9b8cb',
                background: 'rgba(255,255,255,0.88)',
                color: 'var(--ink-soft)',
              }}
              aria-label="เข้าสู่ระบบหลังบ้านเพื่อแก้ไขข้อมูล"
            >
              <Settings className="size-3.5" />
              <span>หลังบ้าน</span>
            </Link>
          </div>

          <p className="footer-credit">♡ {store.footerText} ♡</p>
        </footer>
      </main>

      {/* Pastel Toast Notification */}
      <div
        className={`pastel-toast ${toastVisible ? 'show' : ''}`}
        role="status"
        aria-live="polite"
      >
        {toastMessage}
      </div>
    </div>
  );
}
