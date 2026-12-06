// parity/docs.js — ملفات كل وظيفة (السيرة اللي بعتها، عرض الشغل PDF، صور…) + مهام الوظيفة جوّه لوحة الوظيفة.
// الملفات في IndexedDB على الجهاز ده بس (مش بتتزامن — كبيرة)؛ القديم كان بيحطها في localStorage (jobFiles_<id>) وبتتنقل هنا مرة واحدة.
import * as store from '../store.js';
import { T, num, fmtDate } from '../i18n.js';
import { html, render, icon, $, toast, confirmBox } from '../ui.js';

const DB = 'job-hunter-files', ST = 'files', MAX = 10 * 1024 * 1024;
let dbp = null;
function db() {
  if (dbp) return dbp;
  dbp = new Promise((res, rej) => {
    if (!self.indexedDB) return rej(new Error('no-idb'));
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => { const s = r.result.createObjectStore(ST, { keyPath: 'id' }); s.createIndex('job', 'jobId'); };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
  return dbp;
}
const tx = async (mode, fn) => { const d = await db(); return new Promise((res, rej) => { const t = d.transaction(ST, mode); const out = fn(t.objectStore(ST)); t.oncomplete = () => res(out && 'result' in out ? out.result : out); t.onerror = () => rej(t.error); }); };

export async function listFiles(jobId) {
  await migrateOld(jobId);
  const d = await db();
  return new Promise((res, rej) => { const r = d.transaction(ST).objectStore(ST).index('job').getAll(String(jobId)); r.onsuccess = () => res((r.result || []).sort((a, b) => b.at - a.at)); r.onerror = () => rej(r.error); });
}
export async function addFile(jobId, file) {
  if (file.size > MAX) throw new Error('size');
  const rec = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), jobId: String(jobId), name: file.name || 'file', type: file.type || '', size: file.size, at: Date.now(), blob: file };
  await tx('readwrite', s => s.put(rec)); return rec;
}
export const getFile = id => tx('readonly', s => s.get(id));
export const removeFile = id => tx('readwrite', s => s.delete(id));
export const putFile = rec => tx('readwrite', s => s.put(rec));

// jobFiles_<id> = [{ name, data: dataURL }] من النسخة القديمة
async function migrateOld(jobId) {
  const k = 'jobFiles_' + jobId; let old; try { old = JSON.parse(localStorage.getItem(k) || 'null'); } catch (_) { old = null; }
  if (!Array.isArray(old) || !old.length) return;
  for (const f of old) {
    try { const b = await (await fetch(f.data)).blob(); await putFile({ id: 'old' + Math.random().toString(36).slice(2, 9), jobId: String(jobId), name: f.name || 'file', type: b.type, size: b.size, at: Date.now(), blob: b }); } catch (_) {}
  }
  try { localStorage.removeItem(k); } catch (_) {}
}
const size = n => n < 1024 ? num(n) + ' B' : n < 1048576 ? num(Math.round(n / 1024)) + ' KB' : num(Math.round(n / 104857.6) / 10) + ' MB';

export function mountJobExtras(host, job) {
  if (!host || host._mounted) return; host._mounted = true;
  const jid = String(job.id);
  let files = null, err = false;
  const paint = () => {
    if (!host.isConnected) return;
    const list = (store.db.tasks || []).filter(t => t && String(t.jobId) === jid).sort((a, b) => (a.completed ? 1 : 0) - (b.completed ? 1 : 0) || (a.dueDate || '9999').localeCompare(b.dueDate || '9999'));
    render(host, html`<h3 class="jd-h">${T('Tasks', 'المهام')}</h3>
      ${list.length ? html`<ul class="jx-tasks">${list.map(t => html`<li class="${t.completed ? 'done' : ''}"><button type="button" class="tk-check" data-x="done" data-id="${t.id}" aria-pressed="${!!t.completed}" aria-label="${t.completed ? T('Mark as not done', 'رجّعها مش خلصانة') : T('Mark as done', 'علّمها خلصت')}: ${t.title}">${icon('check', 12)}</button>
        <button type="button" class="jx-t" data-x="edit" data-id="${t.id}" dir="auto">${t.title}</button>${t.dueDate ? html`<span class="small muted">${fmtDate(t.dueDate)}</span>` : ''}</li>`)}</ul>` : ''}
      <button type="button" class="btn btn-sm" data-x="task">${icon('plus', 14)}${T('Add a task for this job', 'ضيف مهمة للوظيفة دي')}</button>
      <h3 class="jd-h jx-fh">${T('Files', 'الملفات')}</h3>
      ${err ? html`<p class="small muted">${T('Files can’t be saved in this browser.', 'المتصفح ده مش بيحفظ ملفات.')}</p>`
        : files == null ? html`<p class="small faint">…</p>`
        : html`${files.length ? html`<ul class="jx-files">${files.map(f => html`<li>${icon('career', 16)}<button type="button" class="jx-fn" data-x="open" data-id="${f.id}" dir="auto">${f.name}</button>
            <span class="small muted num">${size(f.size)}</span><button type="button" class="icon-btn gr-x" data-x="rm" data-id="${f.id}" aria-label="${T('Remove', 'شيل')}: ${f.name}">${icon('close', 14)}</button></li>`)}</ul>` : ''}
          <label class="btn btn-sm" for="jx-up-${jid}">${icon('upload', 14)}${T('Attach a file', 'ارفع ملف')}</label><input type="file" id="jx-up-${jid}" multiple hidden data-x-up>
          <p class="hint">${T('The CV you sent, the job offer, notes… Saved on this device only (up to 10 MB each).', 'السيرة اللي بعتها، العرض، ملاحظات… بتتحفظ على الجهاز ده بس (لحد ١٠ ميجا للملف).')}</p>`}`);
  };
  const load = () => listFiles(jid).then(f => { files = f; paint(); }).catch(() => { err = true; paint(); });
  paint(); load();
  const off = store.on('change', e => { if (!host.isConnected) { off(); return; } if (!e || e.kind === 'task' || e.all) paint(); });
  host.addEventListener('click', async e => {
    const b = e.target.closest('[data-x]'); if (!b) return;
    const a = b.dataset.x, id = b.dataset.id;
    if (a === 'task') import('../views/tasks.js').then(m => m.taskForm(null, { jobId: job.id, category: 'application' }));
    else if (a === 'done') import('../views/tasks.js').then(m => m.toggleDone(id));
    else if (a === 'edit') import('../views/tasks.js').then(m => m.taskForm(store.task(id)));
    else if (a === 'open') {
      const f = await getFile(id); if (!f) return;
      const url = URL.createObjectURL(f.blob), x = document.createElement('a'); x.href = url; x.download = f.name; document.body.appendChild(x); x.click();
      setTimeout(() => { URL.revokeObjectURL(url); x.remove(); }, 1000);
    } else if (a === 'rm') {
      const f = files.find(x => x.id === id); if (!f || !await confirmBox(T(`Remove ${f.name}?`, `تشيل ${f.name}؟`), { ok: T('Remove', 'شيل'), danger: true })) return;
      await removeFile(id); await load(); toast(T('File removed', 'الملف اتشال'), { undo: async () => { await putFile(f); load(); } });
    }
  });
  host.addEventListener('change', async e => {
    if (!e.target.matches('[data-x-up]')) return;
    const list = [...e.target.files]; e.target.value = '';
    let ok = 0;
    for (const f of list) { try { await addFile(jid, f); ok++; } catch (er) { toast(er.message === 'size' ? T(`${f.name} is larger than 10 MB`, `${f.name} أكبر من ١٠ ميجا`) : T('Could not save the file', 'مقدرتش أحفظ الملف'), { kind: 'err' }); } }
    if (ok) { await load(); toast(T(`${ok} file(s) attached`, `اترفع ${num(ok)} ملف`)); }
  });
}
