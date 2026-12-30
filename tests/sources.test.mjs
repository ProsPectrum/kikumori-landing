import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { getCreatorProfile, getPublicSocialLinks } from "../lib/publicProfile.js";
import { TRAFFIC_SOURCES, isKnownSourceId, sourceIdFromPathname } from "../lib/trafficSources.js";
import { recordClick, recordPageView, getDashboardStats } from "../lib/stats.js";
import { formatConversion, ofConversionRate } from "../lib/statsMath.js";
import { resetMemoryStore } from "../lib/store/memory.js";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

test("Instagram button uses realkiorae only for that tracking source", () => {
  const defaultIg = getPublicSocialLinks("ig-itskiorae").find((row) => row.id === "instagram");
  const redditIg = getPublicSocialLinks("reddit-kikumori").find((row) => row.id === "instagram");
  const realIg = getPublicSocialLinks("ig-realkiorae").find((row) => row.id === "instagram");
  const kikuraesIg = getPublicSocialLinks("ig-kikuraes").find((row) => row.id === "instagram");
  const kikuraecosIg = getPublicSocialLinks("ig-kikuraecos").find((row) => row.id === "instagram");
  const kikudollxoIg = getPublicSocialLinks("ig-kikudollxo").find((row) => row.id === "instagram");
  assert.equal(defaultIg.href, "https://www.instagram.com/itskiorae/");
  assert.equal(redditIg.href, "https://www.instagram.com/itskiorae/");
  assert.equal(realIg.href, "https://www.instagram.com/realkiorae/");
  assert.equal(kikuraesIg.href, "https://www.instagram.com/kikuraes/");
  assert.equal(kikuraecosIg.href, "https://www.instagram.com/kikuraecos/");
  assert.equal(kikudollxoIg.href, "https://www.instagram.com/kikudollxo/");
  assert.equal(
    getPublicSocialLinks("ig-kikudollxo").find((row) => row.id === "x").href,
    "https://x.com/KikuMorii",
  );
  assert.equal(getPublicSocialLinks("").find((row) => row.id === "instagram").href, "https://www.instagram.com/itskiorae/");
});

test("traffic source ids are unique and do not embed destination URLs", () => {
  const ids = TRAFFIC_SOURCES.map((row) => row.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(isKnownSourceId("ig-itskiorae"), true);
  assert.equal(isKnownSourceId("ig-kikuraes"), true);
  assert.equal(isKnownSourceId("ig-kikudollxo"), true);
  assert.equal(
    TRAFFIC_SOURCES.find((row) => row.id === "ig-kikuraes")?.destEnv,
    "EXCLUSIVE_DESTINATION_URL_IG_KIKURAES",
  );
  assert.equal(
    TRAFFIC_SOURCES.find((row) => row.id === "ig-kikudollxo")?.destEnv,
    "EXCLUSIVE_DESTINATION_URL_IG_KIKUDOLLXO",
  );
  assert.equal(isKnownSourceId("fb-kikumori"), true);
  assert.equal(isKnownSourceId("instagram"), false);
  assert.equal(sourceIdFromPathname("/s/fb-kikumori"), "fb-kikumori");
  assert.equal(sourceIdFromPathname("/s/fb-kikumori/"), "fb-kikumori");
  assert.equal(sourceIdFromPathname("/s/unknown"), "");
  assert.equal(sourceIdFromPathname("/"), "");
  assert.deepEqual(getPublicSocialLinks("fb-kikumori"), []);
  assert.equal(getCreatorProfile("fb-kikumori").heroSrc, "/hero-facebook.png");
  assert.equal(getCreatorProfile("fb-kikumori").exclusiveSrc, "/exclusive-facebook.png");
  assert.equal(getCreatorProfile("ig-itskiorae").heroSrc, "/hero.png");
  assert.equal(getCreatorProfile("ig-itskiorae").exclusiveSrc, "/exclusive.png");
  assert.equal(getPublicSocialLinks("ig-itskiorae").some((row) => row.id === "instagram"), true);
  assert.equal(getPublicSocialLinks("ig-itskiorae").some((row) => row.id === "facebook"), false);

  const sourceFile = readFileSync(path.join(root, "lib/trafficSources.js"), "utf8");
  assert.equal(sourceFile.includes("onlyfans.com"), false);
});

test("daily counters attribute views and clicks per source", async () => {
  resetMemoryStore();
  await recordPageView("ig-itskiorae");
  await recordPageView("ig-itskiorae");
  await recordClick("ig-itskiorae", "exclusive");
  await recordClick("ig-itskiorae", "x");
  const data = await getDashboardStats({ days: 7 });
  const row = data.sources.find((item) => item.id === "ig-itskiorae");
  assert.equal(row.all.views, 2);
  assert.equal(row.all.clicks.exclusive, 1);
  assert.equal(row.all.clicks.x, 1);
  const other = data.sources.find((item) => item.id === "x-kikumorii");
  assert.equal(other.all.views, 0);
  assert.equal(row.series.at(-1).views, 2);
  assert.equal(row.series.at(-1).clicks.exclusive, 1);
  assert.equal(row.series[0].views, 0);
});

test("OnlyFans conversion is exclusive clicks divided by views", () => {
  assert.equal(ofConversionRate(0, 1), null);
  assert.equal(ofConversionRate(4, 1), 0.25);
  assert.equal(formatConversion(0.25), "25.0%");
  assert.equal(formatConversion(null), "—");
});
