import { createClient } from "@supabase/supabase-js";
import { randomBytes, randomUUID } from "node:crypto";
import { addMonths, today, type Member, type MemberInput, type Payment } from "./core";

interface Store {
  list(): Promise<Member[]>;
  get(column: "id" | "pay_token", value: string): Promise<Member | null>;
  add(rows: MemberInput[]): Promise<Member[]>;
  update(id: string, row: MemberInput): Promise<void>;
  remove(id: string): Promise<void>;
  createPayment(m: Member): Promise<Payment>;
  setPaymentUrl(id: string, url: string): Promise<void>;
  pendingPayment(m: Member): Promise<Payment | null>;
  payment(id: string): Promise<Payment | null>;
  complete(id: string): Promise<boolean>;
}

const token = () => randomBytes(18).toString("base64url");
const isUuid = (s: string) => /^[0-9a-f-]{36}$/i.test(s);

// For trying the app on your own computer only. Data is lost on restart.
function memory(): Store {
  const g = globalThis as any;
  const db: { m: Member[]; p: Payment[] } = (g.__gymdue ??= { m: [], p: [] });
  return {
    async list() { return [...db.m].sort((a, b) => a.expires_on.localeCompare(b.expires_on)); },
    async get(c, v) { return db.m.find((x) => x[c] === v) ?? null; },
    async add(rows) {
      const made = rows.map((r) => ({ ...r, id: randomUUID(), pay_token: token() }));
      db.m.push(...made); return made;
    },
    async update(id, row) { Object.assign(db.m.find((x) => x.id === id) ?? {}, row); },
    async remove(id) { db.m = db.m.filter((x) => x.id !== id); db.p = db.p.filter((x) => x.member_id !== id); },
    async createPayment(m) {
      const p = { id: randomUUID(), member_id: m.id, amount: m.fee, months: m.duration_months, status: "pending", url: null };
      db.p.push(p); return p;
    },
    async setPaymentUrl(id, url) { const p = db.p.find((x) => x.id === id); if (p) p.url = url; },
    async pendingPayment(m) {
      return db.p.find((x) => x.member_id === m.id && x.status === "pending" && x.url && x.amount === m.fee && x.months === m.duration_months) ?? null;
    },
    async payment(id) { return db.p.find((x) => x.id === id) ?? null; },
    async complete(id) {
      const p = db.p.find((x) => x.id === id && x.status === "pending");
      if (!p) return false;
      p.status = "paid";
      const m = db.m.find((x) => x.id === p.member_id)!;
      m.expires_on = addMonths(m.expires_on > today() ? m.expires_on : today(), p.months);
      return true;
    },
  };
}

function supabase(url: string, key: string): Store {
  const db = createClient(url, key, {
    auth: { persistSession: false },
    global: { fetch: (i: any, o: any) => fetch(i, { ...o, cache: "no-store" }) },
  });
  const ok = <T,>(r: { data: T; error: any }) => { if (r.error) throw new Error(r.error.message); return r.data; };
  return {
    async list() { return ok(await db.from("members").select().order("expires_on")) as Member[]; },
    async get(c, v) {
      if (c === "id" && !isUuid(v)) return null;
      return ok(await db.from("members").select().eq(c, v).maybeSingle()) as Member | null;
    },
    async add(rows) {
      return ok(await db.from("members").insert(rows.map((r) => ({ ...r, pay_token: token() }))).select()) as Member[];
    },
    async update(id, row) { ok(await db.from("members").update(row).eq("id", id)); },
    async remove(id) { ok(await db.from("members").delete().eq("id", id)); },
    async createPayment(m) {
      return ok(await db.from("payments").insert({ member_id: m.id, amount: m.fee, months: m.duration_months }).select().single()) as Payment;
    },
    async setPaymentUrl(id, url) { ok(await db.from("payments").update({ url }).eq("id", id)); },
    async pendingPayment(m) {
      const rows = ok(await db.from("payments").select().eq("member_id", m.id).eq("status", "pending")
        .eq("amount", m.fee).eq("months", m.duration_months).not("url", "is", null).limit(1)) as Payment[];
      return rows[0] ?? null;
    },
    async payment(id) {
      if (!isUuid(id)) return null;
      return ok(await db.from("payments").select().eq("id", id).maybeSingle()) as Payment | null;
    },
    async complete(id) { return ok(await db.rpc("complete_payment", { p_id: id })) as boolean; },
  };
}

export function store(): Store {
  const { SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: key, DEMO_MEMORY } = process.env;
  if (url && key) return supabase(url, key);
  if (DEMO_MEMORY === "1") return memory();
  throw new Error("Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.");
}
