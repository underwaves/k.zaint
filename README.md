# @Zaint — เว็บไซต์รับกลางเดิมพัน & ระบบหลังบ้าน (Cloudflare Workers + D1)

เว็บไซต์สไตล์พาสเทล **ฟ้า–ชมพู** อ้างอิงโครงสร้างและลูกเล่นจากเว็บต้นแบบ รองรับทั้งหน้าบ้าน (`Home`, `Payment`, `Contact`, `Rules`, ปุ่มเล่นเพลงประกอบ, นาฬิกาเรียลไทม์, คัดลอกเลขบัญชี/ลิงก์) และหน้าหลังบ้าน (`/admin`) สำหรับเจ้าของร้านเข้าไปแก้ไขข้อมูลเองได้ตลอดเวลา

## โครงสร้างหน้าเว็บไซต์
- `/` — หน้าแรก (แบนเนอร์กระต่ายขนมหวาน/แบนเนอร์อัปโหลดเอง, ประกาศจากทางร้าน, เมนูหลัก 2×2)
- `/payment` — ช่องทางชำระเงิน, รูปสแกน QR Code พร้อมปุ่มบันทึกรูป, ตารางค่าธรรมเนียมวอเลท และกฎการโอน
- `/contact` — ช่องทางติดต่อครบทั้ง **Discord, LINE, Facebook, Instagram** (พร้อมปุ่มเปิดลิงก์และคัดลอก)
- `/rules` — กฎกลางและกฎปืน, กฎเช็ก, กรณีติดดำหรือโดนแบน, กฎค้านและร่างสิง, กฎเพิ่มเติมเกี่ยวกับการเช็ก
- `/admin` — ระบบหลังบ้านสำหรับล็อกอินแก้ไขข้อมูลร้าน บัญชี รูป QR รูปแบนเนอร์/โลโก้ เพลงประกอบ ลิงก์ติดต่อ กฎทั้งหมด และเปลี่ยนรหัสผ่านแอดมิน

## การรันทดสอบในเครื่อง (Local Development)

1. ตั้งค่ารหัสผ่านแอดมินเริ่มต้นในไฟล์ `.dev.vars` (คัดลอกจาก `.dev.vars.example`):
   ```ini
   ADMIN_BOOTSTRAP_USERNAME=admin
   ADMIN_BOOTSTRAP_PASSWORD=ตั้งรหัสผ่านอย่างน้อย6ตัวอักษร
   ```
2. รันเซิร์ฟเวอร์พัฒนา:
   ```bash
   npm run dev
   ```

## การนำขึ้นใช้งานจริงบน Cloudflare Workers (Production Deploy)

1. สร้างฐานข้อมูล Cloudflare D1 (หากยังไม่ได้สร้าง) หรือให้ Wrangler จัดการอัตโนมัติ:
   ```bash
   npx wrangler d1 create zaint-db
   ```
   นำ `database_id` ที่ได้มาใส่ใน `wrangler.jsonc` ใต้ `d1_databases` (หรือปล่อยให้ Wrangler v4 auto-provision ตอน deploy)
2. รัน Migration ตารางฐานข้อมูลบน Remote D1:
   ```bash
   npm run db:migrate:remote
   ```
3. ตั้งรหัสผ่านเริ่มต้นสำหรับแอดมินผ่าน Wrangler Secret (ห้ามใส่รหัสผ่านในโค้ด):
   ```bash
   npx wrangler secret put ADMIN_BOOTSTRAP_PASSWORD
   ```
4. Build และ Deploy ขึ้น Cloudflare Workers:
   ```bash
   npm run deploy
   ```
