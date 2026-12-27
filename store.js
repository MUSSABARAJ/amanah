/* التخزين على الجهاز، والتشفير بكلمة سر (اختياري). لا يُرسل شيء إلى أي مكان. */
const Vault = (() => {
  const KEY = 'amanah.v1', B = u => btoa(Array.from(new Uint8Array(u), c => String.fromCharCode(c)).join('')), U = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  let key = null, salt = null, queue = Promise.resolve();
  const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };

  async function derive(pw, s) {
    const raw = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: s, iterations: 600000 }, raw, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  async function seal(text, k, s) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, new TextEncoder().encode(text));
    let bin = ''; const u = new Uint8Array(data); for (let i = 0; i < u.length; i += 8192) bin += String.fromCharCode(...u.subarray(i, i + 8192));
    return JSON.stringify({ app: 'amanah', enc: 1, salt: B(s), iv: B(iv), data: btoa(bin) });
  }
  const open = async (box, k) => JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: U(box.iv) }, k, U(box.data))));

  return {
    KEY, canLock: !!globalThis.crypto?.subtle,
    get locked() { return !!key; },
    // null: nothing stored. {enc:1}: needs unlock(). Otherwise the ledger.
    // {bad:1}: something is stored but it can't be read, so it must not be overwritten.
    read() { const t = get(KEY); if (!t) return null; try { return JSON.parse(t) || { bad: 1 }; } catch (e) { return { bad: 1 }; } },
    raw: () => get(KEY) || '',
    async unlock(pw) { const box = this.read(), s = U(box.salt), k = await derive(pw, s), x = await open(box, k); key = k; salt = s; return x; },
    // Saves run one after another, so an older state never lands on top of a newer one.
    save(state) {
      const text = JSON.stringify(state);
      return queue = queue.catch(() => {}).then(async () => localStorage.setItem(KEY, key ? await seal(text, key, salt) : text));
    },
    async setPassword(pw) { if (!pw) { key = salt = null; return; } const s = crypto.getRandomValues(new Uint8Array(16)); key = await derive(pw, s); salt = s; },
    wipe() { key = salt = null; try { localStorage.removeItem(KEY); } catch (e) {} },
    async pack(state, pw) { const text = JSON.stringify(state); if (!pw) return text; const s = crypto.getRandomValues(new Uint8Array(16)); return seal(text, await derive(pw, s), s); },
    async unpack(text, pw) { const x = JSON.parse(text); return x?.enc ? open(x, await derive(pw, U(x.salt))) : x; }
  };
})();

// Hosted site: a normal download. Inside Claude: through its own save window.
async function saveFile(name, data, type) {
  const blob = data instanceof Blob ? data : new Blob([data], { type });
  if (window.claude?.use) {
    const d = await window.claude.use('downloads'); if (!d) return false;
    try { await d.save({ filename: name, data: blob }); return true; } catch (e) { if (e?.code === 'declined') return null; return false; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000); return true;
}
