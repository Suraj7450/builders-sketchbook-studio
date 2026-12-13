# Builder’s Sketchbook, public edition

A separate, non-commercial deployment. Do not link it to the private Studio or use credentials from MindScape, Expense Tracker, or another project.

## Provisioning checklist

1. Create a dedicated Supabase Free organization/project. Apply the migration in `supabase/migrations/` to **that project only**. The vault and limiter deny direct Data API access to signed-in and signed-out users, and are used by the server.
2. Create a dedicated GitHub OAuth app of the same name. Its authorization callback URL is `https://PROJECT_REF.supabase.co/auth/v1/callback`. Enable GitHub OAuth in the new Supabase project. Use the official [GitHub provider instructions](https://supabase.com/docs/guides/auth/social-sign-in/auth-github). Do not pass OAuth secrets in chat or commit them.
3. Deploy to a new Vercel project with the exact public production origin from `SKETCHBOOK_PUBLIC_ORIGIN`. The existing private project remains protected. In Supabase Auth URL Configuration, set the Site URL to the new public origin and add the exact redirect `https://PUBLIC_HOST/api/account?op=callback`. Leave the existing private and other projects unchanged.
4. Set production-only values from `.env.example`. Use throwaway, separate Supabase keys and a cryptographically random 32-byte Base64 vault key. Store the latter as a sensitive server secret. Do not change it without re-encrypting or deleting the previous keys. Optional `SKETCHBOOK_TRUSTED_GATEWAY_URL` is admin-managed, HTTPS and must use `/v1/chat/completions`; leave unset if no verified free-only gateway exists.
5. Before announcing the public URL, test signed-out browsing, GitHub OAuth sign-in, a key save in one account, key absence in another account, and key removal. Use nonproduction or test-only credentials to verify provider access. Check the anonymous API cannot generate or write. Check the private Studio still requires Vercel sign-in.

The public frontend never receives saved API keys. Temporary key entry is sent only to the authenticated same-origin vault. The database stores AES-256-GCM ciphertext bound to its owner and provider; model calls decrypt only the chosen user's key. No shared AI service key, paid fallback, or automatic retry. OpenRouter checks published zero pricing; Pollinations checks a capped Quest-only key. Google project billing must be confirmed by the account holder. The server permits at most 20 concept requests per account per UTC day. Media rendering is local only on this public edition.

No Supercell reference art is sent to generation providers; see the source list and site disclaimer. Before launching publicly, confirm that the intended presentation complies with Supercell's Fan Content Policy and Vercel Hobby fair-use rules for non-commercial personal projects.

### Optional Cloudflare artwork
Use a dedicated Cloudflare Workers Free account without billing upgrades or AI Gateway credits. In Vercel Production set `SKETCHBOOK_CLOUDFLARE_ACCOUNT_ID` and the sensitive `SKETCHBOOK_CLOUDFLARE_API_TOKEN` (account-scoped Workers AI Read/Edit and Billing Read for the Free-plan check). Use Vercel's secure credential entry; never commit credentials or paste them into chat. Sketchbook checks subscriptions before generation, uses only FLUX.2 Klein 4B directly, and never retries through a paid provider. When configured, signed-in users see Cloudflare in Media Studio; they do not need their own Cloudflare keys. The same account's daily free quota is shared.
