from rest_framework.authtoken.models import Token
from rest_framework.test import APITestCase

from accounts.models import User


class AuthApiTests(APITestCase):
    def test_register_creates_customer_and_returns_token(self):
        response = self.client.post(
            "/api/auth/register/",
            {
                "username": "new-customer",
                "phone_number": "+919876543210",
                "password": "UniquePass!9284",
                "role": "admin",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 201)
        user = User.objects.get(username="new-customer")
        self.assertNotEqual(user.password, "UniquePass!9284")
        self.assertTrue(user.check_password("UniquePass!9284"))
        self.assertEqual(user.role, User.Role.CUSTOMER)
        self.assertEqual(str(user.id), response.data["user"]["id"])
        self.assertEqual(response.data["token"], Token.objects.get(user=user).key)

    def test_duplicate_username_or_phone_is_rejected(self):
        User.objects.create_user(username="existing", password="some-password", phone_number="+911234567890")

        duplicate_username = self.client.post(
            "/api/auth/register/",
            {"username": "existing", "phone_number": "+919999999999", "password": "UniquePass!9284"},
            format="json",
        )
        duplicate_phone = self.client.post(
            "/api/auth/register/",
            {"username": "another", "phone_number": "+911234567890", "password": "UniquePass!9284"},
            format="json",
        )

        self.assertEqual(duplicate_username.status_code, 400)
        self.assertEqual(duplicate_phone.status_code, 400)
        self.assertEqual(User.objects.count(), 1)

    def test_login_returns_the_existing_users_token(self):
        user = User.objects.create_user(username="returning", password="UniquePass!9284", phone_number="+911234567890")

        response = self.client.post(
            "/api/auth/login/",
            {"username": "returning", "password": "UniquePass!9284"},
            format="json",
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["user"]["id"], str(user.id))
        self.assertEqual(response.data["token"], Token.objects.get(user=user).key)

    def test_login_rejects_wrong_password(self):
        User.objects.create_user(username="returning", password="UniquePass!9284", phone_number="+911234567890")

        response = self.client.post(
            "/api/auth/login/",
            {"username": "returning", "password": "wrong-password"},
            format="json",
        )

        self.assertEqual(response.status_code, 400)
