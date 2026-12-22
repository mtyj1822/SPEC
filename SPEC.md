# Midgard Floor — SPEC & Handoff (v3.2 → Post-M4 / v0.1.25)

> อัปเดตล่าสุด: 2026-12-22  
> โฟลเดอร์โปรเจกต์: `c:\Users\TH40057465\Downloads\SPEC` (Git Repo: `mtyj1822/SPEC` · Deploy: Cloudflare Workers Static Assets)  
> เอกสารอื่น: `docs/GDD.md` (แนวคิดและกติกาเกม) · `docs/ROADMAP.md` (ประวัติและแผนระยะยาว) · `docs/CHARACTER_LAYER_SPEC.md` (แม่แบบเลเยอร์ตัวละคร)

## 1. สถานะปัจจุบัน
- **เสร็จแล้ว:** M1, M2, M3.1, M3.2, M3.3, M4 Online-Only และอัปเดต Post-M4 (`v0.1.2` – `v0.1.24`: ระบบตัวละครซ้อนเลเยอร์ LPC, ธีม Warm Fantasy, Local Admin Data Manager, ขยายเป็น 100 Map / 1,000 ด่าน, `layerManifest.json`, `customItemNames.json`, `ItemIcon`)
- **ผลตรวจล่าสุด:** `npm.cmd test` ผ่าน **65/65 เคส** (7 ไฟล์: `offlineCalculator.test.ts` 5, `saveManager.test.ts` 8, `combat.test.ts` 17, `battleEngine.test.ts` 23, `upgradeEngine.test.ts` 6, `dataRegistry.test.ts` 2, `characterLayers.test.ts` 4)
- **โฟกัสรอบถัดไป:** ปรับสมดุลโรงตีเหล็ก (Enhance +100 / Refine +40), ระบบย่อยอุปกรณ์ (Salvage UI), อัปเดตงานภาพชุดจริงและเสียง SFX, ระบบออนไลน์แข่งขัน (Leaderboard / World Boss) และ PWA/Mobile

## 2. Tech Stack & วิธีรัน (Windows PowerShell)
- **Stack:** Vite 5 + React 18 + TypeScript + Tailwind CSS 3 + Phaser 3 (`pixelArt: true`, `roundPixels: true`) + Zustand + Vitest + Supabase (Auth / PostgreSQL `player_saves` / Edge Functions) + Cloudflare (`wrangler.jsonc`)
- **Node.js:** `%LOCALAPPDATA%\Programs\nodejs` (ใช้ `npm.cmd` เนื่องจาก PowerShell ปิด ExecutionPolicy)
- **Batch Launchers:** `server.bat` (เมนูจัดการ), `start-server.bat` (เปิดพอร์ต `5173`), `stop-server.bat` (ปิดพอร์ต `5173`)
- **Zscaler Cert (ถ้าต้อง `npm install`):** `$env:NODE_EXTRA_CA_CERTS="$PWD\.certs\zscaler.pem"`

```powershell
$env:Path="$env:LOCALAPPDATA\Programs\nodejs;$env:Path"
npm.cmd run dev     # http://127.0.0.1:5173/
npm.cmd test        # รัน Unit Test ทั้งหมด
npm.cmd run build   # เช็ก TypeScript + Build ลง dist/
```

## 3. โครงสร้างโค้ดหลัก (`src/`)
```text
src/
├── main.tsx, index.css
├── data/
│   ├── balance.ts, stats.ts, skills.ts, skillTree.ts, monsters.ts, floors.ts
│   ├── equipment.ts, materials.ts, upgrade.ts
│   └── dataRegistry.ts, dataRegistry.test.ts
├── lib/
│   └── supabase.ts
├── services/
│   └── cloudSave.ts
├── store/
│   └── gameStore.ts
├── utils/
│   ├── combat.ts, combat.test.ts
│   ├── saveManager.ts, saveManager.test.ts
│   ├── offlineCalculator.ts, offlineCalculator.test.ts
│   └── upgradeEngine.ts, upgradeEngine.test.ts
├── game/
│   ├── PhaserGame.ts, battleEngine.ts, battleEngine.test.ts
│   ├── scenes/BattleScene.ts
│   └── utils/pixelSprites.ts
└── components/
    ├── App.tsx, AuthGate.tsx, HeroHeader.tsx, TopFloorBar.tsx, SkillBar.tsx, BottomTabs.tsx
    ├── StatPanel.tsx, MonsterPanel.tsx, SkillAndPotion.tsx, BattlePanel.tsx, BagPanel.tsx, SystemPanel.tsx
    └── modals/
        ├── AdminDashboardModal.tsx
        ├── BlacksmithModal.tsx
        ├── OfflineModal.tsx
        ├── SaveErrorModal.tsx
        └── SkillTreeModal.tsx

supabase/
├── migrations/  001_m4_schema.sql, 002_online_strict_rls.sql
└── functions/   game-action/index.ts, claim-offline/index.ts, upgrade-gear/index.ts
```

## 4. สัญญาข้อมูลเซฟ (Save Contract)
- **โหมด Online-Only (ค่าเริ่มต้นเมื่อตั้งค่า `.env`):** บังคับล็อกอินผ่าน `AuthGate.tsx`, ข้ามการอ่าน `localStorage` เพื่อกันใช้เซฟเก่าในเครื่อง, อ่านเซฟจากตาราง `player_saves` และบันทึก/รีเซ็ตผ่าน Edge Function `game-action` เท่านั้น (Auto-save ทุก `60` วินาที)
- **Fallback ในเครื่อง / Unit Test:** Key `midgard-floor-save` · **เวอร์ชันปัจจุบัน:** `saveVersion = 7` (รองรับ Migration ต่อเนื่องจนถึง `v7` อัตโนมัติ)
- **ข้อมูลหลัก:** `saveVersion`, `lastSeenAt`, `hero` (`jobLevel`, `jobExp`, `skillPoints`, `skillLevels`, `equipped` 7 ช่อง, `inventory` แบบรายชิ้น `uid`/`itemId`/`enhanceLevel`/`refineLevel`/`affixes?`, `materials`, `unlockedSkills`, `equippedSkills` 4 ช่อง, `bluePotions`, `autoBluePotion`), `currentFloor` (`1..1000`), `floorKills`, `highestClearedFloor`, `floorRecords`, `monsterKills`, `offlineSession`, `settings`
- **กรณีเซฟเสีย/เวอร์ชันไม่รองรับ:** แสดง `SaveErrorModal` ห้ามลบทับเงียบๆ และสำรองเซฟเดิมก่อนเริ่มใหม่

## 5. กฎเหล็กสำหรับ AI Agent
1. แยกฉากต่อสู้ไว้ใน `src/game/` และ UI ไว้ใน `src/components/` สื่อสารผ่าน `src/store/gameStore.ts` เท่านั้น
2. ห้ามฝังตัวเลขสมดุลนอก `src/data/` (และดึงข้อมูลกลางผ่าน `src/data/dataRegistry.ts`)
3. งานภาพตัวละครใช้ระบบซ้อนเลเยอร์ (`docs/CHARACTER_LAYER_SPEC.md`, `src/data/characterLayers.ts`, `src/data/layerManifest.json`, `public/assets/layers/`) ขนาด `512×256` (`64×64`/ช่อง, `8×4` เฟรม, 10 เลเยอร์)
4. ออฟไลน์คำนวณแบบสูตรเดียวใน `src/utils/offlineCalculator.ts` ห้ามจำลองการต่อสู้ย้อนหลัง
5. หน้าต่างโรงตีเหล็ก (`BlacksmithModal.tsx`) ต้องแสดง `%` สำเร็จ, ล้มเหลว, ลดระดับ และต้นทุนให้ชัดเจนก่อนกดตีบวกทุกครั้ง
6. UI ภาษาไทยต้องไม่ล้นกรอบที่ความกว้าง `360px`
7. ตรรกะสำคัญ (`combat.ts`, `offlineCalculator.ts`, `upgradeEngine.ts`) ต้องเป็น Pure Function ที่แยกจาก UI และมี Unit Test ครอบคลุม
8. ทุกครั้งที่แก้ไขโค้ด ฟีเจอร์ ปรับสมดุล หรือแก้บั๊ก ต้องอัปเดต `APP_VERSION` และ `RELEASE_NOTES` ใน `src/data/changelog.ts` ให้ตรงกับ `package.json` พร้อมรัน `npm.cmd test` และ `npm.cmd run build` ให้ผ่าน (ตาม `GEMINI.md`)

## 6. ขอบเขตงาน Milestone 4 (Supabase & Security — เสร็จแล้ว)
- [x] **Auth & Cloud Save (Online-Only):** บังคับ Login (`AuthGate.tsx`) ก่อนเข้าเล่น, ตาราง `player_saves` ล็อก RLS ให้ Client อ่านได้อย่างเดียว (`002_online_strict_rls.sql`), บันทึก/สร้างเซฟใหม่/รีเซ็ตผ่าน Edge Function `game-action` เท่านั้น
- [x] **สิทธิ์แพ็ครายเดือน:** ตาราง `user_subscriptions` + RPC `has_active_monthly_pass` ตรวจสอบสิทธิ์ Monthly Pass (8 ชม.) จากฝั่ง Server
- [x] **Server Validation & Anti-Cheat:** เชื่อม Edge Functions `game-action` (ตรวจเทียบ delta เลเวล/Zold/ชั้นกับ `last_server_seen_at`, บังคับสิทธิ์ `monthlyPass` จาก DB), `claim-offline` (Server Clock) และ `upgrade-gear` (Server RNG) ใน `src/store/gameStore.ts`
- [x] **กั้นสิทธิ์เมนูพัฒนา:** ซ่อน `AdminDashboardModal.tsx`, เครื่องมือ QA และสวิตช์ทดสอบ Monthly Pass จากผู้เล่นทั่วไป ให้เข้าได้เฉพาะ `import.meta.env.DEV` หรือบัญชี Role `admin` บน `user_roles` (`service_role` ได้สิทธิ์ `GRANT ALL` ใน `002_online_strict_rls.sql`)

---

## อัปเดตหลัง M4 (`v0.1.2` – `v0.1.24`, 2026-12-22)

- **ความปลอดภัยของระบบเซฟ (`v0.1.2`):**
  - แยกสถานะ `loadingUserId` / `loadedUserId` และเพิ่ม `saveHydrated` ใน `src/store/gameStore.ts` ป้องกัน Race condition และบล็อก `persist()` / `syncCloudNow()` ก่อนโหลดเซฟเสร็จ
  - เพิ่ม `SAVE_OWNER_KEY` (`getSaveOwner` / `setSaveOwner`) ใน `src/utils/saveManager.ts` ป้องกันเซฟสำรองข้ามบัญชี
  - เพิ่มปุ่ม **ลองโหลดเซฟใหม่** / **ออกจากระบบ** ใน `src/components/AuthGate.tsx` เมื่อโหลด Cloud Save ไม่สำเร็จ
  - เพิ่มตัวป้องกันใน `supabase/functions/game-action/index.ts` ปฏิเสธ `save_progress` ที่พยายามเขียนทับเซฟเดิมที่มีความคืบหน้าด้วยสถานะเริ่มต้น Lv.1
- **การแสดงผลในฉากต่อสู้และกระเป๋า (`v0.1.3` – `v0.1.4`):**
  - เก็บตำแหน่งล่าสุด `lastEnemyPos` ใน `src/game/scenes/BattleScene.ts` เพื่อให้ตัวเลขดาเมจนัดปิดฉากและของดรอปแสดงตรงจุดที่มอนสเตอร์ตาย
  - เพิ่มอีเวนต์ `drop` ใน `src/game/battleEngine.ts` และสไปรต์กล่องสมบัติ `loot_chest` ใน `src/game/utils/pixelSprites.ts`
  - ปรับป้ายอุปกรณ์ใน `src/components/BagPanel.tsx` ให้แสดงพร้อมกัน: `R+` (Refine) มุมบนขวา และ `E+` (Enhance) มุมล่างขวา
- **เว็บจัดการข้อมูลบนเครื่อง — Local Admin Data Manager (`v0.1.5` – `v0.1.7`):**
  - เพิ่มหน้า `admin.html` (`src/admin/*`) เปิดด้วย `start-admin.bat` รองรับจัดการ Map/ด่านย่อย (`1-1..100-10`), บอสประจำด่าน, มอนสเตอร์/EXP/Zold/Drop Rate/Custom Drops, อุปกรณ์ (เพิ่ม/แก้/ลบ/ปิดใช้งาน), `BALANCE` และ `FLOOR_SCALE`
  - บันทึกลง `src/data/gameConfig.json` บนเครื่องโดยตรงผ่าน `admin-disk-plugin.mjs` ใน `vite.config.ts` (ทำงานเฉพาะตอนรัน Vite Dev Server) และโหลดอัตโนมัติใน `src/data/dataRegistry.ts`
  - เพิ่ม `CUSTOM_FLOOR_POOLS`, `CUSTOM_FLOOR_BOSSES` ใน `src/data/floors.ts` และรองรับ `deletedEquipmentIds`
- **ประสิทธิภาพและเทสต์ (`v0.1.8`):**
  - แยก `manualChunks` ใน `vite.config.ts` (`phaser`, `supabase`, `vendor`) ลดขนาด `main.js` จาก ~1.94 MB เหลือ ~237 kB
  - ปรับ `src/game/battleEngine.test.ts` ให้ใช้ `seededRng` ตั้งแต่เริ่มชั้นเพื่อลดความแกว่งของเทสต์
- **ธีมหน้าต่างเกม & ระบบตัวละครซ้อนเลเยอร์ (`v0.1.9` – `v0.1.15`):**
  - ปรับธีม UI ใน `src/index.css`, `src/components/App.tsx`, `src/components/AuthGate.tsx` เป็นสไตล์ Warm Fantasy ไม้และกระดาษเก่า
  - สร้างระบบซ้อนเลเยอร์ตามแม่แบบกลาง (`docs/CHARACTER_LAYER_SPEC.md`, `src/data/characterLayers.ts`, `public/assets/layers/` 25 ไฟล์ PNG จาก LPC) ขนาด `512×256` (`64×64`/ช่อง, `8×4` เฟรม, 10 เลเยอร์)
  - `BattleScene.ts` โหลดและซิงค์ทุกเลเยอร์ตรงเฟรมเดียวกัน, ซ่อนผมอัตโนมัติเมื่อสวมหมวก และเปลี่ยนท่าโจมตีตามอาวุธ (`slash` / `shoot` / `spellcast`)
- **มาตรฐานเลเยอร์ราย Tier & ไอคอนอุปกรณ์จริง (`v0.1.20` – `v0.1.24`):**
  - แยกไฟล์ลงทะเบียนเป็น `src/data/layerManifest.json` (12 รายการ Tiered) และ `src/data/customItemNames.json` รองรับ Fallback ตาม Tier อัตโนมัติไม่เกิด 404
  - อัปเกรด `admin-disk-plugin.mjs` และ `src/admin/SpriteToolTab.tsx` ให้บันทึกไฟล์ PNG + ลงทะเบียน + ตั้งชื่อไอเทมได้ในคลิกเดียว
  - เพิ่ม `src/components/ItemIcon.tsx` แสดงรูปอุปกรณ์จริงจากสไปรต์ชีตแทน Emoji ใน `BagPanel`, `CraftingModal`, `BlacksmithModal`
  - ย่อขนาดและจัดตำแหน่งซองธนู (`offhand_light_t1.png`) ให้พอดีตัวละคร และลบรายการไฟล์เกิน `weapon_bow_t4_png.png` ออกจาก `layerManifest.json`
