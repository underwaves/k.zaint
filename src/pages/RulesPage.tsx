import { useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  ChevronDown,
  ChevronsDownUp,
  ChevronsUpDown,
  Heart,
  Search,
  TriangleAlert,
  X,
} from 'lucide-react';
import { KawaiiShell } from '../components/KawaiiShell';
import { useSiteConfig } from '../context/SiteConfigContext';

export function RulesPage() {
  const { config } = useSiteConfig();
  const { hash } = useLocation();
  const categories = config.rules;

  const [query, setQuery] = useState('');
  const [openMap, setOpenMap] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    categories.forEach((cat, index) => {
      initial[cat.id] = cat.defaultOpen ?? index === 0;
    });
    return initial;
  });

  // รองรับการกดปุ่มลัดจากหน้าแรก เช่น /rules#ban ให้กางหมวดนั้นอัตโนมัติ
  useEffect(() => {
    if (!hash) return;
    const targetId = decodeURIComponent(hash.replace('#', ''));
    if (targetId) {
      setOpenMap((prev) => ({ ...prev, [targetId]: true }));
    }
  }, [hash]);

  const normalizedQuery = query.trim().toLowerCase();

  const filteredCategories = useMemo(() => {
    if (!normalizedQuery) return categories;
    return categories
      .map((cat) => {
        const titleMatched =
          cat.title.toLowerCase().includes(normalizedQuery) ||
          cat.pillLabel.toLowerCase().includes(normalizedQuery);

        const sections = titleMatched
          ? cat.sections
          : cat.sections
              .map((sec) => ({
                ...sec,
                items: sec.items.filter(
                  (item) =>
                    item.toLowerCase().includes(normalizedQuery) ||
                    sec.heading.toLowerCase().includes(normalizedQuery)
                ),
              }))
              .filter((sec) => sec.items.length > 0);

        const alerts = titleMatched
          ? cat.alerts
          : cat.alerts.filter((a) => a.toLowerCase().includes(normalizedQuery));

        if (!titleMatched && sections.length === 0 && alerts.length === 0) {
          return null;
        }

        return {
          ...cat,
          sections,
          alerts,
        };
      })
      .filter((c): c is NonNullable<typeof c> => c !== null);
  }, [categories, normalizedQuery]);

  const allOpen = categories.every((cat) => Boolean(openMap[cat.id]));

  const toggleAll = () => {
    const nextState = !allOpen;
    const next: Record<string, boolean> = {};
    categories.forEach((cat) => {
      next[cat.id] = nextState;
    });
    setOpenMap(next);
  };

  const jumpToCategory = (id: string) => {
    setQuery('');
    setOpenMap((prev) => ({ ...prev, [id]: true }));
    window.setTimeout(() => {
      const el = document.getElementById(id);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 30);
  };

  return (
    <KawaiiShell
      bannerPrefix="central rules"
      bannerTitle="RULES"
      mascotSticker="/images/stickers/crepe.png"
      leftPeeker="/images/stickers/parfait.png"
      rightPeeker="/images/stickers/scoop.png"
      pageSubtitle="แจ้งกฎกลาง · กฎเช็ก · ติดดำ/แบน & กฎค้านครบทุกหมวด"
      showSubnav
    >
      {/* ช่องค้นหากฎด่วน (เอกลักษณ์ใช้งานจริงสำหรับเช็กกฎระหว่างแข่ง) */}
      <div className="relative mb-3">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#856b70]" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="ค้นหากฎด่วน เช่น สกินปืน, แบตหมุน, ร่างสิง, gbox..."
          aria-label="ค้นหากฎของร้าน"
          className="w-full rounded-full border-1.5 border-[#cde6f8] bg-white py-2 pr-9 pl-9.5 text-xs text-[#594145] shadow-xs outline-none placeholder:text-[#a28b8f] focus:border-[#f4b0c8]"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="ล้างคำค้นหา"
            className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-[#856b70] hover:text-[#594145]"
          >
            <X className="size-4" />
          </button>
        )}
      </div>

      {/* แถบปุ่มลัดหมวดหมู่กฎ + ปุ่มเปิดดูทั้งหมด */}
      <div className="mb-3.5 flex flex-wrap items-center justify-center gap-1.5">
        {categories.map((cat, idx) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => jumpToCategory(cat.id)}
            style={{ fontFamily: 'var(--font-cute)' }}
            className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-bold transition-transform hover:-translate-y-0.5 ${
              idx % 2 === 0
                ? 'border-[#fbd0e0] bg-[#fff4f8] text-[#9c4c68]'
                : 'border-[#c5e5f8] bg-[#eef8fd] text-[#467a99]'
            }`}
          >
            {cat.pillLabel}
          </button>
        ))}

        {!normalizedQuery && (
          <button
            type="button"
            onClick={toggleAll}
            style={{ fontFamily: 'var(--font-cute)' }}
            className="pastel-action-btn pastel-btn-duo !px-3 !py-1 !text-xs"
          >
            {allOpen ? (
              <>
                <ChevronsDownUp className="size-3.5" />
                พับทั้งหมด
              </>
            ) : (
              <>
                <ChevronsUpDown className="size-3.5" />
                เปิดดูทั้งหมด
              </>
            )}
          </button>
        )}
      </div>

      {/* หมวดกฎแบบการ์ดเย็บขอบพาสเทล */}
      {filteredCategories.length === 0 ? (
        <div className="pastel-card py-6 text-center text-xs text-[#856b70]">
          ไม่พบข้อกฎที่ตรงกับคำว่า &ldquo;{query}&rdquo;
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {filteredCategories.map((cat, catIdx) => {
            const isOpen = normalizedQuery ? true : Boolean(openMap[cat.id]);
            const isBlueAccent = catIdx % 2 === 1;

            return (
              <details
                key={cat.id}
                id={cat.id}
                open={isOpen}
                onToggle={(e) => {
                  if (normalizedQuery) return;
                  const target = e.currentTarget;
                  setOpenMap((prev) => ({ ...prev, [cat.id]: target.open }));
                }}
                className={`group pastel-card scroll-mt-6 overflow-hidden !p-0 ${
                  isBlueAccent ? '' : 'pastel-card-pink'
                }`}
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-2.5 px-4 py-3.5 [&::-webkit-details-marker]:hidden">
                  <h2
                    className="flex items-center gap-1.5 text-sm font-bold text-[#594145]"
                    style={{ fontFamily: 'var(--font-cute)' }}
                  >
                    <span>{cat.title}</span>
                    <Heart
                      className={`size-3.5 shrink-0 ${
                        isBlueAccent
                          ? 'fill-[#9fd3f0] text-[#9fd3f0]'
                          : 'fill-[#f6b0c9] text-[#f6b0c9]'
                      }`}
                    />
                  </h2>
                  <ChevronDown
                    className={`size-4 shrink-0 transition-transform duration-200 group-open:rotate-180 ${
                      isBlueAccent ? 'text-[#6ba8cc]' : 'text-[#d982a2]'
                    }`}
                  />
                </summary>

                <div className="flex flex-col gap-3.5 border-t border-dashed border-[#e1eff9] px-4 pt-3 pb-4">
                  {cat.sections.map((sec, sIdx) => (
                    <div key={sec.id} className="flex flex-col gap-2">
                      {sec.heading && (
                        <h3
                          style={{ fontFamily: 'var(--font-cute)' }}
                          className={`w-fit rounded-full px-3 py-0.5 text-xs font-bold ${
                            (catIdx + sIdx) % 2 === 0
                              ? 'border border-[#fbd0e0] bg-[#fff2f7] text-[#9c4c68]'
                              : 'border border-[#c5e5f8] bg-[#eef8fd] text-[#467a99]'
                          }`}
                        >
                          {sec.heading}
                        </h3>
                      )}

                      <ul className="flex flex-col gap-1.5">
                        {sec.items.map((item, iIdx) => (
                          <li
                            key={iIdx}
                            className="flex items-start gap-2 text-xs leading-relaxed text-[#594145] sm:text-[13px]"
                          >
                            <span
                              aria-hidden="true"
                              className={`mt-0.5 shrink-0 font-bold ${
                                iIdx % 2 === 0 ? 'text-[#e592b0]' : 'text-[#7ab8dc]'
                              }`}
                            >
                              ✦
                            </span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}

                  {cat.alerts.length > 0 && (
                    <div className="flex flex-col gap-2 pt-0.5">
                      {cat.alerts.map((alertText, aIdx) => (
                        <p
                          key={aIdx}
                          className="flex items-start gap-2 rounded-2xl border-1.5 border-dashed border-[#f7bfd3] bg-gradient-to-r from-[#fff5f9] to-[#f1f9fd] p-3 text-xs leading-relaxed font-medium text-[#7c3e54]"
                        >
                          <TriangleAlert className="mt-0.5 size-4 shrink-0 text-[#d97b9c]" />
                          <span>{alertText}</span>
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              </details>
            );
          })}
        </div>
      )}
    </KawaiiShell>
  );
}
