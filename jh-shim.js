/* jh-shim.js — لازم يتحمّل قبل script.js.
   كل مواقعي على نفس الدومين (github.io) والتخزين مشترك بينها، ومفاتيح التطبيق ده عامة (users, darkMode, notifications…)
   فكانت بتتخلط مع مواقع تانية — والأخطر: زرار «Clear cache / Reset» كان بينادي localStorage.clear() فيمسح بيانات كل المواقع.
   الملف ده بيحط البادئة job-hunter: قدام مفاتيح الصفحة دي، وينقل القديم مرة واحدة، ويخلي clear() يمسح مفاتيح التطبيق ده بس. */
(function () {
  'use strict';
  var P = 'job-hunter:', ls, SP = window.Storage && Storage.prototype;
  try { ls = window.localStorage; } catch (e) { return; }
  if (!ls || !SP || SP.__jh) return;
  var g = SP.getItem, s = SP.setItem, r = SP.removeItem, c = SP.clear;
  function k(key) { key = String(key); return key.indexOf(P) === 0 || key.indexOf('kit:') === 0 ? key : P + key; }
  try {
    if (!g.call(ls, P + '__migrated')) {
      var legacy = ['userSettings', 'careerTasks', 'currentUser', 'companyReviews', 'calendarEvents', 'userProfile', 'profileData', 'notifications', 'users', 'userPreferences', 'darkMode', 'authToken'];
      var pre = ['jobNotes_', 'jobFiles_', 'internshipNotes_', 'internshipFiles_'];
      for (var i = 0; i < ls.length; i++) { var key = ls.key(i); if (key && pre.some(function (p) { return key.indexOf(p) === 0; })) legacy.push(key); }
      legacy.forEach(function (key) { var v = g.call(ls, key); if (v != null && g.call(ls, P + key) == null) s.call(ls, P + key, v); });
      s.call(ls, P + '__migrated', '1');
    }
  } catch (e) {}
  SP.getItem = function (key) { return g.call(this, this === ls ? k(key) : key); };
  SP.setItem = function (key, v) { return s.call(this, this === ls ? k(key) : key, v); };
  SP.removeItem = function (key) { return r.call(this, this === ls ? k(key) : key); };
  SP.clear = function () {
    if (this !== ls) return c.call(this);
    var keys = []; for (var i = 0; i < ls.length; i++) { var key = ls.key(i); if (key && key.indexOf(P) === 0 && key !== P + '__migrated') keys.push(key); }
    keys.forEach(function (key) { r.call(ls, key); });
  };
  SP.__jh = true;
})();
