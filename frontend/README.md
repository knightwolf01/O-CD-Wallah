# O-CD Wallah frontend

The React/Vite frontend is documented in the repository-level `README.md`.

During local development, Vite proxies `/api` requests to the Express server on port `3000`. In production, Express serves `frontend/dist`, so the website and API use the same origin.
