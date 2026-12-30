# DinnerOS

Weekly dinner planner with grocery list, pantry and recipes. React app plus one Vercel function.

## Run
Set `GROQ_API_KEY` (server side only; never a `REACT_APP_` name).
`npm install`, then `vercel dev`. Checks: `npm test`, `npm run build` (Vite, output in `dist`).

`GROQ_MODEL` chooses another model; the default is `openai/gpt-oss-120b`.

## Known limits
- Paid plans and checkout are switched off until a server verifies payment.
- Rate limiting is per server instance only (10 a minute, 100 a day per address). No user accounts.
- Data is saved only in this browser.

## Licence

MIT, see `LICENSE`.
