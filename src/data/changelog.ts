export interface ReleaseNote {
  version: string;
  date: string;
  title: string;
  changes: string[];
  checkItems: string[];
}

export const APP_VERSION = '0.1.1';

export const RELEASE_NOTES: ReleaseNote[] = [
  {
    version: '0.1.1',
    date: '2026-12-20',
    title: 'แก้บั๊กเซฟอุปกรณ์ + ปรับระบบใบ Protection & กระเป๋าวัสดุ',
    changes: [
      'แก้ปัญหาอุปกรณ์ที่คราฟต์, Enhance และ Refine หายหลังปิด-เปิดเกมใหม่ (สำรองลง localStorage ทันทีทุกครั้งที่เซฟ + ป้องกัน Token refresh ทับข้อมูล)',
      'ขยายเพดานบันทึกชั้นใน Cloud Save (game-action) จาก 500 เป็น 1,000 ชั้น',
      'ปรับ Refine ใบ Protection: ขั้นปลอดภัย (+0→+4 หรืออยู่บน Save Point) จะไม่หักใบ Protection และล็อกช่องติ๊กอัตโนมัติ',
      'แก้ปุ่มดีบักทรัพยากร (+5,000 Zold / +20 ยา) ไม่ให้ยัดวัสดุ T1–T10 เต็มกระเป๋า',
      'เพิ่มเมนู About แสดงเวอร์ชันล่าสุด รายการแก้ไข และสิ่งที่ควรตรวจสอบในหน้าตั้งค่า (System)',
    ],
    checkItems: [
      'ลองคราฟต์ / Enhance / Refine แล้วรีเฟรชหน้าเว็บหรือปิดเปิดใหม่ ของและระดับต้องยังอยู่ครบ',
      'เข้า Blacksmith → Refine ที่ขั้น +0 ถึง +3 ช่องใบ Protection ต้องขึ้นว่า "ขั้นนี้ปลอดภัย ไม่ต้องใช้"',
      'เช็กป้ายเวอร์ชันในหน้า System ว่าเป็น v0.1.1 เพื่อยืนยันว่าเปิดใช้งาน Build ล่าสุดแล้ว',
    ],
  },
];
