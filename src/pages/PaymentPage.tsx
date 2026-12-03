import { Download, Heart, QrCode } from 'lucide-react';
import { CopyButton } from '../components/CopyButton';
import { KawaiiShell } from '../components/KawaiiShell';
import { useSiteConfig } from '../context/SiteConfigContext';

export function PaymentPage() {
  const { config } = useSiteConfig();
  const { payment } = config;
  const activeAccounts = payment.accounts.filter((a) => a.enabled);

  return (
    <KawaiiShell
      bannerPrefix="how 2 pay"
      bannerTitle="PAYMENT"
      mascotSticker="/images/stickers/biscuit.png"
      leftPeeker="/images/stickers/scoop.png"
      rightPeeker="/images/stickers/pudding.png"
      pageSubtitle="ช่องทางชำระเงิน · ค่าธรรมเนียม & กฎการโอน"
      showSubnav
    >
      <div className="flex flex-col gap-3.5">
        {/* การ์ดที่ 1: ช่องทางการโอนเงิน */}
        <section className="pastel-card">
          <h2
            className="mb-3 flex items-center gap-1.5 text-sm font-bold text-[#594145]"
            style={{ fontFamily: 'var(--font-cute)' }}
          >
            <span>ช่องทางการโอนเงิน</span>
            <Heart className="size-3.5 fill-[#9fd3f0] text-[#9fd3f0]" />
          </h2>

          {activeAccounts.length === 0 ? (
            <p className="rounded-2xl bg-[#f3f9fd] p-3.5 text-center text-xs text-[#856b70]">
              ยังไม่มีรายการบัญชีที่เปิดแสดงผล
            </p>
          ) : (
            <div className="flex flex-col gap-2.5">
              {activeAccounts.map((acc) => {
                const isPink = acc.badgeColor === 'pink';
                return (
                  <div
                    key={acc.id}
                    className={`flex items-center justify-between gap-3 rounded-2xl border-2 border-dashed p-3.5 ${
                      isPink
                        ? 'border-[#fbd0e0] bg-[#fff5f9]'
                        : 'border-[#c5e5f8] bg-[#f1f9fd]'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold text-[#856b70]">
                        {acc.channelName}
                      </p>
                      <p
                        className={`mt-0.5 text-base font-bold tracking-wide tabular-nums ${
                          isPink ? 'text-[#9c4c68]' : 'text-[#3f6f8c]'
                        }`}
                      >
                        {acc.accountNumber}
                      </p>
                      {acc.accountName && (
                        <p className="truncate text-xs text-[#6e5559]">{acc.accountName}</p>
                      )}
                    </div>

                    <CopyButton
                      value={acc.accountNumber}
                      ariaLabel={`คัดลอกเลข ${acc.channelName}`}
                      toastLabel={`คัดลอกเลข ${acc.channelName} "${acc.accountNumber}" เรียบร้อยแล้ว ♡`}
                      variant={isPink ? 'pink' : 'blue'}
                    />
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* การ์ดที่ 2: สแกน QR Code ชำระเงิน */}
        <section className="pastel-card pastel-card-pink flex flex-col items-center gap-3 text-center">
          <h2
            className="flex items-center gap-1.5 text-sm font-bold text-[#594145]"
            style={{ fontFamily: 'var(--font-cute)' }}
          >
            <span>สแกน QR Code ชำระเงิน</span>
            <Heart className="size-3.5 fill-[#f6b0c9] text-[#f6b0c9]" />
          </h2>

          {payment.qrImageUrl ? (
            <>
              <div className="w-full max-w-[240px] overflow-hidden rounded-2xl border-2 border-dashed border-[#fbd0e0] bg-white p-2">
                <img
                  src={payment.qrImageUrl}
                  alt="QR Code สำหรับชำระเงิน"
                  className="h-auto w-full rounded-xl object-contain"
                />
              </div>
              <a
                href={payment.qrImageUrl}
                download="qr-payment-zaint.png"
                className="pastel-action-btn pastel-btn-duo !px-5 !py-2"
              >
                <Download className="size-4" />
                <span>บันทึกรูป QR Code</span>
              </a>
            </>
          ) : (
            <div className="flex w-full flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-[#cbe6f8] bg-gradient-to-b from-[#f4fafe] to-[#fff6f9] px-4 py-6">
              <div className="flex size-12 items-center justify-center rounded-2xl bg-white text-[#6ca8cc] shadow-xs">
                <QrCode className="size-6" />
              </div>
              <p
                className="text-sm font-bold text-[#594145]"
                style={{ fontFamily: 'var(--font-cute)' }}
              >
                รออัปโหลดรูป QR Code รับเงิน
              </p>
              <p className="text-xs text-[#856b70]">
                เจ้าของร้านสามารถเพิ่มรูป QR Code ได้ที่ปุ่ม &ldquo;หลังบ้าน&rdquo; ด้านล่าง
              </p>
            </div>
          )}
        </section>

        {/* การ์ดที่ 3: ค่าธรรมเนียมวอเลท (หัวตารางพาสเทลละมุน) */}
        {payment.walletFees.length > 0 && (
          <section className="pastel-card">
            <h2
              className="mb-3 flex items-center gap-1.5 text-sm font-bold text-[#594145]"
              style={{ fontFamily: 'var(--font-cute)' }}
            >
              <span>ค่าธรรมเนียมวอเลท</span>
              <Heart className="size-3.5 fill-[#9fd3f0] text-[#9fd3f0]" />
            </h2>

            <div className="overflow-hidden rounded-2xl border border-[#d5e9f8]">
              <table className="w-full text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-[#d5e9f8] bg-gradient-to-r from-[#dff1fc] to-[#ffe4ef] text-[#594145]">
                    <th
                      className="px-4 py-2.5 text-left font-bold"
                      style={{ fontFamily: 'var(--font-cute)' }}
                    >
                      ยอดโอน (บาท)
                    </th>
                    <th
                      className="px-4 py-2.5 text-right font-bold"
                      style={{ fontFamily: 'var(--font-cute)' }}
                    >
                      ค่าธรรมเนียม
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {payment.walletFees.map((row, idx) => (
                    <tr
                      key={row.id}
                      className={idx % 2 === 0 ? 'bg-[#f6fbfe]' : 'bg-[#fff9fb]'}
                    >
                      <td className="px-4 py-1.5 text-[#594145] tabular-nums">{row.range}</td>
                      <td className="px-4 py-1.5 text-right font-bold text-[#9c4c68] tabular-nums">
                        {row.fee}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* การ์ดที่ 4: กฎการโอน */}
        {payment.transferRules.length > 0 && (
          <section className="pastel-card pastel-card-pink">
            <h2
              className="mb-3 flex items-center gap-1.5 text-sm font-bold text-[#594145]"
              style={{ fontFamily: 'var(--font-cute)' }}
            >
              <span>กฎการโอนเงิน</span>
              <Heart className="size-3.5 fill-[#f6b0c9] text-[#f6b0c9]" />
            </h2>

            <ol className="flex flex-col gap-2">
              {payment.transferRules.map((rule, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 text-xs leading-relaxed text-[#594145] sm:text-sm"
                >
                  <span
                    className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                      idx % 2 === 0
                        ? 'bg-[#e3f3fc] text-[#467a99]'
                        : 'bg-[#ffe6f0] text-[#9c4c68]'
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <span>{rule}</span>
                </li>
              ))}
            </ol>
          </section>
        )}
      </div>
    </KawaiiShell>
  );
}
