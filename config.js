const R5API = 'https://script.google.com/macros/s/AKfycbwbhkEcpxdimyLSAg6ZYU2Ewpk-FoxvQa9ZxknBx75nrXii7ZYvPvvmpwqHZL4HDxwwhQ/exec';
window.google = { script: { run: (function mk(ok, bad) { return new Proxy({}, { get: (_, k) => k === 'withSuccessHandler' ? (f) => mk(f, bad) : k === 'withFailureHandler' ? (f) => mk(ok, f) : (...args) => {
  fetch(R5API, { method: 'POST', credentials: 'omit', redirect: 'follow', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ fn: k, args }) }).then(r => r.json()).then(r => r.ok ? ok && ok(r.v) : bad && bad(new Error(r.e)), () => bad && bad(new Error('NetworkError')));
} }); })() } };
