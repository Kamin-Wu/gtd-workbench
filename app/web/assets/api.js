/* API client for the local FastAPI backend / self-hosted web mode. */
(function () {
  'use strict';

  var token = '';

  function storeSession(value) {
    token = value || '';
    try {
      if (token) sessionStorage.setItem('gtd-token', token);
      else sessionStorage.removeItem('gtd-token');
    } catch (e) { /* ignore */ }
  }

  function storePersistent(value) {
    token = value || '';
    try {
      if (token) {
        localStorage.setItem('gtd-token', token);
        sessionStorage.setItem('gtd-token', token);
      } else {
        localStorage.removeItem('gtd-token');
        sessionStorage.removeItem('gtd-token');
      }
    } catch (e) { /* ignore */ }
  }

  function readStoredToken() {
    try {
      return sessionStorage.getItem('gtd-token') || localStorage.getItem('gtd-token') || '';
    } catch (e) {
      return '';
    }
  }

  try {
    var params = new URLSearchParams(window.location.search);
    var urlToken = params.get('token');
    if (urlToken) {
      storeSession(urlToken);
      var clean = window.location.pathname + window.location.hash;
      history.replaceState(null, '', clean);
    } else {
      token = readStoredToken();
    }
  } catch (e) { /* ignore */ }

  function headers(extra) {
    var out = Object.assign({ 'Content-Type': 'application/json' }, extra || {});
    if (token) out['X-GTD-Token'] = token;
    return out;
  }

  async function errorFromResponse(res) {
    var detail = '';
    try { detail = (await res.json()).detail; } catch (e) { /* ignore */ }
    var err = new Error('HTTP ' + res.status + (detail ? ' · ' + JSON.stringify(detail) : ''));
    err.status = res.status;
    return err;
  }

  async function request(path, options) {
    var res = await fetch(path, Object.assign({ headers: headers(), cache: 'no-store' }, options || {}));
    if (!res.ok) throw await errorFromResponse(res);
    return res.json();
  }

  async function requestWithMeta(path, options) {
    var res = await fetch(path, Object.assign({ headers: headers(), cache: 'no-store' }, options || {}));
    if (!res.ok) throw await errorFromResponse(res);
    return {
      data: await res.json(),
      revision: res.headers.get('X-GTD-Revision') || ''
    };
  }

  window.GTD_API = {
    getState: function () { return request('/api/state'); },
    getStateSnapshot: function () {
      return requestWithMeta('/api/state').then(function (res) {
        return { state: res.data, revision: res.revision };
      });
    },
    getRevision: function () { return request('/api/revision'); },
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
    setToken: function (value) { storePersistent(value); },
    hasToken: function () { return !!token; },
    hasPersistentToken: function () {
      try { return !!localStorage.getItem('gtd-token'); } catch (e) { return false; }
    },
    exportUrl: '/api/export',
    exportState: async function () {
      var res = await fetch('/api/export', { headers: headers(), cache: 'no-store' });
      if (!res.ok) throw await errorFromResponse(res);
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
      var body = JSON.stringify(state);
      if (typeof fetch === 'function') {
        try {
          fetch('/api/state', {
            method: 'POST',
            headers: headers(),
            body: body,
            keepalive: true,
            cache: 'no-store'
          });
          return true;
        } catch (e) { /* fall through to sendBeacon */ }
      }
      if (!navigator.sendBeacon) return false;
      var qs = token ? ('?token=' + encodeURIComponent(token)) : '';
      return navigator.sendBeacon(
        '/api/state' + qs,
        new Blob([body], { type: 'application/json' })
      );
    }
  };
})();
