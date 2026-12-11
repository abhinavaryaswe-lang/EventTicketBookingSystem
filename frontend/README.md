# Gather event frontend

A small React and Vite frontend for browsing upcoming events and viewing past events. Styling uses custom CSS alongside Tailwind utility support from the Tailwind browser CDN. Login and signup connect to the Django API.

## Run locally

```sh
npm install
npm run dev
```

The event data is currently held in `src/main.jsx`. Booking remains a visual placeholder for later features. Login and signup create and manage token-based user sessions through the Django API.

For authentication, start the Django API in `../backend`. The frontend sends requests to `http://127.0.0.1:8000/api` by default; set `VITE_API_BASE_URL` in a local `.env` file to change it.
