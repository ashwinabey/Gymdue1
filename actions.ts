"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireOwner, same, sessionValue, baseUrl } from "@/lib/auth";
import { validate } from "@/lib/core";
import { store } from "@/lib/store";
import { createLink, razorpayKeys } from "@/lib/pay";

export async function login(f: FormData) {
  const pw = process.env.ADMIN_PASSWORD;
  if (!pw || !same(String(f.get("password")), pw)) redirect("/login?bad=1");
  (await cookies()).set("gymdue", sessionValue(), {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" && process.env.DEMO_MEMORY !== "1",
    maxAge: 60 * 60 * 24 * 30, path: "/",
  });
  redirect("/");
}

function parse(f: FormData, back: string) {
  try { return validate(Object.fromEntries(f)); }
  catch (e: any) { redirect(`${back}?error=${encodeURIComponent(e.message)}`); }
}

export async function addMember(f: FormData) {
  await requireOwner();
  await store().add([parse(f, "/")]);
  revalidatePath("/");
  redirect("/");
}
export async function saveMember(id: string, f: FormData) {
  await requireOwner();
  await store().update(id, parse(f, `/members/${id}`));
  revalidatePath("/");
  redirect("/");
}
export async function deleteMember(id: string) {
  await requireOwner();
  await store().remove(id);
  revalidatePath("/");
  redirect("/");
}

// Public: the unguessable pay token is what grants access.
export async function startPayment(token: string) {
  const s = store();
  const m = await s.get("pay_token", token);
  if (!m) redirect("/");
  if (razorpayKeys()) {
    let p = await s.pendingPayment(m);
    if (!p) {
      p = await s.createPayment(m);
      p.url = await createLink(m, p, await baseUrl());
      await s.setPaymentUrl(p.id, p.url);
    }
    redirect(p.url!);
  }
  if (process.env.DEMO_PAYMENTS !== "1") redirect(`/pay/${token}?off=1`);
  const p = await s.createPayment(m);
  await s.complete(p.id);
  revalidatePath("/");
  redirect(`/pay/${token}?paid=1`);
}
