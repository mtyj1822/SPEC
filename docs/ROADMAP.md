# Midgard Floor — Roadmap & Backlog

> อัปเดตล่าสุด: 2026-12-20 (v0.1.15)

## Milestones ที่เสร็จสมบูรณ์
- [x] **M1 — Core Combat & 500 Floors:** ลูปต่อสู้ 2D Pixel Art, 6 สเตตัส, 3 สกิลเริ่มต้น, Red Potion, เซฟเกม, ระบบชั้น `1-1`..`50-10` และบอสประจำชั้น
- [x] **M2 — Offline Farming:** สูตรคำนวณฟาร์มออฟไลน์ (1 ชม. / 8 ชม.), หน้าต่างพักฟาร์ม, Welcome Back Modal
- [x] **M3.1 — Equipment & Bag:** อุปกรณ์ 4 ช่อง, อาวุธเปลี่ยนรูปแบบตีปกติ (`melee`/`ranged`/`magic`), กระเป๋า 30 ช่อง, Migration เซฟ `v1 ➔ v2`
- [x] **M3.2 — Blacksmith, Magic & Biomes:** โรงตีเหล็ก (Enhance +30 / Refine +40 + Save Point + Protection), วัตถุดิบ & แร่ Ori/Eru, คทา & สกิลเวท (`Fire Bolt`, `Thunder Storm`, `Berserk Aura`), Blue Potion, 5 เขตธีมฉาก Map 3–50, `dataRegistry.ts`, `AdminDashboardModal`, ผูก `MonsterPanel` กับแมพจริง, Migration เซฟ `v2 ➔ v3`
- [x] **M3.3 — Combat Overhaul, Job Lv, Classless Skills & Knight Theme:** ระบบระยะทาง `0–100` + มอนตีใกล้/ไกล + ฉากเลื่อน Parallax + สกิลหมู่ครบทุกสาย, กระเป๋ารวมช่อง + ตัวกรอง + Popup ขายด่วน, ระบบ `Job Lv` + หน้าต่างทักษะอิสระไร้สายอาชีพ (`โจมตี`/`ฟื้นฟู & บัฟ`/`Passive` + Keystone + Respec), Auto ได้ทุกสกิลที่ปลดล็อก + ปุ่มลัดกดมือ 4 ช่อง, ธีม Pixel ยุคอัศวิน + หลอด `EXP/JOB`, Migration เซฟ `v3 ➔ v4 ➔ v5`

- [x] **M4 — Online-Only, Cloud Save, Server Validation & Deploy:** บังคับ Login (`AuthGate`), ล็อกสิทธิ์ `player_saves` ให้ Client อ่านได้อย่างเดียว (`002_online_strict_rls.sql`), Edge Functions `game-action` (สร้าง/บันทึก/รีเซ็ตเซฟ + Anti-Cheat + Auto-save `60s`), `claim-offline` (Server Clock) และ `upgrade-gear` (Server RNG), กั้นสิทธิ์ `admin` (`user_roles`) / `monthly_pass` (`user_subscriptions`), และ Deploy ขึ้น GitHub + Cloudflare (`wrangler.jsonc`)

## Backlog: ปรับสมดุล & QoL (ข้อสังเกตจาก v3.2)
- [x] **Inventory Quick Sell:** เพิ่มปุ่มขายด่วนตามระดับความหายาก (`ขายขาว` / `ขายขาว+ฟ้า` โดยป้องกันไม่ขายชิ้นที่ตีบวกแล้ว)
- [ ] **ระบบย่อยอุปกรณ์ (Salvage):** ย่อยอุปกรณ์เป็นวัสดุมอนสเตอร์/แร่ เพิ่มทางเลือกนอกจากขายเป็น Zeny
- [ ] **ทบทวนเพดาน Enhance:** Enhance ตันที่ `hero.level` / สูงสุด +30 ทำให้ตันตั้งแต่กลางเกมเมื่อเทียบกับ 500 ด่าน
- [ ] **ทบทวนความคุ้มค่า Refine (+21 ถึง +40):** โบนัสคงที่ +8%/ขั้น แต่ช่วง +31..+40 โอกาสติด 5%–9% ใช้แร่ T4 7–8 ก้อน + 34,500–50,600 Zeny และมีโอกาสลดระดับ ~50% (พิจารณาปรับสเกลโบนัสหรือโอกาสติด)

## แผนระยะยาว (Post-M4)
- [x] **ขยายช่องอุปกรณ์:** เพิ่มช่อง `Wing`, `Hat`, `Pants` (รองรับแร่ Ori / Eru ที่เตรียมโครงไว้แล้ว)
- [x] **งานภาพ — ระบบตัวละครซ้อนเลเยอร์ & ธีม UI (`v0.1.9`–`v0.1.15`):** ปรับธีมไม้-กระดาษเก่า, สร้างแม่แบบ `docs/CHARACTER_LAYER_SPEC.md`, และเชื่อมต่อชุดเลเยอร์ตัวอย่างจาก LPC (`public/assets/layers/`)
- [x] **เครื่องมือจัดการข้อมูลบนเครื่อง (`v0.1.5`–`v0.1.7`):** สร้าง `admin.html` + `start-admin.bat` แก้ไขข้อมูลลง `src/data/gameConfig.json` ได้ 100% รายด่าน
- [ ] **งานภาพและเสียงต่อยอด:** คัดเลือก/จัดหาชุดภาพจริง (LPC เพิ่มเติม / Asset Pack / จ้างนักวาด) ตาม `docs/CHARACTER_LAYER_SPEC.md`, แสดงเครดิตผู้วาดในเมนู About (หากใช้ LPC เชิงพาณิชย์), อัปเกรดมอนสเตอร์/ไอคอน และเพิ่มเสียงประกอบ (SFX)
- [ ] **ฟีเจอร์เพิ่มเติม:** สมุดมอนสเตอร์/ตารางดรอปในเกม (Bestiary), ระบบภารกิจ/Milestone
- [x] **Deploy เว็บออนไลน์:** เชื่อม GitHub (`mtyj1822/SPEC`) ขึ้น Cloudflare Workers Static Assets (`wrangler.jsonc`) เรียบร้อย
- [ ] **Mobile App (PWA / Capacitor):** เปิดใช้งาน PWA และห่อด้วย Capacitor เพื่อส่งขึ้น iOS / Android
- [ ] **ระบบออนไลน์แข่งขัน & สร้างรายได้:** Leaderboard, World Boss, PvP รวมถึงระบบชำระเงิน (เช่น PromptPay/บัตร หรือ IAP/AdMob)
