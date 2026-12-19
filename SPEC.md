# Midgard Floor — SPEC & Handoff (v3.2 → M4)

> อัปเดตล่าสุด: 2026-12-19  
> โฟลเดอร์โปรเจกต์: `c:\Users\TH40057465\Downloads\SPEC` (Git Repo: `mtyj1822/SPEC` · Deploy: Cloudflare Workers Static Assets)  
> เอกสารอื่น: `docs/GDD.md` (แนวคิดและกติกาเกม) · `docs/ROADMAP.md` (ประวัติและแผนระยะยาว)

## 1. สถานะปัจจุบัน
- **เสร็จแล้ว:** M1, M2, M3.1, M3.2, M3.3, M4 Online-Only (ดูสรุปใน `docs/ROADMAP.md`)
- **ผลตรวจล่าสุด:** `npm.cmd test` ผ่าน **54/54 เคส** (`offlineCalculator.test.ts` 5, `saveManager.test.ts` 6, `combat.test.ts` 17, `battleEngine.test.ts` 21, `upgradeEngine.test.ts` 3, `dataRegistry.test.ts` 2) · `npm.cmd run build` ผ่าน (`tsc --noEmit && vite build`)
- **โฟกัสรอบถัดไป:** **Post-M4** (Leaderboard, ระบบย่อยอุปกรณ์ Salvage, ปรับสมดุลโรงตีเหล็ก, งานภาพ Sprite Sheet, PWA/Mobile)
- **โฟกัสรอบถัดไป:** **Milestone 4 — Supabase, Cloud Save, Server Validation & Security**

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
- **Fallback ในเครื่อง / Unit Test:** Key `midgard-floor-save` · **เวอร์ชันปัจจุบัน:** `saveVersion = 5` (รองรับ Migration `v1 ➔ v2 ➔ v3 ➔ v4 ➔ v5` อัตโนมัติ)
- **ข้อมูลหลัก:** `saveVersion`, `lastSeenAt`, `hero` (`jobLevel`, `jobExp`, `skillPoints`, `skillLevels`, `equipped`, `inventory` แบบรายชิ้น `uid`/`itemId`/`enhanceLevel`/`refineLevel`, `materials`, `unlockedSkills`, `equippedSkills` 4 ช่อง, `bluePotions`, `autoBluePotion`), `currentFloor`, `floorKills`, `highestClearedFloor`, `floorRecords`, `monsterKills`, `offlineSession`, `settings`
- **กรณีเซฟเสีย/เวอร์ชันไม่รองรับ:** แสดง `SaveErrorModal` ห้ามลบทับเงียบๆ และสำรองเซฟเดิมก่อนเริ่มใหม่

## 5. กฎเหล็กสำหรับ AI Agent
1. แยกฉากต่อสู้ไว้ใน `src/game/` และ UI ไว้ใน `src/components/` สื่อสารผ่าน `src/store/gameStore.ts` เท่านั้น
2. ห้ามฝังตัวเลขสมดุลนอก `src/data/` (และดึงข้อมูลกลางผ่าน `src/data/dataRegistry.ts`)
3. คงกราฟิกแบบวาดด้วยโค้ด (Procedural Pixel Art ใน `src/game/utils/pixelSprites.ts`) จนกว่าจะถึงเฟสลง Asset จริง
4. ออฟไลน์คำนวณแบบสูตรเดียวใน `src/utils/offlineCalculator.ts` ห้ามจำลองการต่อสู้ย้อนหลัง
5. หน้าต่างโรงตีเหล็ก (`BlacksmithModal.tsx`) ต้องแสดง `%` สำเร็จ, ล้มเหลว, ลดระดับ และต้นทุนให้ชัดเจนก่อนกดตีบวกทุกครั้ง
6. UI ภาษาไทยต้องไม่ล้นกรอบที่ความกว้าง `360px`
7. ตรรกะสำคัญ (`combat.ts`, `offlineCalculator.ts`, `upgradeEngine.ts`) ต้องเป็น Pure Function ที่แยกจาก UI และมี Unit Test ครอบคลุม

## 6. ขอบเขตงาน Milestone 4 (Supabase & Security — เสร็จแล้ว)
- [x] **Auth & Cloud Save (Online-Only):** บังคับ Login (`AuthGate.tsx`) ก่อนเข้าเล่น, ตาราง `player_saves` ล็อก RLS ให้ Client อ่านได้อย่างเดียว (`002_online_strict_rls.sql`), บันทึก/สร้างเซฟใหม่/รีเซ็ตผ่าน Edge Function `game-action` เท่านั้น
- [x] **สิทธิ์แพ็ครายเดือน:** ตาราง `user_subscriptions` + RPC `has_active_monthly_pass` ตรวจสอบสิทธิ์ Monthly Pass (8 ชม.) จากฝั่ง Server
- [x] **Server Validation & Anti-Cheat:** เชื่อม Edge Functions `game-action` (ตรวจเทียบ delta เลเวล/Zeny/ชั้นกับ `last_server_seen_at`, บังคับสิทธิ์ `monthlyPass` จาก DB), `claim-offline` (Server Clock) และ `upgrade-gear` (Server RNG) ใน `src/store/gameStore.ts`
- [x] **กั้นสิทธิ์เมนูพัฒนา:** ซ่อน `AdminDashboardModal.tsx`, เครื่องมือ QA และสวิตช์ทดสอบ Monthly Pass จากผู้เล่นทั่วไป ให้เข้าได้เฉพาะ `import.meta.env.DEV` หรือบัญชี Role `admin` บน `user_roles` (`service_role` ได้สิทธิ์ `GRANT ALL` ใน `002_online_strict_rls.sql`)
