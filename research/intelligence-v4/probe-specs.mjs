// Probe Blizzard Forever specializations shape for one character. Secrets read from .env, never printed.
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
const slug = process.argv[2] ?? "haal-jotunhain";
const id = env.BLIZZARD_CLIENT_ID;
const secret = env.BLIZZARD_CLIENT_SECRET;
if (!id || !secret) throw new Error("missing blizzard env");
const tok = await fetch("https://oauth.battle.net/token", {
  method: "POST",
  headers: {
    Authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString("base64")}`,
    "Content-Type": "application/x-www-form-urlencoded",
  },
  body: "grant_type=client_credentials",
}).then((r) => r.json());
const res = await fetch(
  `https://eu.api.blizzard.com/profile/wow/character/${slug}/specializations?namespace=profile-forever-eu&locale=en_GB`,
  { headers: { Authorization: `Bearer ${tok.access_token}` } },
);
const text = await res.text();
console.log("status", res.status, "bytes", text.length);
writeFileSync(`research/intelligence-v4/poc/12-specializations-${slug}.json`, text);
try {
  const j = JSON.parse(text);
  console.log("top keys", Object.keys(j));
  const groups = j.specialization_groups ?? j.specializations ?? [];
  for (const g of groups) {
    console.log("group keys", Object.keys(g), "active", g.is_active);
    for (const s of g.specializations ?? []) {
      console.log(
        "  spec",
        s.specialization_name ?? s.specialization?.name,
        "spent",
        s.spent_points,
        "talents",
        (s.talents ?? []).length,
        s.talents?.[0] ? JSON.stringify(s.talents[0]).slice(0, 300) : "",
      );
    }
  }
} catch {
  console.log(text.slice(0, 500));
}
