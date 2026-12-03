import { ExternalLink } from 'lucide-react';
import { CopyButton } from '../components/CopyButton';
import { KawaiiShell } from '../components/KawaiiShell';
import { useSiteConfig } from '../context/SiteConfigContext';
import type { ContactPlatform } from '../config/site.config';

function getPlatformMeta(platform: ContactPlatform, index: number) {
  switch (platform) {
    case 'discord':
      return {
        tone: 'sky' as const,
        sticker: '/images/stickers/dango.png',
        badge: 'DISCORD',
      };
    case 'line':
      return {
        tone: 'pink' as const,
        sticker: '/images/stickers/pudding.png',
        badge: 'LINE',
      };
    case 'facebook':
      return {
        tone: 'sky' as const,
        sticker: '/images/stickers/biscuit.png',
        badge: 'FACEBOOK',
      };
    case 'instagram':
      return {
        tone: 'pink' as const,
        sticker: '/images/stickers/crepe.png',
        badge: 'INSTAGRAM',
      };
    default:
      return {
        tone: index % 2 === 0 ? ('sky' as const) : ('pink' as const),
        sticker: '/images/stickers/scoop.png',
        badge: 'CONTACT',
      };
  }
}

export function ContactPage() {
  const { config } = useSiteConfig();
  const activeContacts = config.contacts.filter((c) => c.enabled);

  return (
    <KawaiiShell
      bannerPrefix="let's chat"
      bannerTitle="CONTACT"
      mascotSticker="/images/stickers/pudding.png"
      leftPeeker="/images/stickers/macarons.png"
      rightPeeker="/images/stickers/dango.png"
      pageSubtitle="ช่องทางติดต่อ Discord · LINE · Facebook · Instagram"
      showSubnav
    >
      {activeContacts.length === 0 ? (
        <div className="pastel-card text-center text-xs text-[#856b70]">
          ยังไม่มีช่องทางติดต่อที่เปิดแสดงผล
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {activeContacts.map((item, idx) => {
            const meta = getPlatformMeta(item.platform, idx);
            const isSky = meta.tone === 'sky';
            const hasValidLink =
              Boolean(item.url) &&
              item.url !== 'https://discord.gg/' &&
              item.url !== 'https://facebook.com/' &&
              item.url !== 'https://instagram.com/';

            return (
              <section
                key={item.id}
                className={`flex flex-col gap-3 rounded-3xl border-2 border-white p-4 shadow-xs ${
                  isSky
                    ? 'bg-gradient-to-r from-[#edf7fd] to-[#f9fcff] ring-1 ring-[#cbe6f8]'
                    : 'bg-gradient-to-r from-[#fff3f8] to-[#fffbfd] ring-1 ring-[#fbd2e2]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-white p-2 shadow-xs">
                    <img
                      src={meta.sticker}
                      alt=""
                      aria-hidden="true"
                      className="h-full w-full object-contain"
                    />
                  </div>

                  <div className="min-w-0 flex-1 text-left">
                    <span
                      className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold tracking-wider ${
                        isSky
                          ? 'bg-[#dff1fc] text-[#467a99]'
                          : 'bg-[#ffe4ef] text-[#9c4c68]'
                      }`}
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      {meta.badge}
                    </span>
                    <p
                      className="mt-0.5 truncate text-base font-bold text-[#594145]"
                      style={{ fontFamily: 'var(--font-cute)' }}
                    >
                      {item.displayValue}
                    </p>
                    <p className="truncate text-xs text-[#856b70]">{item.label}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-white pt-2.5">
                  {hasValidLink ? (
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`pastel-action-btn ${
                        isSky ? 'pastel-btn-sky' : 'pastel-btn-pink'
                      }`}
                    >
                      <ExternalLink className="size-3.5" />
                      <span>{item.buttonText}</span>
                    </a>
                  ) : (
                    <span className="rounded-full bg-white/80 px-3 py-1 text-[11px] text-[#856b70]">
                      รอเพิ่มลิงก์จริงในหน้าหลังบ้าน
                    </span>
                  )}

                  <CopyButton
                    value={hasValidLink ? item.url : item.displayValue}
                    ariaLabel={`คัดลอก ${item.label}`}
                    label="คัดลอก"
                    toastLabel={`คัดลอก ${item.label} "${item.displayValue}" เรียบร้อยแล้ว ♡`}
                    variant={isSky ? 'blue' : 'pink'}
                  />
                </div>
              </section>
            );
          })}
        </div>
      )}
    </KawaiiShell>
  );
}
