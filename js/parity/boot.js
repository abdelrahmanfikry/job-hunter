// parity/boot.js — بيتنادى مرة واحدة وقت تشغيل الموقع: إعدادات الشكل + نقل بيانات النسخة القديمة خالص.
import { startAppearance } from './appearance.js';
import { migrateClassic } from './data.js';

export function boot() {
  try { startAppearance(); } catch (e) { console.error(e); }
  try { migrateClassic(); } catch (e) { console.error(e); }
}
