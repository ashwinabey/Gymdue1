# GymDue
Never lose track of a gym membership or miss a renewal again. No AI inside: Claude connects from outside.

## Put it online
1. **Supabase**: create a project. Open SQL Editor, paste all of `supabase/schema.sql`, Run.
   From Project Settings copy the Project URL and the `service_role` (secret) key.
2. **GitHub**: upload these files to a repository (never upload a `.env` file).
3. **Vercel**: Add New > Project > import the repository. Before Deploy, add these environment variables:

| Name | Value |
|---|---|
| GYM_NAME | your gym's name |
| ADMIN_PASSWORD | a password for the dashboard (share with judges) |
| MCP_KEY | a long random string, letters and numbers only |
| SUPABASE_URL | from step 1 |
| SUPABASE_SERVICE_ROLE_KEY | from step 1 (keep secret) |
| DEMO_PAYMENTS | 1 (only until Razorpay test keys are added) |

4. After deploying, add `APP_URL` = your live address (no trailing slash) and redeploy.

## Razorpay test payments (optional)
Add `RAZORPAY_KEY_ID` (must start `rzp_test_`) and `RAZORPAY_KEY_SECRET`, remove `DEMO_PAYMENTS`, redeploy.
Optional webhook: `https://YOUR-APP/api/razorpay`, event `payment_link.paid`, secret = `RAZORPAY_WEBHOOK_SECRET`.

## Connect Claude
Add a custom connector with the URL `https://YOUR-APP/api/mcp/YOUR_MCP_KEY`, no sign-in.
Anyone with this URL can read and change members, so do not show it on video.

Try:
- "Add Rahul, 9876543210, Rs 3000 quarterly, valid until Friday."
- (with a register photo) "Add everyone on this page to GymDue."
- "Who do I need to follow up with this week?"

## Limits of this first version
One gym, one owner password. Reminders are sent by tapping the WhatsApp button, not automatically.
Test payments only. Use made-up member data in the demo.

## Run on your computer
`npm install`, copy `.env.example` to `.env.local`, set `DEMO_MEMORY=1`, then `npm run dev`.
