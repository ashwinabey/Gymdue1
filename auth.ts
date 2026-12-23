import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { createHmac, timingSafeEqual, createHash } from "node:crypto";

export function same(a: string, b: string) {
  const h = (s: string) => createHash("sha256").update(s).digest();
  return timingSafeEqual(h(a), h(b));
}
export function sessionValue() {
  const pw = process.env.ADMIN_PASSWORD;
  if (!pw) throw new Error("Set ADMIN_PASSWORD.");
  return createHmac("sha256", pw).update("gymdue-owner").digest("hex");
}
export async function requireOwner() {
  const c = (await cookies()).get("gymdue")?.value;
  if (!c || !same(c, sessionValue())) redirect("/login");
}
export async function baseUrl() {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("host")!;
  return `${host.startsWith("localhost") ? "http" : "https"}://${host}`;
}
