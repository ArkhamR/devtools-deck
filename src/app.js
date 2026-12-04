import {
  contrastRatio,
  diffJson,
  inspectJwt,
  parseHexColor,
  parseTimestamp,
  rgbToHsl,
  runRegexLab,
  shaDigestHex,
  sortJsonKeys,
} from "./tools.js";

/* --- Navigation --- */
const navButtons = Array.from(document.querySelectorAll(".nav-btn"));
const panels = {
  json: document.getElementById("tool-json"),
  regex: document.getElementById("tool-regex"),
  jwt: document.getElementById("tool-jwt"),
  crypto: document.getElementById("tool-crypto"),
  color: document.getElementById("tool-color"),
};

navButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const key = btn.dataset.tool;
    navButtons.forEach((b) => {
      const active = b === btn;
      b.classList.toggle("active", active);
      b.setAttribute("aria-selected", String(active));
    });
    Object.entries(panels).forEach(([id, el]) => {
      el.hidden = id !== key;
    });
  });
});

/* --- 1. JSON Format & Diff --- */
const jsonLeft = document.getElementById("json-left");
const jsonRight = document.getElementById("json-right");
const jsonOutput = document.getElementById("json-output");

function transformLeftJson(fn) {
  try {
    const parsed = JSON.parse(jsonLeft.value);
    const result = fn(parsed);
    jsonLeft.value = result;
    jsonOutput.textContent = "Valid JSON formatted.";
  } catch (err) {
    jsonOutput.textContent = `JSON error: ${err.message}`;
  }
}

document.getElementById("json-pretty").addEventListener("click", () =>
  transformLeftJson((obj) => JSON.stringify(obj, null, 2))
);
document.getElementById("json-min").addEventListener("click", () =>
  transformLeftJson((obj) => JSON.stringify(obj))
);
document.getElementById("json-sort").addEventListener("click", () =>
  transformLeftJson((obj) => JSON.stringify(sortJsonKeys(obj), null, 2))
);

document.getElementById("json-diff-btn").addEventListener("click", () => {
  try {
    const a = JSON.parse(jsonLeft.value);
    const b = JSON.parse(jsonRight.value);
    const diffs = diffJson(a, b);
    if (diffs.length === 0) {
      jsonOutput.textContent = "No differences — both JSON structures are equal.";
      return;
    }
    jsonOutput.textContent = diffs
      .map((d) => {
        if (d.type === "added") return `+ ${d.path}: ${JSON.stringify(d.after)}`;
        if (d.type === "removed") return `- ${d.path}: ${JSON.stringify(d.before)}`;
        return `~ ${d.path}: ${JSON.stringify(d.before)} -> ${JSON.stringify(d.after)}`;
      })
      .join("\n");
  } catch (err) {
    jsonOutput.textContent = `Diff error: ${err.message}`;
  }
});

document.getElementById("json-sample").addEventListener("click", () => {
  jsonLeft.value = JSON.stringify({ project: "filemorph", version: 1, offline: true, formats: ["png", "jpg"] }, null, 2);
  jsonRight.value = JSON.stringify({ project: "filemorph", version: 2, offline: true, formats: ["png", "webp", "ico"] }, null, 2);
  document.getElementById("json-diff-btn").click();
});

/* --- 2. Regex Lab --- */
const regexPattern = document.getElementById("regex-pattern");
const regexFlags = document.getElementById("regex-flags");
const regexText = document.getElementById("regex-text");
const regexCount = document.getElementById("regex-count");
const regexPreview = document.getElementById("regex-preview");
const regexGroups = document.getElementById("regex-groups");

function escHtml(s) {
  return String(s).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

function updateRegex() {
  const text = regexText.value;
  const { matches, error } = runRegexLab(regexPattern.value, regexFlags.value, text);
  if (error) {
    regexCount.textContent = "syntax error";
    regexPreview.textContent = error;
    regexGroups.textContent = "";
    return;
  }
  regexCount.textContent = `${matches.length} match(es)`;
  if (!matches.length) {
    regexPreview.textContent = text;
    regexGroups.textContent = "No matches.";
    return;
  }

  let html = "";
  let cursor = 0;
  for (const m of matches) {
    html += escHtml(text.slice(cursor, m.index));
    html += `<mark>${escHtml(m.match)}</mark>`;
    cursor = m.index + m.match.length;
  }
  html += escHtml(text.slice(cursor));
  regexPreview.innerHTML = html;

  regexGroups.textContent = matches
    .map((m, i) => `#${i + 1} @${m.index}: ${JSON.stringify(m.match)}${m.groups.length ? ` | groups: ${JSON.stringify(m.groups)}` : ""}`)
    .join("\n");
}

[regexPattern, regexFlags, regexText].forEach((el) => el.addEventListener("input", updateRegex));
document.getElementById("regex-sample").addEventListener("click", () => {
  regexPattern.value = "([a-z0-9._-]+)@([a-z.-]+\\.[a-z]{2,})";
  regexFlags.value = "gi";
  regexText.value = "Reach out to ran@arkhamr.dev or ops@local.tools for feedback.";
  updateRegex();
});

/* --- 3. JWT Inspector --- */
const jwtInput = document.getElementById("jwt-input");
const jwtStatus = document.getElementById("jwt-status");
const jwtHeader = document.getElementById("jwt-header");
const jwtPayload = document.getElementById("jwt-payload");

function updateJwt() {
  const raw = jwtInput.value.trim();
  if (!raw) {
    jwtStatus.textContent = "";
    jwtStatus.classList.remove("error");
    jwtHeader.textContent = "{}";
    jwtPayload.textContent = "{}";
    return;
  }
  try {
    const info = inspectJwt(raw);
    jwtHeader.textContent = JSON.stringify(info.header, null, 2);
    jwtPayload.textContent = JSON.stringify(info.payload, null, 2);
    const expState = info.expired === null ? "No exp claim" : info.expired ? `Expired (${info.expiresAt})` : `Valid until ${info.expiresAt}`;
    jwtStatus.textContent = `Algorithm: ${info.header.alg || "unknown"} · ${expState}`;
    jwtStatus.classList.remove("error");
  } catch (err) {
    jwtStatus.textContent = err.message;
    jwtStatus.classList.add("error");
  }
}

jwtInput.addEventListener("input", updateJwt);
document.getElementById("jwt-sample").addEventListener("click", () => {
  jwtInput.value =
    "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9." +
    "eyJzdWIiOiJhcmtoYW1yIiwicm9sZSI6ImJ1aWxkZXIiLCJpYXQiOjE3OTYzNjgwMDAsImV4cCI6MTg5NjM2ODAwMH0." +
    "demo_signature_not_verified_offline";
  updateJwt();
});

/* --- 4. WebCrypto Hash & UUID --- */
const hashInput = document.getElementById("hash-input");
const hash256 = document.getElementById("hash-256");
const hash384 = document.getElementById("hash-384");
const hash512 = document.getElementById("hash-512");
const uuidList = document.getElementById("uuid-list");

async function updateHashes(data) {
  const [h256, h384, h512] = await Promise.all([
    shaDigestHex(data, "SHA-256"),
    shaDigestHex(data, "SHA-384"),
    shaDigestHex(data, "SHA-512"),
  ]);
  hash256.textContent = h256;
  hash384.textContent = h384;
  hash512.textContent = h512;
}

hashInput.addEventListener("input", () => updateHashes(hashInput.value));
document.getElementById("hash-file").addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  const bytes = new Uint8Array(await file.arrayBuffer());
  hashInput.value = `[Binary file hashed: ${file.name} (${bytes.length} bytes)]`;
  await updateHashes(bytes);
  e.target.value = "";
});

function generateUuids() {
  uuidList.textContent = Array.from({ length: 5 }, () => crypto.randomUUID()).join("\n");
}
document.getElementById("uuid-gen").addEventListener("click", generateUuids);
generateUuids();

/* --- 5. Color Contrast & Timestamp --- */
const colorFg = document.getElementById("color-fg");
const colorBg = document.getElementById("color-bg");
const contrastSwatch = document.getElementById("contrast-swatch");
const contrastMeta = document.getElementById("contrast-meta");
const colorValues = document.getElementById("color-values");

function updateColors() {
  try {
    const fg = parseHexColor(colorFg.value);
    const bg = parseHexColor(colorBg.value);
    const res = contrastRatio(fg.hex, bg.hex);
    const fgHsl = rgbToHsl(fg.r, fg.g, fg.b);
    const bgHsl = rgbToHsl(bg.r, bg.g, bg.b);

    contrastSwatch.style.color = fg.hex;
    contrastSwatch.style.background = bg.hex;
    const grade = res.aaaNormal ? "AAA Pass" : res.aaNormal ? "AA Pass" : res.aaLarge ? "AA Large Only" : "Fail";
    contrastMeta.textContent = `Ratio: ${res.ratio}:1 · ${grade}`;
    colorValues.textContent =
      `FG  ${fg.hex}  rgb(${fg.r}, ${fg.g}, ${fg.b})  hsl(${fgHsl.h}, ${fgHsl.s}%, ${fgHsl.l}%)\n` +
      `BG  ${bg.hex}  rgb(${bg.r}, ${bg.g}, ${bg.b})  hsl(${bgHsl.h}, ${bgHsl.s}%, ${bgHsl.l}%)`;
  } catch (err) {
    colorValues.textContent = err.message;
  }
}

[colorFg, colorBg].forEach((el) => el.addEventListener("input", updateColors));
updateColors();

const tsInput = document.getElementById("ts-input");
const tsOutput = document.getElementById("ts-output");

function updateTimestamp() {
  try {
    const t = parseTimestamp(tsInput.value);
    tsOutput.textContent = `Seconds:      ${t.seconds}\nMilliseconds: ${t.milliseconds}\nISO 8601:     ${t.iso}\nUTC:          ${t.utc}`;
  } catch (err) {
    tsOutput.textContent = err.message;
  }
}

tsInput.addEventListener("input", updateTimestamp);
document.getElementById("ts-now").addEventListener("click", () => {
  tsInput.value = String(Math.floor(Date.now() / 1000));
  updateTimestamp();
});
document.getElementById("ts-now").click();
