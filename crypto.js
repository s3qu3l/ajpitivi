/*
 * ajpitiivi – szyfrowanie panelu (WebCrypto). Format zgodny z aplikacją (RemoteCrypto.kt):
 *  - plik urządzenia: AES-256-GCM, klucz = PBKDF2-SHA256(kod parowania, "ajpitiivi:" + MAC, 100 000)
 *  - indeks panelu:   AES-256-GCM, klucz = PBKDF2-SHA256(hasło panelu, losowa sól, 310 000)
 */
const AJ = (() => {
  const enc = new TextEncoder(), dec = new TextDecoder();
  const DEVICE_ITER = 100000, INDEX_ITER = 310000;
  const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

  const b64 = (buf) => { let s = ''; const b = new Uint8Array(buf); for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]); return btoa(s); };
  const unb64 = (s) => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const hex = (buf) => Array.from(new Uint8Array(buf)).map(x => x.toString(16).padStart(2, '0')).join('');
  const sha256 = async (s) => crypto.subtle.digest('SHA-256', enc.encode(s));

  function normalizeMac(m) {
    const h = String(m || '').replace(/[^0-9a-f]/gi, '').toUpperCase();
    return h.length === 12 ? h.match(/../g).join(':') : null;
  }
  function normalizeCode(c) {
    const s = String(c || '').toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
    return s.length === 12 && [...s].every(ch => ALPHABET.includes(ch)) ? s : null;
  }
  async function deviceFileId(mac) { return hex(await sha256('ajpitiivi-id:' + mac.toUpperCase())).slice(0, 24); }

  async function pbkdf2(password, saltBytes, iterations) {
    const base = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: saltBytes, iterations },
      base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  async function seal(key, obj) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(obj)));
    return { iv: b64(iv), ct: b64(ct) };
  }
  async function open(key, iv, ct) {
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(iv) }, key, unb64(ct));
    return JSON.parse(dec.decode(pt));
  }

  /** Klucz urządzenia (PBKDF2 jest wolne – liczymy raz na urządzenie). */
  const keyCache = new Map();
  function deviceKey(mac, code) {
    const k = mac.toUpperCase() + '|' + normalizeCode(code);
    if (!keyCache.has(k)) keyCache.set(k, pbkdf2(normalizeCode(code), enc.encode('ajpitiivi:' + mac.toUpperCase()), DEVICE_ITER));
    return keyCache.get(k);
  }

  /** Zaszyfrowany plik urządzenia: { rev, label, account } */
  async function sealDevice(mac, code, payload) {
    return { v: 1, ...(await seal(await deviceKey(mac, code), payload)) };
  }
  async function openDevice(mac, code, file) {
    return open(await deviceKey(mac, code), file.iv, file.ct);
  }

  /** Kanał ntfy.sh, na który urządzenie zgłasza, co ogląda (nazwa nie zdradza MAC; treść zaszyfrowana). */
  async function liveTopic(mac, code) {
    return 'aj' + hex(await sha256('ajpitiivi-live:' + mac.toUpperCase() + ':' + normalizeCode(code))).slice(0, 30);
  }
  async function openStatus(mac, code, message) {
    const f = JSON.parse(message);
    return open(await deviceKey(mac, code), f.iv, f.ct);
  }
  async function sealStatus(mac, code, status) {
    return JSON.stringify({ v: 1, ...(await seal(await deviceKey(mac, code), status)) });
  }

  /** Indeks panelu (token GitHuba + lista urządzeń), zaszyfrowany hasłem panelu. */
  async function sealIndex(password, data) {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const key = await pbkdf2(password, salt, INDEX_ITER);
    return { v: 1, salt: b64(salt), iter: INDEX_ITER, ...(await seal(key, data)) };
  }
  async function openIndex(password, file) {
    const key = await pbkdf2(password, unb64(file.salt), file.iter || INDEX_ITER);
    return open(key, file.iv, file.ct);
  }

  return { normalizeMac, normalizeCode, deviceFileId, sealDevice, openDevice, sealIndex, openIndex, liveTopic, openStatus, sealStatus, b64, unb64 };
})();
if (typeof module !== 'undefined') module.exports = AJ;
