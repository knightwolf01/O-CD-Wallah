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
- One Render web service for both the React app and Express API

## Architecture

```text
Browser
  └── Render web service
      ├── React/Vite static app
      ├── Express API
      ├── Configured AI provider
      ├── MongoDB Atlas
      └── Razorpay
```

The frontend always calls same-origin `/api/*` routes. This avoids the production proxy and CORS mismatch that caused the previous Render deployment to fail.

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

The Vite development server proxies `/api` to `http://localhost:3000`.
Restart the backend after changing provider settings. Open `/api/health` to check `aiProvider` and `aiConfigured`. Generate a site to verify the provider accepts the credentials.

## Render deployment

1. Push this repository to GitHub.
2. In Render, create a new Blueprint from the repository. Render reads `render.yaml` and creates one `ocd-wallah` web service.
3. Add the secret environment variables requested by the Blueprint:
   - `MONGODB_URI`
   - `RAZORPAY_KEY_ID`
   - `RAZORPAY_KEY_SECRET`
   - `RAZORPAY_WEBHOOK_SECRET`
4. In the service's Environment settings, set `AI_PROVIDER` and the matching key from the table. Ensure the MongoDB cluster permits connections from the Render service and that the database user has read/write access.
5. Deploy and open `/api/health`. A fully configured service reports `"status":"ok"`.
6. In Razorpay, set the webhook URL to `https://YOUR-SERVICE.onrender.com/api/billing/webhook` and enable `payment.captured`.

`JWT_SECRET` is generated automatically by the Blueprint. Never put any secret in a `VITE_*` variable or commit a real `.env` file.

If the old deployment still contains separate `ocd-wallah-frontend` and `ocd-wallah-backend` services, replace them with this single Blueprint service. The old static service is no longer used.

## Commands

```bash
npm run check          # lint and production frontend build
npm run render-build   # exact Render build command
npm start              # exact Render start command
```

## Payment model

The current pricing is intentionally transparent and non-recurring:

- Starter: 5 credits included at signup
- Pro Pack: ₹799 for 100 credits
- Studio Pack: ₹1,499 for 300 credits

One new generation or AI refinement consumes one credit. Manual code edits and exports do not consume credits.
