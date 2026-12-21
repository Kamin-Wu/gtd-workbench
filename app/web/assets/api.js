/* API client for the local FastAPI backend. */
(function () {
  'use strict';

  var token = '';
  try {
    var params = new URLSearchParams(window.location.search);
    token = params.get('token') || sessionStorage.getItem('gtd-token') || '';
    if (token) {
      sessionStorage.setItem('gtd-token', token);
      var clean = window.location.pathname + window.location.hash;
      history.replaceState(null, '', clean);
    }
  } catch (e) { /* ignore */ }

  function headers(extra) {
    var out = Object.assign({ 'Content-Type': 'application/json' }, extra || {});
    if (token) out['X-GTD-Token'] = token;
    return out;
  }

  async function request(path, options) {
    var res = await fetch(path, Object.assign({ headers: headers() }, options || {}));
    if (!res.ok) {
      var detail = '';
      try { detail = (await res.json()).detail; } catch (e) { /* ignore */ }
      throw new Error('HTTP ' + res.status + (detail ? ' · ' + JSON.stringify(detail) : ''));
    }
    return res.json();
  }

  window.GTD_API = {
    getState: function () { return request('/api/state'); },
    saveState: function (state) {
      return request('/api/state', { method: 'PUT', body: JSON.stringify(state) });
    },
    reset: function (mode) {
      return request('/api/reset', { method: 'POST', body: JSON.stringify({ mode: mode || 'empty' }) });
    },
    importState: function (state) {
      return request('/api/import', { method: 'POST', body: JSON.stringify(state) });
    },
    health: function () { return request('/api/health'); },
    getAutostart: function () { return request('/api/autostart'); },
    setAutostart: function (enabled) {
      return request('/api/autostart', { method: 'POST', body: JSON.stringify({ enabled: !!enabled }) });
    },
    exportUrl: '/api/export',
    exportState: async function () {
      var qs = token ? ('?token=' + encodeURIComponent(token)) : '';
      var res = await fetch('/api/export' + qs);
      if (!res.ok) throw new Error('export failed');
      var blob = await res.blob();
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'gtd-backup-' + new Date().toISOString().slice(0, 10) + '.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
    },
    importFile: async function (file) {
      var text = await file.text();
      var data = JSON.parse(text);
      return request('/api/import', { method: 'POST', body: JSON.stringify(data) });
    },
    beacon: function (state) {
      if (!navigator.sendBeacon) return false;
      var qs = token ? ('?token=' + encodeURIComponent(token)) : '';
      return navigator.sendBeacon(
        '/api/state' + qs,
        new Blob([JSON.stringify(state)], { type: 'application/json' })
      );
    }
  };
})();
