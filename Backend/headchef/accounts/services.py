import secrets
from datetime import timedelta

from django.conf import settings
from django.contrib.auth.hashers import check_password, make_password
from django.core.mail import send_mail
from django.utils import timezone
from rest_framework_simplejwt.tokens import RefreshToken

from .models import EmailOTPCode, User

OTP_EXPIRY_MINUTES = 10
MAX_OTP_ATTEMPTS = 5


def get_tokens_for_user(user: User) -> dict:
    refresh = RefreshToken.for_user(user)
    return {
        "access": str(refresh.access_token),
        "refresh": str(refresh),
    }


def issue_email_otp(email: str) -> str:
    clean_email = email.strip().lower()
    code = f"{secrets.randbelow(1_000_000):06d}"

    # Invalidate older active codes for this email
    EmailOTPCode.objects.filter(
        email=clean_email, consumed_at__isnull=True
    ).update(consumed_at=timezone.now())

    EmailOTPCode.objects.create(
        email=clean_email,
        code_hash=make_password(code),
        expires_at=timezone.now() + timedelta(minutes=OTP_EXPIRY_MINUTES),
    )

    send_mail(
        subject="Your HeadChef verification code",
        message=f"Your 6-digit HeadChef code is {code}. It expires in {OTP_EXPIRY_MINUTES} minutes.",
        from_email=getattr(settings, "DEFAULT_FROM_EMAIL", "noreply@headchef.app"),
        recipient_list=[clean_email],
        fail_silently=False,
    )

    if settings.DEBUG:
        print(f"[HeadChef OTP] {clean_email} -> {code}")

    return code


def verify_email_otp(email: str, code: str, name: str = "") -> tuple[User, bool]:
    clean_email = email.strip().lower()
    otp_record = (
        EmailOTPCode.objects.filter(email=clean_email, consumed_at__isnull=True)
        .order_by("-created_at")
        .first()
    )

    if not otp_record:
        raise ValueError("No active verification code found. Please request a new one.")

    if timezone.now() > otp_record.expires_at:
        otp_record.consumed_at = timezone.now()
        otp_record.save(update_fields=["consumed_at"])
        raise ValueError("This code has expired. Request a fresh 6-digit code.")

    if otp_record.attempts >= MAX_OTP_ATTEMPTS:
        otp_record.consumed_at = timezone.now()
        otp_record.save(update_fields=["consumed_at"])
        raise ValueError("Too many failed attempts. Please request a new code.")

    if not check_password(code, otp_record.code_hash):
        otp_record.attempts += 1
        otp_record.save(update_fields=["attempts"])
        remaining = max(0, MAX_OTP_ATTEMPTS - otp_record.attempts)
        raise ValueError(f"Invalid code. {remaining} attempt(s) remaining.")

    otp_record.consumed_at = timezone.now()
    otp_record.save(update_fields=["consumed_at"])

    clean_name = name.strip()
    user, created = User.objects.get_or_create(
        email=clean_email,
        defaults={
            "name": clean_name or clean_email.split("@")[0],
            "auth_provider": User.AuthProvider.EMAIL_OTP,
        },
    )

    if not created and clean_name and not user.name:
        user.name = clean_name
        user.save(update_fields=["name"])

    return user, created