import { NextRequest } from "next/server";
import { limited } from "@/lib/guard";
import { calendar, loadGithub } from "@/lib/github";
import backup from "@/data/github.json";
import days from "@/data/calendar.json";
async function refresh() {
  const [data, grid] = await Promise.allSettled([loadGithub(), calendar()]);
  return {
    data: data.status === "fulfilled" ? data.value : backup,
    days: grid.status === "fulfilled" ? grid.value : days,
    cached: data.status === "rejected" || grid.status === "rejected",
  };
}
let pending: ReturnType<typeof refresh> | undefined,
  expires = 0;
export async function GET(req: NextRequest) {
  if (limited(req, 80)) return new Response(null, { status: 429 });
  if (!pending || expires < Date.now()) {
    expires = Date.now() + 900000;
    pending = refresh();
  }
  return Response.json(await pending, {
    headers: {
      "Cache-Control": "public, max-age=900, stale-while-revalidate=3600",
    },
  });
}
