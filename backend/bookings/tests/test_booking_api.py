from datetime import date, time, timedelta

from rest_framework.authtoken.models import Token
from rest_framework.test import APITestCase

from accounts.models import User
from bookings.models import Booking
from events.models import Event


class BookingApiTests(APITestCase):
    def setUp(self):
        self.customer = User.objects.create_user(
            username="customer", password="password", phone_number="+913333333333"
        )
        self.other_customer = User.objects.create_user(
            username="other", password="password", phone_number="+914444444444"
        )
        self.admin = User.objects.create_superuser(
            username="admin", email="admin@example.test", password="password", phone_number="+915555555555"
        )
        self.customer_token = Token.objects.create(user=self.customer)
        self.other_token = Token.objects.create(user=self.other_customer)
        self.admin_token = Token.objects.create(user=self.admin)
        self.event = Event.objects.create(
            event_code="GTHR-BOOK-01",
            name="Ticketed Concert",
            venue="Main Hall",
            category=Event.Category.CONCERT,
            event_date=date.today() + timedelta(days=5),
            event_time=time(18, 0),
            ticket_price="500.00",
            seats_available=8,
        )

    def authenticate(self, token):
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {token.key}")

    def test_booking_endpoint_requires_authentication(self):
        response = self.client.post(f"/api/events/{self.event.id}/book/", {"tickets": 2}, format="json")
        self.assertEqual(response.status_code, 401)

    def test_booking_decrements_seats_and_is_returned_in_my_bookings(self):
        self.authenticate(self.customer_token)
        response = self.client.post(f"/api/events/{self.event.id}/book/", {"tickets": 3}, format="json")

        self.assertEqual(response.status_code, 201)
        self.event.refresh_from_db()
        self.assertEqual(self.event.seats_available, 5)
        self.assertEqual(response.data["tickets"], 3)
        self.assertEqual(response.data["status"], Booking.Status.BOOKED)

        bookings_response = self.client.get("/api/bookings/me/")
        self.assertEqual(bookings_response.status_code, 200)
        self.assertEqual(len(bookings_response.data), 1)
        self.assertEqual(bookings_response.data[0]["id"], response.data["id"])

    def test_insufficient_seats_and_invalid_ticket_count_do_not_change_inventory(self):
        self.authenticate(self.customer_token)
        too_many = self.client.post(f"/api/events/{self.event.id}/book/", {"tickets": 9}, format="json")
        zero = self.client.post(f"/api/events/{self.event.id}/book/", {"tickets": 0}, format="json")

        self.assertEqual(too_many.status_code, 409)
        self.assertEqual(zero.status_code, 400)
        self.assertFalse(Booking.objects.exists())
        self.event.refresh_from_db()
        self.assertEqual(self.event.seats_available, 8)

    def test_past_event_cannot_be_booked(self):
        past_event = Event.objects.create(
            event_code="GTHR-BOOK-PAST",
            name="Past Concert",
            venue="Old Hall",
            category=Event.Category.CONCERT,
            event_date=date.today() - timedelta(days=1),
            event_time=time(18, 0),
            ticket_price="500.00",
            seats_available=8,
        )
        self.authenticate(self.customer_token)

        response = self.client.post(f"/api/events/{past_event.id}/book/", {"tickets": 1}, format="json")

        self.assertEqual(response.status_code, 400)
        self.assertEqual(past_event.seats_available, 8)

    def test_customer_cannot_add_seats(self):
        self.authenticate(self.customer_token)
        response = self.client.post(f"/api/events/{self.event.id}/add-seats/", {"seats": 4}, format="json")
        self.assertEqual(response.status_code, 403)
        self.event.refresh_from_db()
        self.assertEqual(self.event.seats_available, 8)

    def test_admin_adds_seats_and_invalid_values_are_rejected(self):
        self.authenticate(self.admin_token)
        response = self.client.post(f"/api/events/{self.event.id}/add-seats/", {"seats": 4}, format="json")
        invalid = self.client.post(f"/api/events/{self.event.id}/add-seats/", {"seats": 0}, format="json")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["seats_available"], 12)
        self.assertEqual(invalid.status_code, 400)

    def test_only_owner_can_cancel_and_cancellation_restores_seats_once(self):
        self.authenticate(self.customer_token)
        book_response = self.client.post(f"/api/events/{self.event.id}/book/", {"tickets": 2}, format="json")
        booking_id = book_response.data["id"]
        self.event.refresh_from_db()
        self.assertEqual(self.event.seats_available, 6)

        self.authenticate(self.other_token)
        denied = self.client.post(f"/api/bookings/{booking_id}/cancel/", format="json")
        self.assertEqual(denied.status_code, 404)
        self.event.refresh_from_db()
        self.assertEqual(self.event.seats_available, 6)

        self.authenticate(self.customer_token)
        cancelled = self.client.post(f"/api/bookings/{booking_id}/cancel/", format="json")
        repeated = self.client.post(f"/api/bookings/{booking_id}/cancel/", format="json")
        self.assertEqual(cancelled.status_code, 200)
        self.assertEqual(cancelled.data["status"], Booking.Status.CANCELLED)
        self.assertEqual(repeated.status_code, 400)
        self.event.refresh_from_db()
        self.assertEqual(self.event.seats_available, 8)

    def test_my_bookings_only_returns_the_logged_in_users_bookings(self):
        Booking.objects.create(user=self.customer, event=self.event, tickets=1)
        self.authenticate(self.other_token)

        response = self.client.get("/api/bookings/me/")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data, [])

    def test_my_bookings_requires_authentication(self):
        response = self.client.get("/api/bookings/me/")
        self.assertEqual(response.status_code, 401)
