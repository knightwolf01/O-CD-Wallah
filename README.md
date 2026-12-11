# O-CD Wallah

O-CD Wallah is a full-stack AI website builder. Users can create an account, generate a complete static website, refine it conversationally, edit every file, preview responsive layouts, save projects to MongoDB, and export the result as a ZIP.

## What is included

- Secure email/password authentication with HTTP-only session cookies
- MongoDB-backed users, projects, generation history, credits, and payments
- OpenAI, Gemini, Z.AI (GLM), DeepSeek, and Sarvam generation with validated website output
- HTML/CSS/JavaScript editor with sandboxed live preview
- Desktop, tablet, mobile, and full-screen preview modes
- Project save, delete, refine, and ZIP export workflows
- Razorpay Orders checkout, server-side signature verification, and signed webhooks
- Credit-based Starter, Pro, and Studio pricing
- Rate limiting, security headers, payload limits, and health diagnostics
- Separate deploys for the React frontend and Express API

## Architecture

```text
Browser → Render Static Site (frontend/)
               └── /api/* rewrite → Render Web Service (backend/)
                                         ├── Configured AI provider
                                         ├── MongoDB Atlas
                                         └── Razorpay
```

The browser calls same-origin `/api/*` routes on the frontend. Vite forwards them locally, and Render's static-site rewrite forwards them in production. This preserves the HTTP-only session cookie while allowing each app to be built and deployed independently.

## Local setup

Requirements: Node.js 20 or newer, npm, and a MongoDB database.

```bash
npm run install:all
```

Copy `backend/.env.example` to `backend/.env` and set:

```dotenv
MONGODB_URI=...
JWT_SECRET=...
RAZORPAY_KEY_ID=...
RAZORPAY_KEY_SECRET=...
RAZORPAY_WEBHOOK_SECRET=...
```

Choose an AI provider and set its key in `backend/.env`. For example, to switch to Gemini:

```dotenv
AI_PROVIDER=gemini
GEMINI_API_KEY=your_gemini_api_key
```

| `AI_PROVIDER` | API key variable | Default model | Optional model variable |
| --- | --- | --- | --- |
| `openai` | `OPENAI_API_KEY` | `gpt-5-mini` | `OPENAI_MODEL` |
| `gemini` | `GEMINI_API_KEY` | `gemini-3.1-flash-lite` | `GEMINI_MODEL` |
| `zai` (`glm` or `zlm`) | `ZAI_API_KEY` | `glm-5.3-flash` | `ZAI_MODEL` |
| `deepseek` | `DEEPSEEK_API_KEY` | `deepseek-flash` | `DEEPSEEK_MODEL` |
| `sarvam` | `SARVAM_API_KEY` | `sarvam-105b` | `SARVAM_MODEL` |

Use a standard Z.AI platform API key for the Z.AI integration. A model override must support the provider's structured-output or JSON mode. Existing OpenAI-only setups can keep their current variables. With `AI_PROVIDER` blank, the backend uses the first key it finds in table order. Set `AI_PROVIDER` explicitly if you keep multiple keys. The chosen provider must have model access and available quota.

Run the API and frontend in separate terminals:

```bash
npm run dev --prefix backend
npm run dev --prefix frontend
```

The Vite development and preview servers proxy `/api` to `http://localhost:3000`. Set `API_PROXY_TARGET` in the frontend process environment if your local API uses a different origin.
Restart the backend after changing provider settings. Open `/api/health` to check `aiProvider` and `aiConfigured`. Generate a site to verify the provider accepts the credentials.

## Render deployment

1. Push this repository to GitHub.
2. In Render, sync the Blueprint from `render.yaml`. It defines two services with separate root directories:
   - `ocd-wallah` is the Express web service from `backend/`. It installs only backend packages.
   - `ocd-wallah-frontend` is the static site from `frontend/`. Its build publishes `dist`.
3. Add the secret environment variables to the backend service:
   - `MONGODB_URI`
   - `RAZORPAY_KEY_ID`
   - `RAZORPAY_KEY_SECRET`
   - `RAZORPAY_WEBHOOK_SECRET`
4. In the service's Environment settings, set `AI_PROVIDER` and the matching key from the table. Ensure the MongoDB cluster permits connections from the Render service and that the database user has read/write access.
5. Check the frontend's `/api/*` rewrite against the backend's actual public URL. The Blueprint uses `https://ocd-wallah.onrender.com` as the API origin. If Render assigned a different host, update the rewrite destination in `render.yaml`. Keep the API rewrite above the SPA fallback.
6. Open `/api/health` on the backend and then on the frontend. Check sign-in and reload the dashboard from its direct URL to verify the rewrite, session cookie, and SPA routing.
7. In Razorpay, keep the webhook pointed at the backend's `/api/billing/webhook` and enable `payment.captured`.

`JWT_SECRET` is generated automatically by the Blueprint. Never put any secret in a `VITE_*` variable or commit a real `.env` file.

Use the frontend service URL as the public app link. Keep the backend service URL for API checks and Razorpay webhooks.

## Commands

```bash
npm run check                    # lint and build the frontend
npm run build --prefix frontend  # build the frontend into frontend/dist
npm start --prefix backend       # start the API
```

## Payment model

The current pricing is intentionally transparent and non-recurring:

- Starter: 5 credits included at signup
- Pro Pack: ₹799 for 100 credits
- Studio Pack: ₹1,499 for 300 credits

One new generation or AI refinement consumes one credit. Manual code edits and exports do not consume credits.
