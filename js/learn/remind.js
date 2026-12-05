// remind.js — تذكير المذاكرة (إشعار المتصفح) — بيشتغل بس والتطبيق مفتوح.
import * as E from './engine.js';
import { T } from '../i18n.js';

let timer = 0;
export function armReminder() {
  clearTimeout(timer);
  const s = E.load();
  if (!s.remind || !s.remind.on || !E.followed(s).length) return null;
  if (!('Notification' in window) || Notification.permission !== 'granted') return null;
  const [h, m] = String(s.remind.time || '20:00').split(':').map(Number);
  const now = new Date(), at = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h || 0, m || 0);
  if (at <= now) at.setDate(at.getDate() + 1);
  const ms = at - now;
  if (ms > 2 ** 31 - 1) return null;
  timer = setTimeout(() => {
    const st = E.load(), today = E.iso(new Date());
    if (!E.activeDays(st).has(today)) {
      const plan = E.schedule(st, { days: 1 }), first = plan.days[0] && plan.days[0].items[0];
      try {
        new Notification(T('Time to study', 'وقت المذاكرة'), {
          body: first ? T(`Next: ${first.lesson.t[0]} (${first.min} min)`, `الجاي: ${first.lesson.t[1]} (${first.min} دقيقة)`) : T('Keep your streak going', 'حافظ على السلسلة بتاعتك'),
          tag: 'jh-learn', icon: 'icon.svg',
        });
      } catch (_) {}
    }
    armReminder();
  }, ms);
  return at;
}
