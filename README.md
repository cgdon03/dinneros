# DinnerOS

Weekly dinner planner with grocery list, pantry and recipes. React app plus one Vercel function.

## Run
Set `GROQ_API_KEY` (server side only; never a `REACT_APP_` name), `REACT_APP_STRIPE_MONTHLY` and `REACT_APP_STRIPE_ANNUAL` (public payment links).
`npm install`, then `vercel dev`.

## Known limits
- The Pro flag is set in the browser (`?success=1`), so it can be bypassed. Real paid access needs server-side payment verification.
- No rate limiting on `/api/generate`.
- Data is saved only in this browser.
