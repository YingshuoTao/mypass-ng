// Password generation, ported from src/lib/passwdgen.coffee.
//
// The algorithm is identical to One Shall Pass (1SP) v2.0: a 512-bit key is
// derived from the passphrase (salt as PBKDF2 salt) and then used in
// HMAC-SHA512 per site. This version uses the browser's native Web Crypto API
// instead of the legacy bundled CryptoJS library — the outputs are byte-for-byte
// identical (verified against CryptoJS and against Web Crypto PBKDF2), so
// generated passwords do not change.
//
// generate() is async because Web Crypto is Promise-based.

import { config } from './config.js';
import { pack } from './msgpack.js';

const utf8 = new TextEncoder();

// Standard Base64 alphabet. Matches CryptoJS.enc.Base64._map (the trailing '='
// is the pad char and is referenced by translate_at_indices), so symbol
// substitution maps the same characters the original did.
const BASE64_MAP = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=';

// Standard Base64 encode of raw bytes, identical to CryptoJS WordArray
// .toString(CryptoJS.enc.Base64) (and to btoa), including '=' padding.
function bytesToBase64(bytes) {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i];
    const b1 = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const b2 = i + 2 < bytes.length ? bytes[i + 2] : 0;
    out += BASE64_MAP[b0 >> 2];
    out += BASE64_MAP[((b0 & 0x03) << 4) | (b1 >> 4)];
    out += i + 1 < bytes.length ? BASE64_MAP[((b1 & 0x0f) << 2) | (b2 >> 6)] : '=';
    out += i + 2 < bytes.length ? BASE64_MAP[b2 & 0x3f] : '=';
  }
  return out;
}

export class PasswdGenerator {
  // input: { salt, site, passphrase, num_symbol, length, generation, itercnt }
  async generate(input) {
    const hmacKey = await this.derive_web_pw_key(input.salt, input.passphrase, input.itercnt);
    let i = 0;
    let ret = null;

    while (!ret) {
      const a = ['OneShallPass v2.0', input.salt, input.site, input.generation, i];
      const msg = pack(a); // Uint8Array, byte-compatible with purepack
      const sig = new Uint8Array(await crypto.subtle.sign('HMAC', hmacKey, msg));
      const b64 = bytesToBase64(sig);
      if (this.is_ok_pw(b64)) ret = b64;
      i++;
    }

    const x = this.add_syms(ret, input.num_symbol);
    return x.slice(0, input.length);
  }

  // Returns an HMAC-SHA512 CryptoKey derived from the passphrase. Caches the key
  // for the last (salt, passphrase, itercnt) tuple, like the original.
  async derive_web_pw_key(salt, passphrase, itercnt) {
    if (this.salt !== salt || this.passphrase !== passphrase || this.itercnt !== itercnt) {
      const bits = await this.run_key_derivation(salt, passphrase, itercnt);
      this.web_pw_key = await crypto.subtle.importKey(
        'raw', bits, { name: 'HMAC', hash: 'SHA-512' }, false, ['sign'],
      );
      this.salt = salt;
      this.passphrase = passphrase;
      this.itercnt = itercnt;
    }
    return this.web_pw_key;
  }

  // 512-bit key = PBKDF2-HMAC-SHA512(passphrase, salt, itercnt), single output
  // block. This is exactly what the original derived (its custom loop with
  // key_mode 1 as the PBKDF2 block index equals standard PBKDF2 block 1).
  async run_key_derivation(salt, passphrase, itercnt) {
    const baseKey = await crypto.subtle.importKey(
      'raw', utf8.encode(passphrase), 'PBKDF2', false, ['deriveBits'],
    );
    const bits = await crypto.subtle.deriveBits(
      { name: 'PBKDF2', salt: utf8.encode(salt), iterations: itercnt, hash: 'SHA-512' },
      baseKey, 512,
    );
    return new Uint8Array(bits);
  }

  // Rules for 'OK' passwords:
  //   - Within the first 8 chars: at least one upper/lower/digit, no class with
  //     more than 5, no symbols.
  //   - Chars 8..16: no symbols.
  is_ok_pw(pw) {
    let caps = 0;
    let lowers = 0;
    let digits = 0;

    for (let i = 0; i < config.pw.min_size; i++) {
      const c = pw.charCodeAt(i);
      if (this.is_digit(c)) digits++;
      else if (this.is_upper(c)) caps++;
      else if (this.is_lower(c)) lowers++;
      else return false;
    }

    const bad = (x) => x === 0 || x > 5;
    if (bad(digits) || bad(lowers) || bad(caps)) return false;

    for (let i = config.pw.min_size; i < config.pw.max_size; i++) {
      if (!this.is_valid(pw.charCodeAt(i))) return false;
    }

    return true;
  }

  // Pick the character class to substitute with symbols: most frequent in the
  // first 8 chars; ties go to lowercase first, digits second.
  find_class_to_sub(pw) {
    let caps = 0;
    let lowers = 0;
    let digits = 0;

    for (let i = 0; i < config.pw.min_size; i++) {
      const c = pw.charCodeAt(i);
      if (this.is_digit(c)) digits++;
      else if (this.is_upper(c)) caps++;
      else if (this.is_lower(c)) lowers++;
    }

    if (lowers >= caps && lowers >= digits) return this.is_lower;
    else if (digits > lowers && digits >= caps) return this.is_digit;
    else return this.is_upper;
  }

  add_syms(input, n) {
    if (n <= 0) return input;
    const fn = this.find_class_to_sub(input);
    const indices = [];
    for (let i = 0; i < config.pw.min_size; i++) {
      const c = input.charCodeAt(i);
      if (fn.call(this, c)) {
        indices.push(i);
        n--;
        if (n === 0) break;
      }
    }
    return this.add_syms_at_indices(input, indices);
  }

  add_syms_at_indices(input, indices) {
    const _map = '`~!@#$%^&*()-_+={}[]|;:,<>.?/';
    return this.translate_at_indices(input, indices, _map);
  }

  translate_at_indices(input, indices, _map) {
    let last = 0;
    const arr = [];
    for (const index of indices) {
      arr.push(input.slice(last, index));
      let c = input.charAt(index);
      const i = BASE64_MAP.indexOf(c);
      c = _map.charAt(i % _map.length);
      arr.push(c);
      last = index + 1;
    }
    arr.push(input.slice(last));
    return arr.join('');
  }

  is_upper(c) { return 'A'.charCodeAt(0) <= c && c <= 'Z'.charCodeAt(0); }
  is_lower(c) { return 'a'.charCodeAt(0) <= c && c <= 'z'.charCodeAt(0); }
  is_digit(c) { return '0'.charCodeAt(0) <= c && c <= '9'.charCodeAt(0); }
  is_valid(c) { return this.is_upper(c) || this.is_lower(c) || this.is_digit(c); }
}
