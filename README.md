# Clinico Dynamic Forms

The Vite application uses the Clinico .NET API for forms, questions, lookup data, and responses. It no longer seeds or writes form data in browser `localStorage`.

## Run locally

Start `Backend/Clinico.API` with its HTTP profile (default `http://localhost:5260`), then from `frontend/`:

```sh
npm install
npm run dev
```

Vite proxies `/api` requests to `http://localhost:5260` by default, avoiding browser CORS restrictions during local development. If the API uses a different address, set `VITE_API_PROXY_TARGET` in `frontend/.env.local`.

## Configuration

- `VITE_API_BASE_URL` defaults to `/api`. For a deployed frontend, point it to the API's `/api` base URL, or serve the API through a same-origin reverse proxy.
- `VITE_DEFAULT_USER_ID` defaults to `1` for the current response API, which requires an integer user ID. Replace it with the authenticated user's ID when authentication is integrated.

The backend currently exposes no form-delete endpoint or lookup-value management endpoints. Form deletion is therefore disabled in the UI; choice-question options are selected from existing active lookup attributes and values. Those lookup records must be provisioned in the backend/database. `MULTISELECT` is available in the form UI, but the current response API rejects its answers, so saving a response with a selection is blocked with an explanation.
