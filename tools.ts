import { daysLeft, rupees, status, today, validate, whatsappLink, type Member } from "./core";
import { store } from "./store";

const fields = {
  name: { type: "string" },
  phone: { type: "string", description: "Mobile number; 10 digits is read as Indian" },
  plan_name: { type: "string", description: "e.g. Monthly, Quarterly" },
  fee: { type: "integer", description: "Renewal fee in whole rupees" },
  duration_months: { type: "integer", description: "Length of the plan in months" },
  expires_on: { type: "string", description: "Last valid day, YYYY-MM-DD" },
};

export const tools = [
  {
    name: "add_members",
    description: "Add one or many gym members to GymDue, e.g. from a photo of a paper register. Ask the user about any missing or unreadable phone number, fee or date; never guess them.",
    inputSchema: {
      type: "object", required: ["members"],
      properties: { members: { type: "array", maxItems: 100, items: { type: "object", properties: fields, required: ["name", "phone", "fee", "duration_months", "expires_on"] } } },
    },
  },
  {
    name: "list_members",
    description: "List members with status, days left, amount and a WhatsApp reminder link. Also returns today's date and the total to collect.",
    inputSchema: { type: "object", properties: { filter: { type: "string", enum: ["all", "needs_follow_up"] }, search: { type: "string" } } },
    annotations: { readOnlyHint: true },
  },
  {
    name: "update_member",
    description: "Change details of one member. Get the id from list_members.",
    inputSchema: { type: "object", required: ["id"], properties: { id: { type: "string" }, ...fields } },
  },
];

const view = (m: Member, base: string) => ({
  id: m.id, name: m.name, phone: m.phone, plan_name: m.plan_name, fee: m.fee,
  duration_months: m.duration_months, expires_on: m.expires_on,
  status: status(m.expires_on), days_left: daysLeft(m.expires_on),
  whatsapp_reminder_link: whatsappLink(m, base),
});

export async function callTool(name: string, args: any, base: string) {
  const s = store();
  if (name === "add_members") {
    if (!Array.isArray(args?.members) || !args.members.length) throw new Error("members must be a non-empty list.");
    if (args.members.length > 100) throw new Error("Add at most 100 members at a time.");
    const seen = new Set((await s.list()).map((m) => `${m.phone}|${m.name.toLowerCase()}`));
    const rows = [], skipped: string[] = [];
    for (const raw of args.members) {
      try {
        const r = validate(raw), key = `${r.phone}|${r.name.toLowerCase()}`;
        if (seen.has(key)) skipped.push(`${r.name}: already added`);
        else { seen.add(key); rows.push(r); }
      } catch (e: any) { skipped.push(e.message); }
    }
    const added = rows.length ? await s.add(rows) : [];
    return { added: added.map((m) => view(m, base)), skipped, dashboard: base };
  }
  if (name === "list_members") {
    let list = await s.list();
    if (args?.filter === "needs_follow_up") list = list.filter((m) => status(m.expires_on) !== "Active");
    if (args?.search) list = list.filter((m) => m.name.toLowerCase().includes(String(args.search).toLowerCase()));
    const due = list.filter((m) => status(m.expires_on) !== "Active");
    return { today: today(), to_collect: rupees(due.reduce((t, m) => t + m.fee, 0)), members: list.map((m) => view(m, base)), dashboard: base };
  }
  if (name === "update_member") {
    const m = await s.get("id", String(args?.id));
    if (!m) throw new Error("No member with that id. Use list_members first.");
    const row = validate({ ...m, ...args });
    await s.update(m.id, row);
    return { updated: view({ ...m, ...row }, base) };
  }
  throw new Error("Unknown tool: " + name);
}
