// 檢查四個語系的訊息檔是否一致：同樣的檔案、同樣的 key、同樣的 ICU 變數與標籤。
// 用法：yarn workspace @monmate/web i18n:check
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const LOCALES = ["zh-TW", "en", "ja", "ko"];
const BASE = "zh-TW";
const messagesDir = join(root, "messages");

const nsSource = readFileSync(join(root, "i18n/namespaces.ts"), "utf8");
const registered = [...nsSource.slice(0, nsSource.indexOf("] as const")).matchAll(/"([A-Za-z0-9]+)"/g)].map((m) => m[1]);

const errors = [];
const files = Object.fromEntries(LOCALES.map((l) => [l, readdirSync(join(messagesDir, l)).filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5)).sort()]));
for (const l of LOCALES) {
  for (const ns of files[BASE]) if (!files[l].includes(ns)) errors.push(`${l}: missing ${ns}.json`);
  for (const ns of files[l]) if (!files[BASE].includes(ns)) errors.push(`${l}: extra ${ns}.json`);
}
for (const ns of files[BASE]) if (!registered.includes(ns)) errors.push(`${ns}.json is not registered in i18n/namespaces.ts`);
for (const ns of registered) if (!files[BASE].includes(ns)) errors.push(`namespace ${ns} is registered but has no messages file`);

const tokens = (v) => [...String(v).matchAll(/\{(\w+)(?:,[^}]*)?\}|<\/?(\w+)>/g)].map((m) => m[1] ?? `<${m[2]}>`).sort().join(",");
function walk(a, b, path, l) {
  if (typeof a === "string") {
    if (typeof b !== "string") return errors.push(`${l}:${path} should be a string`);
    if (b.trim() === "") errors.push(`${l}:${path} is empty`);
    if (tokens(a) !== tokens(b)) errors.push(`${l}:${path} placeholders differ (zh: ${tokens(a) || "-"} / ${l}: ${tokens(b) || "-"})`);
  } else if (Array.isArray(a)) {
    if (!Array.isArray(b) || a.length !== b.length) return errors.push(`${l}:${path} array length differs`);
    a.forEach((x, i) => walk(x, b[i], `${path}[${i}]`, l));
  } else if (a && typeof a === "object") {
    if (!b || typeof b !== "object") return errors.push(`${l}:${path} should be an object`);
    for (const k of Object.keys(a)) k in b ? walk(a[k], b[k], `${path}.${k}`, l) : errors.push(`${l}:${path}.${k} missing`);
    for (const k of Object.keys(b)) if (!(k in a)) errors.push(`${l}:${path}.${k} extra`);
  }
}
let keyCount = 0;
for (const ns of files[BASE]) {
  const base = JSON.parse(readFileSync(join(messagesDir, BASE, `${ns}.json`), "utf8"));
  keyCount += JSON.stringify(base).split('":').length - 1;
  for (const l of LOCALES.filter((x) => x !== BASE)) {
    if (!files[l].includes(ns)) continue;
    walk(base, JSON.parse(readFileSync(join(messagesDir, l, `${ns}.json`), "utf8")), ns, l);
  }
}
if (errors.length) {
  console.error(errors.slice(0, 80).join("\n"));
  console.error(`\n${errors.length} problem(s)`);
  process.exit(1);
}
console.log(`messages OK: ${files[BASE].length} namespaces × ${LOCALES.length} locales (~${keyCount} entries)`);
