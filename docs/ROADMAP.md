# Midgard Floor — Roadmap & Backlog

> อัปเดตล่าสุด: 2026-12-22 (v0.1.25 / Save v7 / 100 Map)

## Milestones ที่เสร็จสมบูรณ์
- [x] **M1 — Core Combat & 500 Floors (ขยายเป็น 1,000 ด่านแล้ว):** ลูปต่อสู้ 2D Pixel Art, 6 สเตตัส, 3 สกิลเริ่มต้น, Red Potion, เซฟเกม, ระบบชั้น และบอสประจำชั้น
- [x] **M2 — Offline Farming:** สูตรคำนวณฟาร์มออฟไลน์ (1 ชม. / 8 ชม.), หน้าต่างพักฟาร์ม, Welcome Back Modal
- [x] **M3.1 — Equipment & Bag:** อุปกรณ์ 4 ช่อง (ขยายเป็น 7 ช่องแล้ว), อาวุธเปลี่ยนรูปแบบตีปกติ (`melee`/`ranged`/`magic`), กระเป๋า 30 ช่อง, Migration เซฟ `v1 ➔ v2`
- [x] **M3.2 — Blacksmith, Magic & Biomes:** โรงตีเหล็ก (Enhance / Refine + Save Point + Protection), วัตถุดิบ & แร่ Ori/Eru, คทา & สกิลเวท (`Fire Bolt`, `Thunder Storm`, `Berserk Aura`), Blue Potion, เขตธีมฉาก (ขยายเป็น 10 เขตแล้ว), `dataRegistry.ts`, `AdminDashboardModal`, ผูก `MonsterPanel` กับแมพจริง, Migration เซฟ `v2 ➔ v3`
- [x] **M3.3 — Combat Overhaul, Job Lv, Classless Skills & Knight Theme:** ระบบระยะทาง `0–100` + มอนตีใกล้/ไกล + ฉากเลื่อน Parallax + สกิลหมู่ครบทุกสาย, กระเป๋ารวมช่อง + ตัวกรอง + Popup ขายด่วน, ระบบ `Job Lv` + หน้าต่างทักษะอิสระไร้สายอาชีพ (`โจมตี`/`ฟื้นฟู & บัฟ`/`Passive` + Keystone + Respec), Auto ได้ทุกสกิลที่ปลดล็อก + ปุ่มลัดกดมือ 4 ช่อง, ธีม Pixel ยุคอัศวิน (ปรับเป็น Warm Fantasy ใน `v0.1.9+`) + หลอด `EXP/JOB`, Migration เซฟ `v3 ➔ v4 ➔ v5`

- [x] **M4 — Online-Only, Cloud Save, Server Validation & Deploy:** บังคับ Login (`AuthGate`), ล็อกสิทธิ์ `player_saves` ให้ Client อ่านได้อย่างเดียว (`002_online_strict_rls.sql`), Edge Functions `game-action` (สร้าง/บันทึก/รีเซ็ตเซฟ + Anti-Cheat + Auto-save `60s`), `claim-offline` (Server Clock) และ `upgrade-gear` (Server RNG), กั้นสิทธิ์ `admin` (`user_roles`) / `monthly_pass` (`user_subscriptions`), และ Deploy ขึ้น GitHub + Cloudflare (`wrangler.jsonc`)

## Backlog: ปรับสมดุล & QoL
- [x] **Inventory Quick Sell:** เพิ่มปุ่มขายด่วนตามระดับความหายาก (`ขายขาว` / `ขายขาว+ฟ้า` โดยป้องกันไม่ขายชิ้นที่ตีบวกแล้ว)
- [x] **ขยายเป็น 100 Map / 1,000 ด่าน & 10 เขต (T1–T10):** รองรับ `1-1..100-10` และปิดดรอปอุปกรณ์ปกติ (`equipDropRate = 0`, `bossEquipDropRate = 0`) เพื่อเน้นคราฟต์ตาม Tier
- [x] **ปรับเพดาน Enhance เป็น Slot-bound +100:** ขยายจากเดิม +30 มาเป็น `MAX_ENHANCE_LEVEL = 100` ใน `src/data/upgrade.ts`
- [x] **โครงสร้างไฟล์เลเยอร์อุปกรณ์ & ไอคอนอุปกรณ์จริง (`v0.1.20`–`v0.1.24`):** เพิ่ม `layerManifest.json`, `customItemNames.json`, Fallback ตาม Tier, และคอมโพเนนต์ `ItemIcon` แสดงรูปอุปกรณ์จริงแทน Emoji
- [ ] **ระบบย่อยอุปกรณ์ (Salvage):** มีค่า `salvageRewards` ใน `src/data/balance.ts` แล้ว (ติดตามเชื่อมต่อ UI/ลูปการเล่นให้สมบูรณ์)
- [ ] **ทบทวนความคุ้มค่า Refine (+21 ถึง +40):** โบนัสคงที่ +8%/ขั้น แต่ช่วง +31..+40 โอกาสติด 5%–11.8% ใช้แร่ T4 7–8 ก้อน + 30,300–50,400 Zold และบางขั้นมีโอกาสลดระดับ 50% (พิจารณาปรับสเกลโบนัสหรือโอกาสติด)

## แผนระยะยาว (Post-M4)
- [x] **ขยายช่องอุปกรณ์:** เพิ่มช่อง `Wing`, `Hat`, `Pants` (ครบ 7 ช่องแล้ว; `wing` ใช้แร่ Ori, `hat`/`pants` ใช้แร่ Eru)
- [x] **งานภาพ — ระบบตัวละครซ้อนเลเยอร์ & ธีม UI (`v0.1.9`–`v0.1.24`):** ปรับธีมไม้-กระดาษเก่า (Warm Fantasy), สร้างแม่แบบ `docs/CHARACTER_LAYER_SPEC.md`, เชื่อมต่อชุดเลเยอร์จาก LPC (`public/assets/layers/` 25 ไฟล์ PNG) และเพิ่มระบบ `ItemIcon`
- [x] **เครื่องมือจัดการข้อมูลบนเครื่อง (`v0.1.5`–`v0.1.21`):** สร้าง `admin.html` + `start-admin.bat` แก้ไขข้อมูลลง `src/data/gameConfig.json`, `layerManifest.json`, `customItemNames.json` ได้จากเครื่อง
- [ ] **งานภาพและเสียงต่อยอด:** คัดเลือก/จัดหาชุดภาพจริง (LPC เพิ่มเติม / Asset Pack / จ้างนักวาด) ตาม `docs/CHARACTER_LAYER_SPEC.md`, แสดงเครดิตผู้วาดในเมนู About (หากใช้ LPC เชิงพาณิชย์), อัปเกรดมอนสเตอร์/ไอคอน และเพิ่มเสียงประกอบ (SFX)
- [ ] **ฟีเจอร์เพิ่มเติม:** สมุดมอนสเตอร์/ตารางดรอปในเกม (Bestiary), ระบบภารกิจ/Milestone
- [x] **Deploy เว็บออนไลน์:** เชื่อม GitHub (`mtyj1822/SPEC`) ขึ้น Cloudflare Workers Static Assets (`wrangler.jsonc`) เรียบร้อย
- [ ] **Mobile App (PWA / Capacitor):** เปิดใช้งาน PWA และห่อด้วย Capacitor เพื่อส่งขึ้น iOS / Android
- [ ] **ระบบออนไลน์แข่งขัน & สร้างรายได้:** Leaderboard, World Boss, PvP รวมถึงระบบชำระเงิน (เช่น PromptPay/บัตร หรือ IAP/AdMob)
