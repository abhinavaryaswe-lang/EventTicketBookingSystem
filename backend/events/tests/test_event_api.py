from datetime import date, time, timedelta

from rest_framework.authtoken.models import Token
from rest_framework.test import APITestCase

from accounts.models import User
from events.models import Event


class EventApiTests(APITestCase):
    def setUp(self):
        self.customer = User.objects.create_user(
            username="customer", password="password", phone_number="+911111111111"
        )
        self.admin = User.objects.create_superuser(
            username="admin", email="admin@example.test", password="password", phone_number="+912222222222"
        )
        self.customer_token = Token.objects.create(user=self.customer)
        self.admin_token = Token.objects.create(user=self.admin)
        self.future_date = date.today() + timedelta(days=10)
        self.event = self.make_event()

    def make_event(self, **overrides):
        data = {
            "event_code": "GTHR-TEST-01",
            "name": "A Future Concert",
            "venue": "Central Hall",
            "category": Event.Category.CONCERT,
            "event_date": self.future_date,
            "event_time": time(19, 30),
            "ticket_price": "1250.00",
            "seats_available": 30,
        }
        data.update(overrides)
        return Event.objects.create(**data)

    def authenticate(self, token):
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {token.key}")

    def event_payload(self, **overrides):
        payload = {
            "event_code": "GTHR-TEST-NEW",
            "name": "Conference Night",
            "venue": "River Center",
            "category": "conference",
            "event_date": str(self.future_date),
            "event_time": "18:30",
            "ticket_price": "800.00",
            "seats_available": 75,
        }
        payload.update(overrides)
        return payload

    def test_event_list_and_search_require_authentication(self):
        self.assertEqual(self.client.get("/api/events/").status_code, 401)
        self.assertEqual(self.client.get("/api/events/search/").status_code, 401)

    def test_authenticated_list_returns_upcoming_events(self):
        self.make_event(
            event_code="GTHR-TEST-OLD",
            name="Past Event",
            event_date=date.today() - timedelta(days=2),
            event_time=time(12, 0),
        )
        self.authenticate(self.customer_token)

        response = self.client.get("/api/events/")

        self.assertEqual(response.status_code, 200)
        self.assertEqual([item["id"] for item in response.data], [str(self.event.id)])

    def test_event_search_filters_by_text_date_and_price(self):
        self.make_event(
            event_code="GTHR-TEST-02",
            name="Weekend Conference",
            category=Event.Category.CONFERENCE,
            ticket_price="2200.00",
            event_date=self.future_date + timedelta(days=5),
        )
        self.authenticate(self.customer_token)

        response = self.client.get(
            "/api/events/search/",
            {
                "category": "concert",
                "venue": "central",
                "date_from": str(self.future_date),
                "date_to": str(self.future_date),
                "price_min": "1000",
                "price_max": "1500",
            },
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data), 1)
        self.assertEqual(response.data[0]["id"], str(self.event.id))

    def test_search_rejects_inverted_ranges(self):
        self.authenticate(self.customer_token)
        response = self.client.get(
            "/api/events/search/",
            {"date_from": str(self.future_date + timedelta(days=2)), "date_to": str(self.future_date)},
        )
        self.assertEqual(response.status_code, 400)

    def test_customer_cannot_create_update_or_delete_events(self):
        self.authenticate(self.customer_token)

        create_response = self.client.post("/api/events/", self.event_payload(), format="json")
        update_response = self.client.put(
            f"/api/events/{self.event.id}/", self.event_payload(event_code=self.event.event_code), format="json"
        )
        delete_response = self.client.delete(f"/api/events/{self.event.id}/")

        self.assertEqual(create_response.status_code, 403)
        self.assertEqual(update_response.status_code, 403)
        self.assertEqual(delete_response.status_code, 403)
        self.assertTrue(Event.objects.filter(pk=self.event.id).exists())

    def test_admin_can_create_update_and_delete_event(self):
        self.authenticate(self.admin_token)
        create_response = self.client.post("/api/events/", self.event_payload(), format="json")
        self.assertEqual(create_response.status_code, 201)
        created_id = create_response.data["id"]

        update_payload = self.event_payload(
            event_code="GTHR-TEST-NEW",
            name="Updated Conference",
            venue="New River Center",
            category="conference",
            event_date=str(self.future_date),
            event_time="20:00",
            ticket_price="900.00",
            seats_available=50,
        )
        update_response = self.client.put(f"/api/events/{created_id}/", update_payload, format="json")
        self.assertEqual(update_response.status_code, 200)
        self.assertEqual(update_response.data["name"], "Updated Conference")

        delete_response = self.client.delete(f"/api/events/{created_id}/")
        self.assertEqual(delete_response.status_code, 204)
        self.assertFalse(Event.objects.filter(pk=created_id).exists())

    def test_admin_can_only_use_the_allowed_categories(self):
        self.authenticate(self.admin_token)
        response = self.client.post("/api/events/", self.event_payload(category="music"), format="json")
        self.assertEqual(response.status_code, 400)

    def test_admin_can_add_seats_but_customer_cannot(self):
        self.authenticate(self.customer_token)
        denied = self.client.post(f"/api/events/{self.event.id}/add-seats/", {"seats": 50}, format="json")
        self.assertEqual(denied.status_code, 403)
        self.assertEqual(self.event.seats_available, 30)

        self.authenticate(self.admin_token)
        allowed = self.client.post(f"/api/events/{self.event.id}/add-seats/", {"seats": 50}, format="json")
        self.assertEqual(allowed.status_code, 200)
        self.assertEqual(allowed.data["seats_available"], 80)

    def test_event_with_booking_cannot_be_deleted(self):
        from bookings.models import Booking

        Booking.objects.create(user=self.customer, event=self.event, tickets=1)
        self.authenticate(self.admin_token)
        response = self.client.delete(f"/api/events/{self.event.id}/")
        self.assertEqual(response.status_code, 409)
