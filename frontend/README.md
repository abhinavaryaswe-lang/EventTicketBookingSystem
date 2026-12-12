# Gather event frontend

A small React and Vite frontend for browsing upcoming events and viewing past events. Styling uses custom CSS alongside Tailwind utility support from the Tailwind browser CDN. Login and signup connect to the Django API.

## Run locally

```sh
npm install
npm run dev
```

The frontend shows sample events while signed out. Signed-in users load upcoming events from the Django API and can book tickets or review and cancel their own bookings. Admin accounts also see controls to add, edit, delete, and add seats to events.

For authentication, start the Django API in `../backend`. The frontend sends requests to `http://127.0.0.1:8000/api` by default; set `VITE_API_BASE_URL` in a local `.env` file to change it.
