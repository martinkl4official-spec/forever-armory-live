// Probe Blizzard Forever static item payload (preview_item) for target-item comparison. Secrets never printed.
import { readFileSync, writeFileSync } from "node:fs";

const env = Object.fromEntries(
  readFileSync(".env", "utf8")
    .split(/\r?\n/)
    .filter((l) => l.includes("=") && !l.trim().startsWith("#"))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, "")];
    }),
);
const tok = await fetch("https://oauth.battle.net/token", {
  method: "POST",
  headers: {
    Authorization: `Basic ${Buffer.from(`${env.BLIZZARD_CLIENT_ID}:${env.BLIZZARD_CLIENT_SECRET}`).toString("base64")}`,
    "Content-Type": "application/x-www-form-urlencoded",
  },
  body: "grant_type=client_credentials",
}).then((r) => r.json());
const auth = { headers: { Authorization: `Bearer ${tok.access_token}` } };
const eq = await fetch(
  "https://eu.api.blizzard.com/profile/wow/character/haal-jotunhain/equipment?namespace=profile-forever-eu&locale=en_GB",
  auth,
).then((r) => r.json());
const first = eq.equipped_items?.find((i) => i.slot.type === "CHEST") ?? eq.equipped_items?.[0];
console.log("equipped", first?.slot?.type, first?.item?.id, first?.name);
const id = Number(process.argv[2] ?? first.item.id);
const res = await fetch(
  `https://eu.api.blizzard.com/data/wow/item/${id}?namespace=static-forever-eu&locale=en_GB`,
  auth,
);
const text = await res.text();
console.log("static item", id, "status", res.status, "bytes", text.length);
writeFileSync(`research/intelligence-v4/poc/13-static-item-${id}.json`, text);
if (res.ok) {
  const j = JSON.parse(text);
  console.log("keys", Object.keys(j));
  console.log("preview keys", Object.keys(j.preview_item ?? {}));
  console.log(
    "stats",
    (j.preview_item?.stats ?? []).map((s) => `${s.type?.type}=${s.value} "${s.display?.display_string}"`),
  );
  console.log("inv", j.inventory_type?.type, "quality", j.quality?.type, "level", j.level, "req", j.required_level);
}
