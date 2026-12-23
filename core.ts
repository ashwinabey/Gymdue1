export type Member = {
  id: string; name: string; phone: string; plan_name: string;
  fee: number; duration_months: number; expires_on: string; pay_token: string;
};
export type Payment = {
  id: string; member_id: string; amount: number; months: number;
  status: string; url: string | null; paid_at?: string | null;
};
export type MemberInput = Pick<Member, "name" | "phone" | "plan_name" | "fee" | "duration_months" | "expires_on">;

export const today = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());

export function addMonths(date: string, months: number) {
  const [y, m, d] = date.split("-").map(Number);
  const last = new Date(Date.UTC(y, m - 1 + months + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m - 1 + months, Math.min(d, last))).toISOString().slice(0, 10);
}

export function daysLeft(date: string) {
  return Math.round((Date.parse(date) - Date.parse(today())) / 86400000);
}

export function status(date: string): "Expired" | "Due soon" | "Active" {
  const n = daysLeft(date);
  return n < 0 ? "Expired" : n <= 7 ? "Due soon" : "Active";
}

export const showDate = (d: string) =>
  new Date(d + "T00:00:00Z").toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export const rupees = (n: number) => "₹" + n.toLocaleString("en-IN");

export function validate(raw: any): MemberInput {
  const name = String(raw?.name ?? "").trim();
  let phone = String(raw?.phone ?? "").replace(/\D/g, "");
  if (phone.length === 11 && phone.startsWith("0")) phone = phone.slice(1);
  if (phone.length === 10) phone = "91" + phone;
  const plan_name = String(raw?.plan_name ?? "").trim() || "Membership";
  const fee = Number(raw?.fee);
  const duration_months = Number(raw?.duration_months);
  const expires_on = String(raw?.expires_on ?? "");
  if (!name || name.length > 80) throw new Error("Name is required (80 characters at most).");
  if (phone.length < 11 || phone.length > 15) throw new Error(`${name}: enter a 10-digit mobile number.`);
  if (!Number.isInteger(fee) || fee < 1 || fee > 500000) throw new Error(`${name}: fee must be whole rupees.`);
  if (!Number.isInteger(duration_months) || duration_months < 1 || duration_months > 36)
    throw new Error(`${name}: duration must be 1 to 36 months.`);
  const t = Date.parse(expires_on);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(expires_on) || Number.isNaN(t) || new Date(t).toISOString().slice(0, 10) !== expires_on)
    throw new Error(`${name}: expiry date must be a real date as YYYY-MM-DD.`);
  return { name, phone, plan_name: plan_name.slice(0, 60), fee, duration_months, expires_on };
}

export function whatsappLink(m: Member, baseUrl: string) {
  const gym = process.env.GYM_NAME || "your gym";
  const when = daysLeft(m.expires_on) < 0 ? "expired on" : "expires on";
  const text = `Hi ${m.name}, your ${m.plan_name} at ${gym} ${when} ${showDate(m.expires_on)}. Renew for ${rupees(m.fee)} here: ${baseUrl}/pay/${m.pay_token}`;
  return `https://wa.me/${m.phone}?text=${encodeURIComponent(text)}`;
}
