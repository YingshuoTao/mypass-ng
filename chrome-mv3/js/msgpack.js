// Minimal MessagePack packer, byte-for-byte compatible with purepack@0.0.16
// (https://github.com/maxtaco/purepack) for the input shapes MyPass uses:
//   [ string, string, string, positive-int, positive-int ]
//
// Reproducing purepack exactly is REQUIRED: the packed bytes feed into
// HMAC-SHA512, so any difference here would change every generated password.
//
// purepack 0.0.16 predates the msgpack str/bin split, so JS strings are
// encoded as the old "raw" type, UTF-8 payload, big-endian length fields.
// Opcode constants below match purepack's lib/const.js.

const FIX_RAW_MIN   = 0xa0; // raw len <= 31  -> 0xa0 | len
const RAW16         = 0xda; // raw len <= 0xffff
const RAW32         = 0xdb; // raw len  > 0xffff
const FIX_ARRAY_MIN = 0x90; // array len <= 15 -> 0x90 | len
const ARRAY16       = 0xdc;
const ARRAY32       = 0xdd;
const UINT8         = 0xcc;
const UINT16        = 0xcd;
const UINT32        = 0xce;

const utf8Encoder = new TextEncoder(); // canonical UTF-8, same bytes purepack emits

class Packer {
  constructor() {
    this._bytes = [];
  }

  u8(b) {
    this._bytes.push(b & 0xff);
  }

  u16(s) {
    // big-endian, matches PpBuffer.push_uint16
    this._bytes.push((s >> 8) & 0xff, s & 0xff);
  }

  u32(w) {
    // big-endian, matches PpBuffer.push_uint32
    this._bytes.push((w >>> 24) & 0xff, (w >>> 16) & 0xff, (w >>> 8) & 0xff, w & 0xff);
  }

  // Length prefix shared by raw and array, mirrors Packer.p_len.
  len(l, fixMin, code16, code32) {
    if (l <= 31) {
      this.u8(l | fixMin);
    } else if (l <= 0xffff) {
      this.u8(code16);
      this.u16(l);
    } else {
      this.u8(code32);
      this.u32(l);
    }
  }

  packString(str) {
    const bytes = utf8Encoder.encode(str);
    this.len(bytes.length, FIX_RAW_MIN, RAW16, RAW32);
    for (const b of bytes) this.u8(b);
  }

  packPositiveInt(i) {
    if (i <= 0x7f) {
      this.u8(i);
    } else if (i <= 0xff) {
      this.u8(UINT8);
      this.u8(i);
    } else if (i <= 0xffff) {
      this.u8(UINT16);
      this.u16(i);
    } else {
      this.u8(UINT32);
      this.u32(i);
    }
  }

  packArray(arr) {
    // array length uses 0x90 fix range (<=15), same p_len helper
    if (arr.length <= 15) {
      this.u8(arr.length | FIX_ARRAY_MIN);
    } else if (arr.length <= 0xffff) {
      this.u8(ARRAY16);
      this.u16(arr.length);
    } else {
      this.u8(ARRAY32);
      this.u32(arr.length);
    }
    for (const el of arr) this.pack(el);
  }

  pack(o) {
    if (typeof o === 'string') {
      this.packString(o);
    } else if (typeof o === 'number') {
      if (!Number.isInteger(o) || o < 0) {
        // MyPass never packs floats or negatives; guard so a regression is loud.
        throw new Error(`msgpack: unsupported number ${o}`);
      }
      this.packPositiveInt(o);
    } else if (Array.isArray(o)) {
      this.packArray(o);
    } else {
      throw new Error(`msgpack: unsupported type ${typeof o}`);
    }
  }
}

// Returns a Uint8Array, matching purepack.pack(obj, 'ui8a').
export function pack(obj) {
  const p = new Packer();
  p.pack(obj);
  return Uint8Array.from(p._bytes);
}
