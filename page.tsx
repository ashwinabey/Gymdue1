import Link from "next/link";
import { requireOwner, baseUrl } from "@/lib/auth";
import { store } from "@/lib/store";
import { daysLeft, rupees, showDate, status, whatsappLink } from "@/lib/core";
import { addMember } from "./actions";
import Fields from "./fields";

export const dynamic = "force-dynamic";

export default async function Home({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  await requireOwner();
  const { error } = await searchParams;
  const members = await store().list();
  const base = await baseUrl();
  const due = members.filter((m) => status(m.expires_on) !== "Active");
  return (
    <>
      <h1>GymDue</h1>
      <p className="mute">{process.env.GYM_NAME || "Your gym"}</p>
      <div className="tiles">
        <div className="card"><b>{members.length}</b><span className="mute">Members</span></div>
        <div className="card"><b>{due.length}</b><span className="mute">To follow up</span></div>
        <div className="card"><b>{rupees(due.reduce((s, m) => s + m.fee, 0))}</b><span className="mute">To collect</span></div>
      </div>
      {error && <p className="error">{error}</p>}
      <details className="card">
        <summary>Add a member</summary>
        <form action={addMember}><Fields /><p><button>Add member</button></p></form>
      </details>
      {members.length === 0 && <p className="mute">No members yet. Add one here, or ask Claude to add them.</p>}
      {members.map((m) => {
        const s = status(m.expires_on), n = daysLeft(m.expires_on);
        return (
          <div className="card" key={m.id}>
            <div className="row"><b>{m.name}</b><span className={`tag ${s.split(" ")[0]}`}>{s}</span></div>
            <p>{m.plan_name} · {rupees(m.fee)}</p>
            <p className="mute">Valid until {showDate(m.expires_on)} ({n < 0 ? `${-n} days ago` : n === 0 ? "today" : `${n} days left`})</p>
            <p className="row" style={{ justifyContent: "flex-start", marginTop: 8 }}>
              {s !== "Active" && <a className="btn" href={whatsappLink(m, base)} target="_blank" rel="noreferrer">Send on WhatsApp</a>}
              <Link className="btn plain" href={`/members/${m.id}`}>Edit</Link>
              <a className="btn plain" href={`/pay/${m.pay_token}`} target="_blank" rel="noreferrer">Payment page</a>
            </p>
          </div>
        );
      })}
    </>
  );
}
