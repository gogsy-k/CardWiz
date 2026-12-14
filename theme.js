// CardWiz theme: 'system' (default), 'light' or 'dark'.
// Loaded in <head> so the popup paints in the right theme with no flash.
// The choice is kept in localStorage (sync, for first paint) and chrome.storage
// (so the checkout panel on shopping sites follows it too).
(function () {
  var KEY = 'cwTheme';
  var mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  function pref() {
    try { var v = localStorage.getItem(KEY); if (v === 'light' || v === 'dark') return v; } catch (e) {}
    return 'system';
  }
  function resolve(p) { return p === 'system' ? (mq && mq.matches ? 'dark' : 'light') : p; }
  function apply() { document.documentElement.setAttribute('data-theme', resolve(pref())); }
  apply();
  if (mq && mq.addEventListener) mq.addEventListener('change', function () { if (pref() === 'system') apply(); });
  window.CardWizTheme = {
    get: pref,
    set: function (p) {
      try { if (p === 'system') localStorage.removeItem(KEY); else localStorage.setItem(KEY, p); } catch (e) {}
      try { if (typeof chrome !== 'undefined' && chrome.storage) chrome.storage.local.set({ cwTheme: p }); } catch (e) {}
      apply();
    },
  };
})();
