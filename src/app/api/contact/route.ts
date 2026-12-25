import { NextRequest } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { limited, input } from "@/lib/guard";
import { profile, purposes } from "@/data/profile";
const data = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.email().max(254),
  organization: z.string().trim().max(120).optional().default(""),
  purpose: z.enum(purposes),
  message: z.string().trim().min(10).max(3000),
  website: z.literal(""),
  elapsed: z.number().min(1800),
});
const getConfig = () => ({
  key: process.env.RESEND_API_KEY?.trim() || "",
  from: process.env.CONTACT_FROM?.trim() || "",
});
const sign = (id: string, key: string) =>
  createHmac("sha256", key).update(id).digest("hex");
const matchesToken = (expected: string, actual: string) => {
  const a = Buffer.from(expected, "hex");
  const b = Buffer.from(actual, "hex");
  return a.length === 32 && b.length === 32 && timingSafeEqual(a, b);
};
const fail = (error: string, status = 400) =>
  Response.json({ error }, { status });
export async function POST(req: NextRequest) {
  if (limited(req, 5, 600000))
    return fail("Please wait ten minutes before trying again.", 429);
  const form = data.safeParse(await input(req));
  if (!form.success)
    return fail("Check the fields and wait a moment before sending.");
  const { key, from } = getConfig();
  if (!key || !from)
    return fail(
      "Email delivery is not configured. Use the email link below to send your message.",
      503,
    );
  const { name, email, purpose, message, organization } = form.data;
  const text = [
    `Name: ${name}`,
    `Email: ${email}`,
    ...(organization ? [`Organization: ${organization}`] : []),
    `Purpose: ${purpose}`,
    "",
    message,
  ].join("\n");
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + key,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [profile.email],
        reply_to: email,
        subject: "Portfolio · " + purpose,
        text,
      }),
      signal: AbortSignal.timeout(9000),
    });
    if (res.ok) {
      const { id } = await res.json();
      if (typeof id === "string" && id)
        return Response.json({ id, token: sign(id, key) });
    } else {
      console.error(
        JSON.stringify({
          service: "contact",
          action: "send",
          status: res.status,
        }),
      );
      if (res.status === 401 || res.status === 403 || res.status === 422) {
        return fail(
          "Email service configuration rejected the message. Use the email link below instead.",
          502,
        );
      }
    }
  } catch (err) {
    console.error(
      JSON.stringify({
        service: "contact",
        action: "send",
        error: err instanceof Error ? err.name : "unknown",
      }),
    );
  }
  return fail(
    "Delivery could not be confirmed. Please contact me by email.",
    502,
  );
}
export async function GET(req: NextRequest) {
  if (limited(req, 40)) return fail("Wait before checking again.", 429);
  const { key } = getConfig();
  const q = req.nextUrl.searchParams,
    id = q.get("id") || "",
    token = q.get("token") || "";
  if (
    !key ||
    !z.uuid().safeParse(id).success ||
    !matchesToken(sign(id, key), token)
  )
    return fail("Invalid receipt.");
  try {
    const res = await fetch("https://api.resend.com/emails/" + id, {
      cache: "no-store",
      headers: { Authorization: "Bearer " + key },
      signal: AbortSignal.timeout(5000),
    });
    if (res.ok) {
      const { last_event } = await res.json();
      return Response.json({
        delivered: ["delivered", "opened", "clicked"].includes(last_event),
        failed: ["failed", "bounced", "suppressed", "canceled"].includes(
          last_event,
        ),
      });
    }
  } catch {}
  return fail("Unable to verify delivery.", 502);
}
