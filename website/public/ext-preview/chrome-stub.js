// Preview-only stub of the chrome.* APIs so the popup renders in a normal tab.
(function () {
  var store = {
    myCards: [
      { id: 'a1', cardId: 'hdfc-infinia', nickname: 'Infinia', last4: '9012', dueDay: 18, reminderDaysBefore: 3 },
      { id: 'a2', cardId: 'amazon-pay-icici', nickname: 'Amazon Pay', last4: '3003', dueDay: 5, reminderDaysBefore: 3 },
      { id: 'a3', cardId: 'axis-atlas', nickname: 'Atlas', last4: '1234', dueDay: 27, reminderDaysBefore: 3 }
    ],
    cwLang: 'en', lang: 'en', onboardingDone: true, cwOnboarded: true, onbDone: true, cwOnboardedV1: !location.search.includes('tour')
  };
  function pick(keys) {
    var out = {};
    if (keys == null) return Object.assign({}, store);
    (Array.isArray(keys) ? keys : typeof keys === 'string' ? [keys] : Object.keys(keys)).forEach(function (k) {
      if (k in store) out[k] = store[k]; else if (keys && typeof keys === 'object' && !Array.isArray(keys)) out[k] = keys[k];
    });
    return out;
  }
  var local = {
    get: function (k, cb) { var r = pick(k); if (cb) setTimeout(function () { cb(r); }, 0); return Promise.resolve(r); },
    set: function (o, cb) { Object.assign(store, o); if (cb) setTimeout(cb, 0); return Promise.resolve(); },
    remove: function (k, cb) { [].concat(k).forEach(function (x) { delete store[x]; }); if (cb) setTimeout(cb, 0); return Promise.resolve(); }
  };
  window.chrome = {
    storage: { local: local, sync: local, onChanged: { addListener: function () {} } },
    runtime: { id: 'preview', getURL: function (p) { return p; }, sendMessage: function () {}, onMessage: { addListener: function () {} },
      getManifest: function () { return { version: '1.0.1' }; } },
    tabs: { create: function () {}, query: function (q, cb) { cb && cb([]); } },
    alarms: { create: function () {}, clear: function () {} },
    action: { setTitle: function () {} }
  };
})();
