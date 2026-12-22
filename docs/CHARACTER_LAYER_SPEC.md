# คู่มือแม่แบบเลเยอร์ตัวละคร (Character Layer Template Spec v1)

เอกสารนี้กำหนด **ขนาดช่อง, ลำดับเฟรม, ลำดับเลเยอร์ (`zPos`), และชื่อไฟล์** สำหรับระบบตัวละครแยกชิ้น (Paper-doll) ของ **Midgard Floor**  
หากในอนาคตต้องการเปลี่ยนสไตล์ภาพ (ซื้อ Asset สำเร็จรูป หรือจ้างนักวาดพิกเซล) **เพียงแค่วาด/วางไฟล์ PNG ใหม่ทับตามแม่แบบนี้โดยไม่ต้องแก้โค้ดเกม**

---

## 1. ขนาดภาพและตารางกริด (Canvas & Grid)
- **ขนาดต่อเฟรม (Cell Size)**: `64 × 64` px
- **ขนาดแผ่นภาพต่อ 1 เลเยอร์ (Sheet Size)**: **`512 × 256` px** (`8 คอลัมน์ × 4 แถว` = 32 ช่อง)
- **รูปแบบไฟล์**: PNG พื้นหลังโปร่งใส (`RGBA 32-bit`)
- **ทิศทาง**: หันหน้าไปทาง **ขวา (Right)** ทุกเฟรม
- **เส้นเท้า (Baseline)**: เท้าของตัวละครควรชิดล่างใกล้เคียงกันทุกเฟรม (มาตรฐาน LPC อยู่ที่ประมาณ `y = 60` ของช่อง `64×64`)
- **ข้อสำคัญ**: ทุกชิ้นส่วน (ตัวละคร, ชุดเกราะ, กางเกง, รองเท้า, หมวก, โล่, อาวุธ, ปีก) ต้องวาดบน **กริด `512 × 256` เดียวกัน** โดยอ้างอิงตำแหน่งหัว/ลำตัว/มือ/เท้าของตัวละครฐานตรงกัน 100%

---

## 2. ลำดับเฟรม (Frame Index Map)

Phaser จะตัดแผ่นภาพเป็นเฟรม `0` ถึง `31` เรียงซ้ายไปขวา บนลงล่าง:

| แถว (Row) | คอลัมน์ (Col) | Frame Index | ท่า (Animation) | หมายเหตุ |
| :--- | :--- | :--- | :--- | :--- |
| **Row 0** | 0–1 | `0, 1` | `idle` | ท่ายืนหายใจหันขวา (2 เฟรม) |
| **Row 0** | 2–5 | `2, 3, 4, 5` | `hurt` / `dead` | ท่าโดนตี → ล้ม (เฟรม `5` ใช้ตอนตาย) |
| **Row 0** | 6–7 | `6, 7` | `frontIdle` | ท่ายืนหัน **หน้าตรง** (2 เฟรม, สำหรับหน้าจอสวมใส่/โปรไฟล์) |
| **Row 1** | 0–7 | `8, 9, 10, 11, 12, 13, 14, 15` | `walk` | ท่าเดินครบ 8 จังหวะ |
| **Row 2** | 0–5 | `16, 17, 18, 19, 20, 21` | `slash` | ท่าฟันระยะประชิด (`melee`, 6 เฟรม) |
| **Row 2** | 6–7 | `22, 23` | *(ว่าง/สำรอง)* | เว้นว่างไว้สำหรับต่อยอด |
| **Row 3** | 0–3 | `24, 25, 26, 27` | `shoot` | ท่าง้างและยิงธนู (`ranged`, 4 เฟรม) |
| **Row 3** | 4–7 | `28, 29, 30, 31` | `spellcast` | ท่าร่ายเวท (`magic`, 4 เฟรม) |

---

## 3. ลำดับเลเยอร์ (Draw Order / Z-Order)

เรียงจาก **หลังสุด → หน้าสุด** (ค่า `zPos` น้อยอยู่หลัง, มากอยู่หน้า):

| ลำดับ | รหัสเลเยอร์ | `zPos` | ไฟล์ใน `public/assets/layers/` | แสดงเมื่อ |
| :---: | :--- | :---: | :--- | :--- |
| 1 | `wings_bg` | 5 | `wings_bg.png` | สวมใส่ `wing` (ส่วนปีกด้านหลังตัว) |
| 2 | `body` | 10 | `body.png` | แสดงตลอดเวลา (ตัวละครฐาน + หัว + ผม) |
| 3 | `pants` | 20 | `pants_cloth.png` / `pants_plate.png` | สวมใส่ `pants` |
| 4 | `boots` | 25 | `boots.png` | แสดงเป็นรองเท้าพื้นฐาน (หรือตามชุด) |
| 5 | `armor` | 60 | `armor_leather.png` / `armor_plate.png` | สวมใส่ `armor` |
| 6 | `hair` | 80 | `hair.png` | แสดงเมื่อไม่ได้สวมหมวก (`hat` ว่าง) |
| 7 | `hat` | 100 | `hat_helm.png` | สวมใส่ `hat` |
| 8 | `wings_fg` | 105 | `wings_fg.png` | สวมใส่ `wing` (ส่วนปีกด้านหน้า) |
| 9 | `offhand` | 110 | `shield_round.png` | สวมใส่ `offhand` |
| 10 | `weapon` | 140 | `weapon_sword.png` / `weapon_bow_t1.png`–`t3.png` / `weapon_staff.png` | สวมใส่ `weapon` |

*(ไฟล์การแมปทั้งหมดกำหนดไว้ที่เดียวใน `src/data/characterLayers.ts`)*

### มาตรฐานการตั้งชื่อไฟล์สำหรับอุปกรณ์ทุกช่อง (Tiered Naming + Fallback)
ลงทะเบียนใน `LAYER_ASSETS` เฉพาะไฟล์ที่มีอยู่จริงเท่านั้น (เพื่อไม่ให้เกิด 404) หาก Tier ไหนยังไม่มีไฟล์ ระบบจะถอยกลับไปใช้ Tier สูงสุดที่มีอยู่ ≤ Tier นั้น หรือใช้ไฟล์ฐานเดิมโดยอัตโนมัติ

| ช่อง (`slot`) | รูปแบบชื่อไฟล์ |
| :--- | :--- |
| `weapon` | `weapon_sword_t{n}.png` (Heavy), `weapon_bow_t{n}.png` (Light), `weapon_staff_t{n}.png` (Robe) |
| `armor` | `armor_{heavy\|light\|robe}_t{n}.png` |
| `pants` | `pants_{heavy\|light\|robe}_t{n}.png` |
| `hat` | `hat_{heavy\|light\|robe}_t{n}.png` |
| `offhand` | `offhand_{heavy\|light\|robe}_t{n}.png` |
| `wing` | `wing_{heavy\|light\|robe}_t{n}_bg.png` และ `_fg.png` |
| `accessory` | ไม่แสดงบนตัวละคร |

---

## 4. วิธีเปลี่ยนเป็นชุดภาพใหม่ในอนาคต (ไม่ต้องแก้โค้ดเกม)
1. เตรียมไฟล์ PNG ตามตารางข้อ 1–3 (`512 × 256` px, กริด `64 × 64` px, พื้นหลังโปร่งใส)
2. นำไปวางทับชื่อไฟล์เดิมใน `public/assets/layers/`
3. หากต้องการเปลี่ยนขนาดช่อง (เช่น ใช้ `96×96` หรือ `128×128`) หรือเพิ่มชุดเกราะ/อาวุธใหม่ ให้แก้ค่าใน `src/data/characterLayers.ts` เพียงไฟล์เดียว

---

## 5. แหล่งภาพสำหรับเพิ่มชุด / เปลี่ยนสไตล์ (ทำต่อได้ 3 ทาง)

| แนวทาง | เอาข้อมูลจากไหน | เอาไปวาง / ทำต่อที่ไหน |
| :--- | :--- | :--- |
| **1. เพิ่มจาก LPC (ฟรี)** | GitHub: `LiberatedPixelCup/Universal-LPC-Spritesheet-Character-Generator` (`spritesheets/`) | แปลงเป็นกริด `512×256` (`64×64`/ช่อง) → วางใน `public/assets/layers/` → ลงทะเบียนใน `src/data/characterLayers.ts` |
| **2. ซื้อ Modular Asset Pack** | `itch.io` (ค้นหา modular pixel RPG character sprite sheet) | จัดเฟรมตามตารางข้อ 1–2 → วางทับใน `public/assets/layers/` (ถ้าขนาดช่องต่างกันแก้เฉพาะ `LAYER_TEMPLATE` ใน `src/data/characterLayers.ts`) |
| **3. จ้างนักวาดพิกเซล** | ส่ง 2 ไฟล์ให้นักวาด: `docs/CHARACTER_LAYER_SPEC.md` + `public/assets/layers/body.png` | ให้นักวาดวาดทุกชิ้นลงบนกริด `512×256` เดียวกัน → นำไฟล์ PNG มาวางทับใน `public/assets/layers/` |

---

## 6. เครดิตและสัญญาอนุญาตชุดภาพตัวอย่าง (LPC)
ชุดภาพตัวอย่างใน `public/assets/layers/` นำมาจาก **Universal LPC Spritesheet Character Generator** (`https://github.com/LiberatedPixelCup/Universal-LPC-Spritesheet-Character-Generator`)  
- สัญญาอนุญาตหลัก: **CC-BY-SA 3.0 / OGA-BY 3.0 / GPL 3.0** (โปรดตรวจสอบเครดิตผู้วาดแต่ละชิ้นใน `CREDITS.csv` ของ repo ต้นทางก่อนเผยแพร่เชิงพาณิชย์ และแสดงเครดิตผู้วาดในเมนู About/Credits ของเกม)

### รายการไฟล์ที่มีอยู่ใน `public/assets/layers/` (25 ไฟล์)
- **ไฟล์พื้นฐานและชุดเริ่มต้น (13 ไฟล์):** `body.png`, `hair.png`, `boots.png`, `pants_cloth.png`, `pants_plate.png`, `armor_leather.png`, `armor_plate.png`, `hat_helm.png`, `wings_bg.png`, `wings_fg.png`, `shield_round.png`, `weapon_sword.png`, `weapon_staff.png`
- **ไฟล์ตาม Tier ที่ลงทะเบียนใน `src/data/layerManifest.json` (12 ไฟล์):** `offhand_light_t1.png`, `offhand_light_t2.png`, `weapon_bow_t1.png`, `weapon_bow_t2.png`, `weapon_bow_t3.png`, `weapon_bow_t4.png`, `weapon_bow_t5.png`, `weapon_bow_t6.png`, `weapon_bow_t7.png`, `weapon_bow_t8.png`, `weapon_bow_t9.png`, `weapon_bow_t10.png`
