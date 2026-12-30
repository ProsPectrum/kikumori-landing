import assert from "node:assert/strict";
import { test } from "node:test";

import {
  attributionFromHostAndQuery,
  getEntryHandoffHref,
  getLinksHandoffHref,
  legacyRedirectLocation,
  parseAttribution,
  sourceIdFromAttribution,
  sourceIdFromLocation,
  trackingPath,
} from "../lib/attribution.js";
import {
  buildAndroidIntentUrl,
  buildInstagramIosHandoffUrl,
  classifyUserAgent,
  getExternalHandoff,
  getHandoffPageUrl,
  isCrawlerUserAgent,
} from "../lib/browser.js";
import { sourceIdFromHostname } from "../lib/hosts.js";

const entry = "https://instk.itsraecos.com/";
const entryWithUtm =
  "https://instk.itsraecos.com/?utm_source=instagram&utm_medium=bio&utm_campaign=social&account=kikuraes";
const links =
  "https://instk.itsraecos.com/links?utm_source=instagram&utm_medium=bio&utm_campaign=social&account=kikuraes";

const igIos =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 320.0.0.0.0";
const igAndroid =
  "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/120.0.0.0 Mobile Safari/537.36 Instagram 320.0.0.0.0";
const fbIos =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [FBAN/FBIOS;FBAV/1.0]";
const ttIos =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 BytedanceWebview/1 TikTok 1.0";
const safari =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";

test("hostname mapping and allowlisted query select the account", () => {
  assert.equal(sourceIdFromHostname("insti.itsraecos.com"), "ig-itskiorae");
  assert.equal(sourceIdFromHostname("instc.itsraecos.com"), "ig-kikuraecos");
  assert.equal(sourceIdFromHostname("instd.itsraecos.com"), "ig-kikudollxo");
  assert.equal(sourceIdFromHostname("xr.itsraecos.com"), "x-realkiorae");
  assert.equal(sourceIdFromHostname("fb.itsraecos.com"), "fb-kikumori");
  assert.equal(sourceIdFromLocation("https://itsraecos.com/s/ig-kikuraes"), "");
  assert.equal(
    attributionFromHostAndQuery("insti.itsraecos.com", "account=notreal").sourceId,
    "ig-itskiorae",
  );
  assert.equal(sourceIdFromAttribution({ src: "ig", account: "kikuraes" }), "ig-kikuraes");
  assert.equal(
    sourceIdFromAttribution({ utm_source: "spam", account: "kikuraes" }),
    "",
  );
  assert.equal(
    parseAttribution("utm_source=instagram&account=kikuraes&utm_campaign=hacked").campaign,
    "social",
  );
  assert.equal(
    trackingPath("x-realkiorae"),
    "/?utm_source=x&utm_medium=bio&utm_campaign=social&account=realkiorae",
  );
  assert.equal(
    legacyRedirectLocation("/s/x-realkiorae", "http://localhost:3000/s/x-realkiorae"),
    "http://localhost:3000/?utm_source=x&utm_medium=bio&utm_campaign=social&account=realkiorae",
  );
  assert.equal(
    legacyRedirectLocation("/s/ig-itskiorae", "https://itsraecos.com/s/ig-itskiorae"),
    "https://insti.itsraecos.com/?utm_source=instagram&utm_medium=bio&utm_campaign=social&account=itskiorae",
  );
});

test("handoff stays on the entry subdomain", () => {
  assert.equal(getEntryHandoffHref(entry), entryWithUtm);
  assert.equal(getLinksHandoffHref(entry), links);
  assert.equal(getHandoffPageUrl("https://onlyfans.com/kikumori/c41"), "");
});

test("Instagram iOS uses extbrowser with the encoded entry URL", () => {
  const target = getEntryHandoffHref(entry);
  const plan = getExternalHandoff({ userAgent: igIos, href: target });
  assert.equal(plan.type, "scheme");
  assert.equal(plan.schemeUrl, buildInstagramIosHandoffUrl(entryWithUtm));
  assert.equal(plan.schemeUrl.includes(encodeURIComponent(entryWithUtm)), true);
  assert.equal(plan.schemeUrl.includes("onlyfans"), false);
});

test("Android in-app browsers use HTTPS intent to the entry host", () => {
  const target = getEntryHandoffHref(entry);
  const plan = getExternalHandoff({ userAgent: igAndroid, href: target });
  assert.equal(plan.type, "scheme");
  assert.equal(plan.schemeUrl, buildAndroidIntentUrl(entryWithUtm));
  assert.match(
    plan.schemeUrl,
    /^intent:\/\/instk.itsraecos.com\/\?utm_source=instagram&utm_medium=bio&utm_campaign=social&account=kikuraes#Intent;/,
  );
  assert.equal(plan.schemeUrl.includes("onlyfans"), false);
});

test("Facebook and TikTok iOS skip private schemes and fall back", () => {
  assert.equal(getExternalHandoff({ userAgent: fbIos, href: links }).type, "fallback");
  assert.equal(getExternalHandoff({ userAgent: ttIos, href: links }).type, "fallback");
});

test("Safari, Chrome, and crawlers do not hand off", () => {
  assert.equal(classifyUserAgent(safari).inAppBrowser, false);
  assert.equal(getExternalHandoff({ userAgent: safari, href: links }).type, "none");
  assert.equal(isCrawlerUserAgent("facebookexternalhit/1.1"), true);
  assert.equal(
    getExternalHandoff({
      userAgent: "facebookexternalhit/1.1",
      href: links,
    }).type,
    "none",
  );
});
