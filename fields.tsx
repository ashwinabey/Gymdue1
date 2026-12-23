import type { Member } from "@/lib/core";
export default function Fields({ m }: { m?: Member }) {
  return (
    <>
      <label>Name<input name="name" required defaultValue={m?.name} /></label>
      <label>Mobile number<input name="phone" required inputMode="tel" defaultValue={m?.phone} /></label>
      <label>Plan<input name="plan_name" placeholder="Quarterly" defaultValue={m?.plan_name} /></label>
      <label>Fee (₹)<input name="fee" type="number" min="1" required defaultValue={m?.fee} /></label>
      <label>Duration (months)<input name="duration_months" type="number" min="1" max="36" required defaultValue={m?.duration_months ?? 1} /></label>
      <label>Valid until<input name="expires_on" type="date" required defaultValue={m?.expires_on} /></label>
    </>
  );
}
