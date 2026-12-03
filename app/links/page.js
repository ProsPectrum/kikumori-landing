import { cookies } from "next/headers";

import { LandingView } from "@/app/landing-view";
import { resolveSourceId } from "@/lib/resolveSource";
import { SOURCE_COOKIE } from "@/lib/trafficSources";

export const dynamic = "force-dynamic";

export default async function LinksPage({ searchParams }) {
  const params = await searchParams;
  const jar = await cookies();
  const sourceId = resolveSourceId({
    searchParams: params,
    cookieValue: jar.get(SOURCE_COOKIE)?.value,
  });

  return <LandingView sourceId={sourceId} recordView={false} />;
}
