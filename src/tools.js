/**
 * Pure developer utility functions (JSON diff/format, Regex matching,
 * JWT decoding, Color conversion + WCAG contrast, Unix timestamps, Hashing).
 * Runs identically in browser and Node.js.
 */

export function sortJsonKeys(value) {
  if (Array.isArray(value)) return value.map(sortJsonKeys);
  if (value && typeof value === "object") {
    return Object.keys(value)
      .sort()
      .reduce((acc, key) => {
        acc[key] = sortJsonKeys(value[key]);
        return acc;
      }, {});
  }
  return value;
}

export function diffJson(left, right, path = "$") {
  const changes = [];
  if (Object.is(left, right)) return changes;

  const leftIsObj = left !== null && typeof left === "object";
  const rightIsObj = right !== null && typeof right === "object";

  if (!leftIsObj || !rightIsObj || Array.isArray(left) !== Array.isArray(right)) {
    changes.push({ type: "changed", path, before: left, after: right });
    return changes;
  }

  if (Array.isArray(left)) {
    const maxLen = Math.max(left.length, right.length);
    for (let i = 0; i < maxLen; i++) {
      const nextPath = `${path}[${i}]`;
      if (i >= left.length) changes.push({ type: "added", path: nextPath, after: right[i] });
      else if (i >= right.length) changes.push({ type: "removed", path: nextPath, before: left[i] });
      else changes.push(...diffJson(left[i], right[i], nextPath));
    }
    return changes;
  }

  const keys = new Set([...Object.keys(left), ...Object.keys(right)]);
  for (const key of Array.from(keys).sort()) {
    const nextPath = `${path}.${key}`;
    if (!(key in left)) changes.push({ type: "added", path: nextPath, after: right[key] });
    else if (!(key in right)) changes.push({ type: "removed", path: nextPath, before: left[key] });
    else changes.push(...diffJson(left[key], right[key], nextPath));
  }
  return changes;
}

export function runRegexLab(pattern, flags, text) {
  if (!pattern) return { matches: [], error: null };
  const cleanFlags = Array.from(new Set(String(flags || "").replace(/[^gimsuy]/g, ""))).join("");
  let regex;
  try {
    regex = new RegExp(pattern, cleanFlags);
  } catch (err) {
    return { matches: [], error: err.message };
  }

  const matches = [];
  if (cleanFlags.includes("g")) {
    let m;
    let guard = 0;
    while ((m = regex.exec(text)) !== null && guard < 2000) {
      guard++;
      matches.push({
        match: m[0],
        index: m.index,
        groups: m.slice(1),
      });
      if (m[0] === "") regex.lastIndex++;
    }
  } else {
    const m = regex.exec(text);
    if (m) {
      matches.push({ match: m[0], index: m.index, groups: m.slice(1) });
    }
  }
  return { matches, error: null };
}

export function decodeBase64Url(input) {
  let b64 = String(input ?? "").trim().replace(/-/g, "+").replace(/_/g, "/");
  while (b64.length % 4 !== 0) b64 += "=";
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

export function inspectJwt(token) {
  const parts = String(token ?? "").trim().split(".");
  if (parts.length !== 3) {
    throw new Error("JWT must contain exactly 3 dot-separated segments (header.payload.signature).");
  }
  const header = JSON.parse(decodeBase64Url(parts[0]));
  const payload = JSON.parse(decodeBase64Url(parts[1]));
  const nowSec = Math.floor(Date.now() / 1000);
  const expired = typeof payload.exp === "number" ? payload.exp < nowSec : null;
  return {
    header,
    payload,
    signature: parts[2],
    expired,
    issuedAt: typeof payload.iat === "number" ? new Date(payload.iat * 1000).toISOString() : null,
    expiresAt: typeof payload.exp === "number" ? new Date(payload.exp * 1000).toISOString() : null,
  };
}

export function parseHexColor(hex) {
  const clean = String(hex ?? "").trim().replace(/^#/, "");
  const normalized = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(normalized)) {
    throw new Error(`Invalid HEX color: ${hex}`);
  }
  const r = parseInt(normalized.slice(0, 2), 16);
  const g = parseInt(normalized.slice(2, 4), 16);
  const b = parseInt(normalized.slice(4, 6), 16);
  return { hex: `#${normalized.toUpperCase()}`, r, g, b };
}

export function rgbToHsl(r, g, b) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      default:
        h = (rn - gn) / d + 4;
        break;
    }
    h /= 6;
  }

  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

function relativeLuminance(r, g, b) {
  const toLin = (c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
}

export function contrastRatio(hexA, hexB) {
  const a = parseHexColor(hexA);
  const b = parseHexColor(hexB);
  const l1 = relativeLuminance(a.r, a.g, a.b);
  const l2 = relativeLuminance(b.r, b.g, b.b);
  const bright = Math.max(l1, l2);
  const dark = Math.min(l1, l2);
  const ratio = (bright + 0.05) / (dark + 0.05);
  return {
    ratio: Number(ratio.toFixed(2)),
    aaNormal: ratio >= 4.5,
    aaLarge: ratio >= 3.0,
    aaaNormal: ratio >= 7.0,
  };
}

export function parseTimestamp(raw) {
  const trimmed = String(raw ?? "").trim();
  if (!trimmed) throw new Error("Enter a Unix timestamp or ISO date.");
  let date;
  if (/^-?\d+$/.test(trimmed)) {
    const num = Number(trimmed);
    const ms = Math.abs(num) < 1e12 ? num * 1000 : num;
    date = new Date(ms);
  } else {
    date = new Date(trimmed);
  }
  if (Number.isNaN(date.getTime())) {
    throw new Error("Invalid timestamp or date string.");
  }
  return {
    seconds: Math.floor(date.getTime() / 1000),
    milliseconds: date.getTime(),
    iso: date.toISOString(),
    utc: date.toUTCString(),
  };
}

export async function shaDigestHex(input, algorithm = "SHA-256") {
  const bytes = input instanceof Uint8Array ? input : new TextEncoder().encode(String(input ?? ""));
  const buf = await crypto.subtle.digest(algorithm, bytes);
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}
