# Chat history link for building this project with ChatGPT

https://chatgpt.com/s/cx_6b1e45b59f90819198e425c125516976

# Gather Event Ticket Booking System

Gather is a starter event discovery and ticket booking project. It includes a React frontend and a Django REST API backed by PostgreSQL. Customers can browse upcoming events, book tickets, and manage their bookings. Admins can create and update events, add seats, and remove events that have no booking history.

## Features

- Signup, login, logout, and token-based API authentication.
- Customer and admin roles. Public signup always creates a customer account; create admin accounts with Django's `createsuperuser` command.
- Event listing and search by name, venue, category, date range, or price range.
- Admin event creation, editing, deletion, and seat additions.
- Ticket booking with available-seat updates, booking history, and customer-owned cancellation.
- Past events cannot be booked. Events with bookings cannot be deleted, preserving booking history.
- Responsive frontend with search, category and availability filters, and event sorting.

## Technology

- Frontend: React, Vite, HTML, CSS, and Tailwind utility support.
- Backend: Python, Django, and Django REST Framework.
- Database: PostgreSQL.
- API authentication: Django REST Framework token authentication.

## Project structure

```text
frontend/       React and Vite application
backend/        Django project and REST API
  accounts/     Custom user model and authentication endpoints
  events/       Event model, search, and event management endpoints
  bookings/     Booking model, ticket reservation, and cancellation endpoints
```

## Run locally

### 1. Start PostgreSQL

Docker Compose starts a local PostgreSQL database using the development settings in `backend/.env.example`:

```powershell
cd backend
docker compose up -d db
```

Docker is optional if you already have PostgreSQL. In that case, update `DATABASE_URL` in `backend/.env` to match your database.

### 2. Configure and run the backend

In a PowerShell terminal:

```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```

The API is served at `http://127.0.0.1:8000`. The first user registered through the frontend is a customer. `createsuperuser` creates an admin account.

### 3. Run the frontend

Open a second terminal:

```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```

Open the Vite URL printed in the terminal (usually `http://localhost:5173`). The frontend API base URL defaults to `http://127.0.0.1:8000/api`; override it with `VITE_API_BASE_URL` in `frontend/.env` if needed.

## API overview

Protected endpoints require this request header:

```text
Authorization: Token <token>
```

### Authentication

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `POST` | `/api/auth/register/` | Create a customer account with `username`, `phone_number`, and `password`; returns a token. |
| `POST` | `/api/auth/login/` | Log in with `username` and `password`; returns a token. |
| `POST` | `/api/auth/logout/` | Revoke the current token. |
| `GET` | `/api/auth/me/` | Return the current user. |

### Events

All event endpoints require a token. Create, update, delete, and add-seats operations require an admin role.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/events/` | List upcoming events. |
| `GET` | `/api/events/search/` | Search upcoming events. |
| `POST` | `/api/events/` | Create an event (admin only). |
| `PUT` | `/api/events/<event-id>/` | Replace event details (admin only). |
| `DELETE` | `/api/events/<event-id>/` | Delete an event with no booking history (admin only). |
| `POST` | `/api/events/<event-id>/add-seats/` | Add seats with a JSON body such as `{"seats": 50}` (admin only). |
| `POST` | `/api/events/<event-id>/book/` | Book tickets with a JSON body such as `{"tickets": 2}`. |

Search accepts any combination of `q`, `name`, `venue`, `category`, `date_from`, `date_to`, `price_min`, and `price_max`. Categories are `concert`, `conference`, `sports`, and `theatre`.

### Bookings

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/bookings/me/` | List the current user's bookings. |
| `POST` | `/api/bookings/<booking-id>/cancel/` | Cancel a booking owned by the current user and return its seats to the event. |

## Tests and frontend build

Run the backend API tests from `backend/`:

```powershell
.\.venv\Scripts\python.exe manage.py test accounts.tests events.tests bookings.tests --settings=event_backend.test_settings
```

The test settings use an in-memory SQLite database so the suite can run without PostgreSQL. This verifies API behavior but does not exercise PostgreSQL row-lock concurrency. To build the frontend, run `npm run build` from `frontend/`.

## Current scope

This is an initial project foundation. Payment processing, ticket QR codes, notifications, and additional customer or admin workflows can be added in later iterations.
