import { cookies, headers } from "next/headers";

import InterstitialView from "@/components/InterstitialView";
import { trackEvent } from "@/lib/analytics";
import { getCreatorProfile } from "@/lib/publicProfile";
import { getClientIp } from "@/lib/requestIp";
import { enforceRateLimit } from "@/lib/rateLimit";
import { resolveSourceId } from "@/lib/resolveSource";
import { recordPageView } from "@/lib/stats";
import { SOURCE_COOKIE } from "@/lib/trafficSources";

export const dynamic = "force-dynamic";

export default async function Home({ searchParams }) {
  const params = await searchParams;
  const jar = await cookies();
  const host = (await headers()).get("host") || "";
  const fromRequest = resolveSourceId({
    searchParams: params,
    hostname: host,
    cookieValue: "",
  });
  const sourceId =
    fromRequest ||
    resolveSourceId({
      searchParams: params,
      hostname: host,
      cookieValue: jar.get(SOURCE_COOKIE)?.value,
    });

  if (fromRequest) {
    const headerList = await headers();
    const ip = getClientIp({ headers: headerList });
    const limited = await enforceRateLimit({
      key: `src:${ip}`,
      limit: 60,
      windowSeconds: 60,
    });
    if (limited.allowed) {
      await recordPageView(fromRequest);
    }
    await trackEvent({
      event: "landing_view",
      source: fromRequest,
      campaign: "",
      userAgent: headerList.get("user-agent") || "",
    });
  }

  return <InterstitialView creator={getCreatorProfile(sourceId)} />;
}
