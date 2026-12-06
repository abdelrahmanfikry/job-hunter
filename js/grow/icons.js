// grow/icons.js — أيقونات خاصة بالأجزاء دي (بنفس شكل أيقونات ui.js)
import { raw, icon } from '../ui.js';
export const PATHS = {
  mic: 'M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5 11a7 7 0 0 0 14 0M12 18v3M8 21h8',
  review: 'M4 5h16v11H8l-4 4zM8 9h8M8 12h5',
  trend: 'M3 17l6-6 4 4 8-8M15 7h6v6',
  speaker: 'M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11',
};
export const gi = (n, s = 18) => PATHS[n] ? raw(`<svg class="i i-${n}" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${PATHS[n]}"/></svg>`) : icon(n, s);
