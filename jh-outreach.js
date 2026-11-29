/* jh-outreach.js — Job Hunter: جهة الاتصال لكل وظيفة، رسايل متابعة/شكر جاهزة (mailto + نسخ)، استيراد CSV،
   إضافة سريعة من الرئيسية، وبحث حقيقي في مواقع الوظائف (بيفتح بحث الموقع نفسه في تبويب جديد).
   لازم يتحمّل بعد jh-core.js. كل ميزة ليها مفتاح في Settings ← Smart tools ← «Outreach & import». */
(function () {
  'use strict';
  if (!window.JH || window.JHOutreach) return;
  var JH = window.JH, T = JH.T, esc = JH.esc, G = JH.get;
  var $ = function (id) { return document.getElementById(id); };
  var DIR = T('rtl', 'ltr');
  function clean(v) { return String(v == null ? '' : v).replace(/[<>]/g, '').replace(/\s+/g, ' ').trim(); }
  function cleanText(v) { return String(v == null ? '' : v).replace(/[<>]/g, '').replace(/\r\n/g, '\n').trim(); }
  function httpUrl(v) { v = clean(v); if (!v) return ''; if (!/^https?:\/\//i.test(v)) { if (/^[\w-]+(\.[\w-]+)+([/?#].*)?$/.test(v)) v = 'https://' + v; else return ''; } try { var u = new URL(v); return /^https?:$/.test(u.protocol) ? u.href : ''; } catch (_) { return ''; } }
  function validEmail(v) { return /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[^\s@<>"',;]+$/.test(v); }

  /* ---------- القوالب ---------- */
  var TPL_FOLLOW = 'Subject: Following up on my application — {role}\n\nHi {contact},\n\nI applied for the {role} position at {company} on {date} and wanted to follow up on my application. I am still very interested in the role and would be glad to share any additional information.\n\nThank you for your time.\n\nBest regards,\n{me}';
  var TPL_THANKS = 'Subject: Thank you — {role} interview\n\nHi {contact},\n\nThank you for taking the time to speak with me about the {role} position at {company}. I enjoyed our conversation and I am excited about the opportunity.\n\nPlease let me know if you need anything else from me.\n\nBest regards,\n{me}';
  function niceDate(isoStr) { var d = JH.parse(isoStr); if (!d) return 'recently'; try { return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (_) { return String(isoStr); } }
  function me() {
    var n = clean(G('myName')); if (n) return n;
    try { if (typeof currentUser !== 'undefined' && currentUser) return clean([currentUser.firstName, currentUser.lastName].filter(Boolean).join(' ') || currentUser.contactPerson || ''); } catch (_) {}
    return '';
  }
  function compose(job, kind) {
    var tpl = String(G(kind === 'thanks' ? 'tplThanks' : 'tplFollow') || (kind === 'thanks' ? TPL_THANKS : TPL_FOLLOW)).replace(/\r\n/g, '\n');
    var vars = { company: clean(job.company) || 'your company', role: clean(job.title) || 'the', date: niceDate(job.dateApplied), contact: clean(job.contactName) || 'there', me: me() };
    var text = tpl.replace(/\{(company|role|date|contact|me)\}/g, function (_, k) { return vars[k]; });
    var subject = kind === 'thanks' ? 'Thank you — ' + vars.role : 'Following up — ' + vars.role, body = text, m = text.match(/^\s*subject\s*:\s*(.*)\n?/i);
    if (m) { subject = m[1].trim() || subject; body = text.slice(m[0].length); }
    body = body.replace(/^\n+/, '').replace(/\s+$/, '');
    var to = validEmail(job.contactEmail || '') ? job.contactEmail : '';
    return { to: to, subject: subject, body: body, text: 'Subject: ' + subject + '\n\n' + body,
      mailto: 'mailto:' + encodeURIComponent(to) + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body.replace(/\n/g, '\r\n')) };
  }
  function copy(text, okMsg) {
    var done = function () { JH.toast(okMsg || T('اتنسخ', 'Copied'), 'success'); }, fail = function () {
      try { var ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;top:-999px;opacity:0'; document.body.appendChild(ta); ta.select(); var ok = document.execCommand('copy'); ta.remove(); if (ok) return done(); } catch (_) {}
      JH.toast(T('ماقدرتش أنسخ', 'Could not copy'), 'error');
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fail); else fail();
  }

  /* ---------- 1) لوحة «Contact & outreach» في تفاصيل الوظيفة ---------- */
  var openId = null;
  function panel(job) {
    var body = document.querySelector('#jobDetailsModal .modal-body'); if (!body) return;
    var p = $('jh-outreach-panel');
    if (!p) {
      p = document.createElement('div'); p.id = 'jh-outreach-panel'; p.className = 'jh-o-panel'; p.dir = DIR; body.appendChild(p);
      p.addEventListener('change', function (e) { var el = e.target.closest('[data-of]'); if (el) saveField(el); });
      p.addEventListener('click', onPanelClick);
    }
    openId = job.id;
    var link = httpUrl(job.contactLink);
    p.innerHTML =
      '<h4><i class="fas fa-address-card"></i> ' + T('جهة الاتصال والمراسلة', 'Contact & outreach') + '</h4>' +
      '<div class="jh-o-grid">' +
        '<label>' + T('اسم المسؤول', 'Contact name') + '<input type="text" id="jh-o-name" data-of="contactName" maxlength="80" autocomplete="off" value="' + esc(job.contactName || '') + '" placeholder="' + T('مثال: سارة جونسون', 'e.g. Sarah Johnson') + '"></label>' +
        '<label>' + T('الإيميل', 'Email') + '<input type="email" id="jh-o-email" data-of="contactEmail" maxlength="120" autocomplete="off" dir="ltr" value="' + esc(job.contactEmail || '') + '" placeholder="name@company.com"></label>' +
        '<label>' + T('لينك البروفايل', 'Profile link') + '<input type="url" id="jh-o-link" data-of="contactLink" maxlength="300" autocomplete="off" dir="ltr" value="' + esc(job.contactLink || '') + '" placeholder="linkedin.com/in/…"></label>' +
      '</div>' +
      '<div class="jh-o-actions">' +
        '<span class="jh-o-pair"><button type="button" class="btn-secondary" data-o="follow"><i class="fas fa-reply"></i> ' + T('رسالة متابعة', 'Follow-up email') + '</button><button type="button" class="btn-secondary jh-o-copy" data-o="copy-follow" title="' + T('انسخ نص رسالة المتابعة', 'Copy the follow-up text') + '" aria-label="' + T('انسخ نص رسالة المتابعة', 'Copy the follow-up text') + '"><i class="fas fa-copy"></i> ' + T('نسخ', 'Copy') + '</button></span>' +
        '<span class="jh-o-pair"><button type="button" class="btn-secondary" data-o="thanks"><i class="fas fa-handshake"></i> ' + T('رسالة شكر', 'Thank-you email') + '</button><button type="button" class="btn-secondary jh-o-copy" data-o="copy-thanks" title="' + T('انسخ نص رسالة الشكر', 'Copy the thank-you text') + '" aria-label="' + T('انسخ نص رسالة الشكر', 'Copy the thank-you text') + '"><i class="fas fa-copy"></i> ' + T('نسخ', 'Copy') + '</button></span>' +
      '</div>' +
      '<p class="jh-o-meta"><span id="jh-o-meta">' + metaText(job) + '</span>' +
        (link ? '<a class="jh-o-profile" href="' + esc(link) + '" target="_blank" rel="noopener"><i class="fas fa-external-link-alt"></i> ' + T('افتح بروفايل جهة الاتصال', 'Open contact profile') + '</a>' : '') +
      '</p>';
  }
  function metaText(job) {
    var s = job.lastFollowUp ? T('آخر متابعة: ', 'Last follow-up: ') + esc(job.lastFollowUp) : T('لسه مااتبعتش متابعة', 'No follow-up sent yet');
    return s + ' · <a href="#" data-o="templates">' + T('عدّل القوالب', 'Edit templates') + '</a>';
  }
  function saveField(el) {
    var job = JH.job(openId); if (!job) return;
    var k = el.dataset.of, v = clean(el.value);
    if (k === 'contactEmail' && v && !validEmail(v)) { JH.toast(T('الإيميل مش مظبوط', 'That email doesn’t look right'), 'error'); el.value = job.contactEmail || ''; return; }
    if (k === 'contactLink' && v) { var u = httpUrl(v); if (!u) { JH.toast(T('اللينك لازم يبدأ بـ http أو https', 'The link must be a web address (http/https)'), 'error'); el.value = job.contactLink || ''; return; } v = u; }
    if ((job[k] || '') === v) { el.value = v; return; }
    if (v) job[k] = v; else delete job[k];
    JH.touch();
    if (k === 'contactLink') panel(job); else el.value = v;
  }
  function onPanelClick(e) {
    var b = e.target.closest('[data-o]'); if (!b) return;
    var job = JH.job(openId), a = b.dataset.o; if (!job) return;
    if (a === 'templates') { e.preventDefault(); if (typeof window.closeJobDetailsModal === 'function') window.closeJobDetailsModal(); return JH.settings.open('outreach'); }
    if (a === 'copy-follow' || a === 'copy-thanks') return copy(compose(job, a === 'copy-thanks' ? 'thanks' : 'follow').text, T('نص الرسالة اتنسخ', 'Email text copied'));
    var mail = compose(job, a);
    window.open(mail.mailto, '_self');
    if (a === 'follow') {
      job.lastFollowUp = JH.today(); JH.touch();
      try { if (window.JHPlus && JHPlus.paint) JHPlus.paint(); } catch (_) {}
      var m = $('jh-o-meta'); if (m) m.innerHTML = metaText(job);
      JH.toast(T('اتسجّلت متابعة النهارده', 'Marked as followed up today'), 'success');
    }
    if (!mail.to) JH.toast(T('مفيش إيميل لجهة الاتصال — اكتبه في تطبيق الإيميل', 'No contact email saved — add the address in your mail app'), 'info');
  }
  JH.on('job:open', panel);

  /* ---------- 2) استيراد CSV ---------- */
  var STATUSES = ['saved', 'applied', 'interview', 'offer', 'rejected'], PRIOS = ['high', 'medium', 'low'];
  var ALIAS = { title: 'title', 'job title': 'title', role: 'title', position: 'title', company: 'company', location: 'location', status: 'status', priority: 'priority', salary: 'salary', type: 'type',
    dateapplied: 'dateApplied', 'date applied': 'dateApplied', applied: 'dateApplied', date: 'dateApplied', lastfollowup: 'lastFollowUp', 'last follow-up': 'lastFollowUp', 'last follow up': 'lastFollowUp',
    url: 'url', link: 'url', notes: 'notes', description: 'description' };
  function parseCsv(text) {
    text = String(text).replace(/^﻿/, '');
    var first = text.split(/\r?\n/)[0] || '', cnt = function (ch) { return first.split(ch).length - 1; };
    var delim = cnt(';') > cnt(',') && cnt(';') >= cnt('\t') ? ';' : cnt('\t') > cnt(',') ? '\t' : ',';
    var rows = [], row = [], cur = '', q = false;
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      if (q) { if (ch === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; }
      else if (ch === '"') q = true;
      else if (ch === delim) { row.push(cur); cur = ''; }
      else if (ch === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; }
      else if (ch !== '\r') cur += ch;
    }
    if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
    return rows.filter(function (r) { return r.some(function (c) { return String(c).trim() !== ''; }); });
  }
  function isoDate(v) { v = clean(v); if (!v) return ''; if (/^\d{4}-\d{2}-\d{2}$/.test(v) && JH.parse(v)) return v; var d = new Date(v); return isNaN(d) ? '' : JH.iso(d); }
  function plan(text) {
    var rows = parseCsv(text); if (rows.length < 2) return { error: T('الملف فاضي أو مش CSV', 'The file is empty or not a CSV') };
    var idx = {}; rows[0].forEach(function (h, i) { var k = ALIAS[String(h).replace(/^﻿/, '').trim().toLowerCase()]; if (k && idx[k] == null) idx[k] = i; });
    if (idx.title == null) return { error: T('لازم عمود اسمه title (استخدم ملف التصدير كقالب)', 'A “title” column is required (use the export file as a template)') };
    var seen = {}; JH.jobs().forEach(function (j) { seen[(clean(j.title) + '|' + clean(j.company)).toLowerCase()] = 1; });
    var add = [], dup = 0, bad = 0;
    rows.slice(1).forEach(function (r) {
      var g = function (k) { return idx[k] == null ? '' : clean(r[idx[k]]); }, gt = function (k) { return idx[k] == null ? '' : cleanText(r[idx[k]]); };
      var title = g('title'), company = g('company'); if (!title) { bad++; return; }
      var key = (title + '|' + company).toLowerCase(); if (seen[key]) { dup++; return; } seen[key] = 1;
      var st = g('status').toLowerCase(), pr = g('priority').toLowerCase(), j = {
        title: title, company: company, location: g('location'), status: STATUSES.indexOf(st) >= 0 ? st : 'saved', priority: PRIOS.indexOf(pr) >= 0 ? pr : 'medium',
        salary: g('salary'), type: g('type') || 'full-time', dateApplied: isoDate(g('dateApplied')), url: httpUrl(g('url')), description: gt('description'), requirements: [], notes: gt('notes'), datePosted: 'Imported'
      };
      var lf = isoDate(g('lastFollowUp')); if (lf) j.lastFollowUp = lf;
      add.push(j);
    });
    return { add: add, dup: dup, bad: bad };
  }
  function importText(text) {
    var p = plan(text); if (p.error) return JH.toast(p.error, 'error');
    var extra = (p.dup ? T(' — ' + p.dup + ' مكرر هيتساب', ' — ' + p.dup + ' duplicate(s) skipped') : '') + (p.bad ? T(' — ' + p.bad + ' صف من غير عنوان هيتساب', ' — ' + p.bad + ' row(s) without a title skipped') : '');
    if (!p.add.length) return JH.toast(T('مفيش وظائف جديدة في الملف', 'No new jobs in this file') + extra, 'info');
    if (!window.confirm(T('استيراد ' + p.add.length + ' وظيفة جديدة؟', 'Import ' + p.add.length + ' new job(s)?') + extra)) return;
    var jobs = JH.jobs(); p.add.forEach(function (j) { j.id = JH.nextId(jobs); jobs.push(j); });
    JH.touch(); JH.rerender();
    JH.toast(T('اتضاف ' + p.add.length + ' وظيفة', p.add.length + ' job(s) imported'), 'success');
    return p;
  }
  function fileInput() {
    var f = $('jh-o-file'); if (f) return f;
    f = document.createElement('input'); f.type = 'file'; f.id = 'jh-o-file'; f.accept = '.csv,text/csv'; f.hidden = true; document.body.appendChild(f);
    f.addEventListener('change', function () {
      var file = f.files && f.files[0]; if (!file) return;
      var fr = new FileReader(); fr.onload = function () { importText(String(fr.result)); f.value = ''; }; fr.onerror = function () { JH.toast(T('ماقدرتش أقرا الملف', 'Could not read the file'), 'error'); f.value = ''; };
      fr.readAsText(file);
    });
    return f;
  }
  function pickCsv() { fileInput().click(); }
  function importButton() {
    var row = document.querySelector('#jobsPage .filters'); if (!row || $('jh-o-import')) return;
    var b = document.createElement('button'); b.type = 'button'; b.className = 'sort-btn'; b.id = 'jh-o-import'; b.title = T('نفس أعمدة ملف التصدير', 'Same columns as the export file');
    b.innerHTML = '<i class="fas fa-file-import"></i><span>' + T('استيراد CSV', 'Import CSV') + '</span>'; b.addEventListener('click', pickCsv); row.appendChild(b);
  }
  JH.on('page:jobs', importButton);

  /* ---------- 3) إضافة سريعة في الرئيسية ---------- */
  function paintQuick() {
    var page = $('dashboardPage'), grid = page && page.querySelector('.stats-grid'), q = $('jh-outreach-quick');
    if (!page || !grid) return;
    if (G('quickAdd') === false) { if (q) q.remove(); return; }
    if (q) { if (q.parentNode !== page) page.insertBefore(q, grid); return; }
    q = document.createElement('form'); q.id = 'jh-outreach-quick'; q.className = 'jh-o-quick'; q.dir = DIR; q.autocomplete = 'off'; q.noValidate = false;
    q.innerHTML = '<strong><i class="fas fa-bolt"></i> ' + T('إضافة سريعة', 'Quick add') + '</strong>' +
      '<input name="title" required maxlength="120" aria-label="' + T('عنوان الوظيفة', 'Job title') + '" placeholder="' + T('عنوان الوظيفة', 'Job title') + '">' +
      '<input name="company" required maxlength="120" aria-label="' + T('الشركة', 'Company') + '" placeholder="' + T('الشركة', 'Company') + '">' +
      '<input name="url" maxlength="400" dir="ltr" inputmode="url" aria-label="' + T('لينك الإعلان (اختياري)', 'Posting link (optional)') + '" placeholder="' + T('لينك الإعلان (اختياري)', 'Link (optional)') + '">' +
      '<select name="status" aria-label="' + T('الحالة', 'Status') + '"><option value="saved">' + T('محفوظة', 'Saved') + '</option><option value="applied">' + T('قدّمت', 'Applied') + '</option></select>' +
      '<button type="submit" class="btn-primary"><i class="fas fa-plus"></i> ' + T('ضيف', 'Add') + '</button>';
    page.insertBefore(q, grid);
    q.addEventListener('submit', function (e) {
      e.preventDefault();
      var f = q.elements, title = clean(f.title.value), company = clean(f.company.value), raw = clean(f.url.value), url = httpUrl(raw);
      if (!title || !company) return JH.toast(T('اكتب عنوان الوظيفة والشركة', 'Enter the job title and the company'), 'error');
      if (raw && !url) return JH.toast(T('اللينك مش مظبوط', 'That link doesn’t look right'), 'error');
      var st = f.status.value === 'applied' ? 'applied' : 'saved', jobs = JH.jobs();
      jobs.push({ id: JH.nextId(jobs), title: title, company: company, location: '', salary: '', type: 'full-time', status: st, dateApplied: st === 'applied' ? JH.today() : '', url: url, description: '', requirements: [], notes: '', datePosted: 'Today', priority: 'medium' });
      JH.touch(); q.reset();
      try { if (typeof window.updateDashboardStats === 'function') window.updateDashboardStats(); if (window.JHPlus && JHPlus.paint) JHPlus.paint(); } catch (_) {}
      JH.toast(T('اتضافت: ', 'Added: ') + title + ' — ' + company, 'success');
      f.title.focus();
    });
  }
  JH.on('dashboard', paintQuick); JH.on('page:dashboard', paintQuick);

  /* ---------- 4) بحث حقيقي في مواقع الوظائف ---------- */
  // صيغ الروابط دي متأكَّد منها (نوفمبر 2026): LinkedIn ?keywords=&location= · Indeed ?q=&l= · Wuzzuf ?q= · Google ?q= (+ ibp=htl;jobs للوحة الوظائف)
  var SITES = [
    { id: 'linkedin', name: 'LinkedIn', icon: 'fab fa-linkedin', url: function (k, l) { return 'https://www.linkedin.com/jobs/search/?keywords=' + encodeURIComponent(k) + (l ? '&location=' + encodeURIComponent(l) : ''); } },
    { id: 'indeed', name: 'Indeed', icon: 'fas fa-briefcase', url: function (k, l) { return 'https://www.indeed.com/jobs?q=' + encodeURIComponent(k) + (l ? '&l=' + encodeURIComponent(l) : ''); } },
    { id: 'wuzzuf', name: 'Wuzzuf', icon: 'fas fa-search', note: T('بيدوّر بالكلمات بس', 'keywords only'), url: function (k) { return 'https://wuzzuf.net/search/jobs?q=' + encodeURIComponent(k); } },
    { id: 'google', name: 'Google', icon: 'fab fa-google', url: function (k, l) { return 'https://www.google.com/search?q=' + encodeURIComponent(k + (l ? ' ' + l : '') + ' jobs') + '&ibp=htl%3Bjobs'; } }
  ];
  function siteOn(s) { return G('searchSite_' + s.id) !== false; }
  function links() {
    var box = $('jh-o-sites'); if (!box) return;
    var k = clean($('jh-o-kw').value), l = clean($('jh-o-loc').value), on = SITES.filter(siteOn);
    box.innerHTML = on.length ? on.map(function (s) {
      return k ? '<a class="jh-o-site" data-site="' + s.id + '" href="' + esc(s.url(k, l)) + '" target="_blank" rel="noopener"><i class="' + s.icon + '"></i> ' + s.name + (s.note ? ' <small>(' + esc(s.note) + ')</small>' : '') + '</a>'
        : '<a class="jh-o-site off" data-site="' + s.id + '" role="link" aria-disabled="true" tabindex="0"><i class="' + s.icon + '"></i> ' + s.name + '</a>';
    }).join('') : '<span class="jh-o-none">' + T('كل المواقع مقفولة من الإعدادات', 'All sites are turned off in Settings') + '</span>';
  }
  function paintSearch() {
    var page = $('searchPage'), host = page && (page.querySelector('.p-6') || page), form = $('jobSearchForm'); if (!host) return;
    var s = $('jh-outreach-search');
    if (!s) {
      s = document.createElement('div'); s.id = 'jh-outreach-search'; s.className = 'jh-o-search'; s.dir = DIR;
      s.innerHTML = '<h4><i class="fas fa-globe"></i> ' + T('دوّر في مواقع الوظائف الحقيقية', 'Search real job sites') + '</h4>' +
        '<div class="jh-o-srow"><input type="text" id="jh-o-kw" maxlength="120" aria-label="' + T('كلمات البحث', 'Keywords') + '" placeholder="' + T('كلمات البحث (مثال: Frontend developer)', 'Keywords (e.g. Frontend developer)') + '">' +
        '<input type="text" id="jh-o-loc" maxlength="80" aria-label="' + T('المكان', 'Location') + '" placeholder="' + T('المكان (اختياري)', 'Location (optional)') + '"></div>' +
        '<div class="jh-o-sites" id="jh-o-sites"></div>' +
        '<p class="jh-o-hint">' + T('كل زرار بيفتح بحث الموقع نفسه في تبويب جديد — النتايج من الموقع مش من Job Hunter. النتايج اللي تحت دي تجريبية.', 'Each button opens that site’s own search in a new tab — results come from the site, not from Job Hunter. The results below are sample data.') + '</p>';
      if (form && form.parentNode === host) host.insertBefore(s, form); else host.insertBefore(s, host.firstChild);
      s.addEventListener('input', links);
      s.addEventListener('click', function (e) { var a = e.target.closest('.jh-o-site.off'); if (a) { e.preventDefault(); JH.toast(T('اكتب كلمات البحث الأول', 'Type some keywords first'), 'info'); $('jh-o-kw').focus(); } });
      s.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.id && /^jh-o-(kw|loc)$/.test(e.target.id)) { var a = s.querySelector('.jh-o-site:not(.off)'); if (a) a.click(); } });
      var kw = $('searchKeywords'), lc = $('searchLocation');
      if (kw && kw.value) $('jh-o-kw').value = kw.value;
      $('jh-o-loc').value = (lc && lc.value) || clean(G('searchLocation')) || '';
    }
    links();
  }
  JH.on('page:search', paintSearch);

  /* ---------- 5) الإعدادات (Settings ← Smart tools) ---------- */
  var TPL_HINT = T('أول سطر يبدأ بـ Subject: هو عنوان الرسالة. المتغيرات: {company} {role} {date} {contact} {me}', 'A first line starting with “Subject:” becomes the email subject. Variables: {company} {role} {date} {contact} {me}');
  JH.settings.add({ id: 'outreach', title: T('المراسلات والاستيراد', 'Outreach & import'), icon: 'fa-envelope', items: [
    { key: 'myName', type: 'text', default: '', label: T('اسمك في توقيع الرسالة', 'Your name (email signature)'), hint: T('بيتحط مكان {me}', 'Used for {me}'), placeholder: T('الاسم', 'Your name') },
    { key: 'tplFollow', type: 'textarea', default: TPL_FOLLOW, rows: 9, label: T('قالب رسالة المتابعة', 'Follow-up email template'), hint: TPL_HINT },
    { key: 'tplThanks', type: 'textarea', default: TPL_THANKS, rows: 9, label: T('قالب رسالة الشكر بعد المقابلة', 'Thank-you email template'), hint: TPL_HINT },
    { type: 'action', label: T('رجّع القوالب الأصلية', 'Reset templates'), hint: T('يرجّع نص القالبين زي الأول', 'Restores both templates to the original text'), button: T('رجّع', 'Reset'), run: function () { JH.set('tplFollow', TPL_FOLLOW); JH.set('tplThanks', TPL_THANKS); JH.settings.render(); JH.toast(T('القوالب رجعت للأصل', 'Templates restored'), 'success'); } },
    { key: 'quickAdd', type: 'toggle', default: true, label: T('كارت الإضافة السريعة في الرئيسية', 'Quick-add card on the dashboard'), hint: T('عنوان + شركة + لينك وتضيف وظيفة في ثانية', 'Title + company + link, and the job is added') },
    { type: 'action', label: T('استيراد وظائف من CSV', 'Import jobs from CSV'), hint: T('نفس أعمدة ملف التصدير — المكرر (نفس العنوان والشركة) بيتساب', 'Same columns as the export file — duplicates (same title and company) are skipped'), button: T('اختار ملف', 'Choose file'), run: pickCsv },
    { key: 'searchLocation', type: 'text', default: '', label: T('المكان الافتراضي للبحث', 'Default search location'), hint: T('بيتكتب تلقائي في بحث مواقع الوظائف', 'Pre-filled in the job-sites search'), placeholder: 'Cairo, Egypt' },
    { key: 'searchSite_linkedin', type: 'toggle', default: true, label: T('زرار LinkedIn في البحث', 'LinkedIn button in search') },
    { key: 'searchSite_indeed', type: 'toggle', default: true, label: T('زرار Indeed في البحث', 'Indeed button in search') },
    { key: 'searchSite_wuzzuf', type: 'toggle', default: true, label: T('زرار Wuzzuf في البحث', 'Wuzzuf button in search') },
    { key: 'searchSite_google', type: 'toggle', default: true, label: T('زرار Google في البحث', 'Google button in search') }
  ] });
  JH.on('setting', function (e) {
    if (!e || !e.key) return;
    if (e.key === 'quickAdd') paintQuick();
    else if (/^searchSite_/.test(e.key)) links();
    else if (e.key === 'searchLocation') { var l = $('jh-o-loc'); if (l && !l.value) { l.value = clean(e.value); links(); } }
  });

  function boot() { fileInput(); importButton(); var d = $('dashboardPage'); if (d && d.style.display !== 'none') paintQuick(); var s = $('searchPage'); if (s && s.style.display !== 'none' && s.offsetParent !== null) paintSearch(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(boot, 0); }); else setTimeout(boot, 0);
  window.JHOutreach = { compose: compose, plan: plan, importText: importText, sites: SITES, defaults: { follow: TPL_FOLLOW, thanks: TPL_THANKS }, searchUrl: function (id, k, l) { var s = SITES.filter(function (x) { return x.id === id; })[0]; return s ? s.url(clean(k), clean(l)) : ''; } };
})();
