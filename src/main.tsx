import ReactDOM from 'react-dom/client';
import App from './components/App';
import './index.css';

// โหลดฟอนต์ก่อนเริ่ม เพื่อให้ข้อความใน Phaser ใช้ฟอนต์ถูกตัว
const fonts = ['700 16px "Pixelify Sans"', '700 16px "Chakra Petch"'];
Promise.race([
  Promise.all(fonts.map((f) => document.fonts.load(f, 'Lv.1 ชั้น'))),
  new Promise((r) => setTimeout(r, 2500)),
]).finally(() => {
  // ไม่ใช้ StrictMode เพื่อไม่ให้ Phaser ถูกสร้างซ้ำ
  ReactDOM.createRoot(document.getElementById('root')!).render(<App />);
});
