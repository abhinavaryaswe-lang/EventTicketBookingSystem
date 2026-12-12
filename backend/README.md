# Event ticket backend

Django REST API for customer accounts, token login, PostgreSQL users, and event management. Public signup always creates a `non_admin` customer. Admin accounts should be created with Django's `createsuperuser` command; superusers are assigned the `admin` role.

## Local setup

1. Start local PostgreSQL with `docker compose up -d db`, or create the database/user from `.env.example` in your PostgreSQL installation.
2. Create and activate a Python virtual environment.
3. Install dependencies: `pip install -r requirements.txt`.
4. Copy `.env.example` to `.env` and update its values if needed.
5. Run `python manage.py migrate`.
6. Optionally create an admin with `python manage.py createsuperuser` (the command prompts for email and phone number).
7. Start the API with `python manage.py runserver`.

The frontend uses `http://127.0.0.1:8000/api/auth/` by default. Set `VITE_API_BASE_URL` in the frontend environment if the API is hosted elsewhere.

## Auth endpoints

- `POST /api/auth/register/` with `username`, `phone_number`, and `password`; creates the user row and returns a token.
- `POST /api/auth/login/` with `username` and `password`; returns a token.
- `GET /api/auth/me/` with `Authorization: Token <token>`; returns the current user.
- `POST /api/auth/logout/` with `Authorization: Token <token>`; revokes the token.

User IDs are UUIDs. Usernames and phone numbers must be unique. Passwords are validated and stored using Django's password hashing.

## Event endpoints

All event endpoints require `Authorization: Token <token>`. Listing and search are available to any authenticated user. Creating, updating, and deleting events require a user with the `admin` role.

- `GET /api/events/` lists upcoming events.
- `GET /api/events/search/` searches upcoming events. Use any combination of `q`, `name`, `venue`, `category`, `date_from` (`YYYY-MM-DD`), `date_to` (`YYYY-MM-DD`), `price_min`, and `price_max` query parameters.
- `POST /api/events/` creates an event (admin only).
- `PUT /api/events/<uuid>/` replaces an event's details (admin only).
- `DELETE /api/events/<uuid>/` removes an event (admin only).

Create and update request fields are `event_code`, `name`, `venue`, `category`, `event_date` (`YYYY-MM-DD`), `event_time` (`HH:MM`), `ticket_price`, and `seats_available`. Category must be `concert`, `conference`, `sports`, or `theatre`. Event IDs are generated UUIDs and event codes are unique.

## Booking endpoints

All booking endpoints require `Authorization: Token <token>`.

- `POST /api/events/<uuid>/book/` with `{"tickets": 2}` reserves tickets for the authenticated user and decrements available seats in a database transaction.
- `POST /api/events/<uuid>/add-seats/` with `{"seats": 50}` adds seats (admin only).
- `GET /api/bookings/me/` lists only the authenticated user's bookings.
- `POST /api/bookings/<booking-uuid>/cancel/` cancels a booking owned by the authenticated user and restores its seats. A booking can be cancelled only once.

Events with bookings cannot be deleted, preserving booking history; the event delete endpoint returns `409 Conflict` for those events.

## Run tests

From this folder, run `python manage.py test accounts.tests events.tests bookings.tests --settings=event_backend.test_settings`. These API tests use an in-memory SQLite database so they do not need a running PostgreSQL server; normal app settings still use PostgreSQL. The SQLite test run checks endpoint behavior but does not exercise PostgreSQL row-lock concurrency.

To compile the frontend, run `npm run build` in `../frontend`.
