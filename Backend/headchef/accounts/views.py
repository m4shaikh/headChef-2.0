from django.conf import settings
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import User
from .serializers import (
    GoogleAuthSerializer,
    RequestOTPSerializer,
    UserSerializer,
    VerifyOTPSerializer,
)
from .services import get_tokens_for_user, issue_email_otp, verify_email_otp


class RequestOTPView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = RequestOTPSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        email = serializer.validated_data["email"]
        mode = serializer.validated_data["mode"]

        if mode == "login" and not User.objects.filter(email=email).exists():
            return Response(
                {"detail": "No account found with this email. Switch to Create Account."},
                status=status.HTTP_404_NOT_FOUND,
            )

        issue_email_otp(email)
        return Response(
            {"detail": "Verification code sent to your email.", "email": email},
            status=status.HTTP_200_OK,
        )


class VerifyOTPView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = VerifyOTPSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        try:
            user, created = verify_email_otp(
                email=serializer.validated_data["email"],
                code=serializer.validated_data["code"],
                name=serializer.validated_data.get("name", ""),
            )
        except ValueError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)

        return Response(
            {
                "user": UserSerializer(user).data,
                "tokens": get_tokens_for_user(user),
                "is_new_user": created,
            },
            status=status.HTTP_200_OK,
        )


class GoogleAuthView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = GoogleAuthSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        client_id = getattr(settings, "GOOGLE_CLIENT_ID", "")
        if not client_id:
            return Response(
                {"detail": "Google Sign-In is not configured on the server yet."},
                status=status.HTTP_501_NOT_IMPLEMENTED,
            )

        try:
            from google.auth.transport import requests as google_requests
            from google.oauth2 import id_token as google_id_token

            payload = google_id_token.verify_oauth2_token(
                serializer.validated_data["id_token"],
                google_requests.Request(),
                client_id,
            )
        except Exception:
            return Response(
                {"detail": "Invalid or expired Google token."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        email = payload.get("email", "").strip().lower()
        name = payload.get("name", "").strip()
        if not email:
            return Response(
                {"detail": "Google account did not return an email address."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user, created = User.objects.get_or_create(
            email=email,
            defaults={
                "name": name or email.split("@")[0],
                "auth_provider": User.AuthProvider.GOOGLE,
            },
        )

        return Response(
            {
                "user": UserSerializer(user).data,
                "tokens": get_tokens_for_user(user),
                "is_new_user": created,
            },
            status=status.HTTP_200_OK,
        )


class MeView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(UserSerializer(request.user).data)

    def patch(self, request):
        serializer = UserSerializer(request.user, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)


# Onboarding stubs (next step)
class OnboardingStatusView(APIView):
    permission_classes = [IsAuthenticated]


class OnboardingStepView(APIView):
    permission_classes = [IsAuthenticated]


class OnboardingCompleteView(APIView):
    permission_classes = [IsAuthenticated]