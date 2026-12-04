# DevTools Deck

<p>
  <img src="https://img.shields.io/badge/OFFLINE_READY-0D1117?style=for-the-badge" alt="Offline Ready" />
  <img src="https://img.shields.io/badge/ZERO_DEPENDENCIES-11161D?style=for-the-badge" alt="Zero Dependencies" />
  <img src="https://img.shields.io/badge/LICENSE-MIT-161B22?style=for-the-badge" alt="MIT License" />
</p>

An offline, dark monochrome developer utility deck running purely in the browser — built so you never have to paste tokens, payloads, or files into random third-party websites.

## Included Tools

1. **JSON Formatter & Structural Diff** — Format, minify, recursively sort keys, and compare two JSON documents path-by-path (`+`, `-`, `~`).
2. **Regex Live Lab** — Test patterns and flags with live highlighted matches and indexed capture group output.
3. **JWT Inspector** — Decode JWT headers, payloads, and `iat` / `exp` expiration status strictly client-side.
4. **WebCrypto Hash & UUID v4** — Compute `SHA-256`, `SHA-384`, and `SHA-512` hashes for text or local binary files, plus batch cryptographic UUID generation.
5. **WCAG Color Contrast & Unix Timestamp** — Convert `HEX / RGB / HSL`, check AA/AAA accessibility ratios, and translate Unix timestamps (`sec`/`ms`) to ISO-8601 / UTC.

## Run Locally

```bash
npx serve .
# or
python -m http.server 8080
```

## Run Tests

```bash
npm test
```

## License

MIT &copy; [ArkhamR](https://github.com/ArkhamR)
