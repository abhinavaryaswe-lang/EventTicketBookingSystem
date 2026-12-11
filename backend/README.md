# Event ticket backend

Django REST API for customer accounts, token login, and a PostgreSQL user table. Public signup always creates a `non_admin` customer. Admin accounts should be created with Django's `createsuperuser` command; superusers are assigned the `admin` role.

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
