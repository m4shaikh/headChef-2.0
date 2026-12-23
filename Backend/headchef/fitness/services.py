import re
from datetime import date
from decimal import Decimal


def calculate_nutrition_metrics(
    *,
    sex: str,
    age: int,
    height_cm: float,
    weight_kg: float,
    activity_multiplier: float,
    goal_type: str,
    plan_cycle: str = "WEEKLY",
) -> dict:
    safe_height = max(float(height_cm or 170), 100.0)
    safe_weight = max(float(weight_kg or 70), 30.0)
    safe_age = max(int(age or 24), 14)

    height_m = safe_height / 100.0
    bmi = round(safe_weight / (height_m * height_m), 1)

    if bmi < 18.5:
        bmi_category = "Underweight"
    elif bmi < 25:
        bmi_category = "Healthy Range"
    elif bmi < 30:
        bmi_category = "Overweight"
    else:
        bmi_category = "Obese"

    base_bmr = 10 * safe_weight + 6.25 * safe_height - 5 * safe_age
    bmr = round(base_bmr + 5 if sex == "MALE" else base_bmr - 161)
    tdee = round(bmr * float(activity_multiplier or 1.375))

    goal_delta = -400 if goal_type == "CUT" else 300 if goal_type == "BULK" else 0
    min_safe = 1500 if sex == "MALE" else 1200
    daily_calories = max(min_safe, round((tdee + goal_delta) / 50) * 50)

    protein_g = round((daily_calories * 0.28) / 4)
    fat_g = round((daily_calories * 0.25) / 9)
    carbs_g = round((daily_calories - protein_g * 4 - fat_g * 9) / 4)
    cycle_days = 30 if plan_cycle == "MONTHLY" else 7

    return {
        "bmi": bmi,
        "bmi_category": bmi_category,
        "bmr": bmr,
        "tdee": tdee,
        "daily_calories": daily_calories,
        "min_safe_daily": min_safe,
        "cycle_calories": daily_calories * cycle_days,
        "protein_g": protein_g,
        "carbs_g": carbs_g,
        "fat_g": fat_g,
    }


def age_to_birth_date(age: int) -> date:
    today = date.today()
    safe_age = max(14, min(90, int(age or 24)))
    return date(today.year - safe_age, 1, 1)


def birth_date_to_age(birth_date: date | None) -> int:
    if not birth_date:
        return 24
    today = date.today()
    return max(14, today.year - birth_date.year)


def parse_splurge_label(raw: str) -> dict:
    """Parses labels like 'Chicken Biryani (~950 kcal)' into DB fields."""
    text = raw.strip()
    cal_match = re.search(r"~?\s*(\d{2,4})\s*kcal", text, flags=re.IGNORECASE)
    calories = int(cal_match.group(1)) if cal_match else 850
    clean_name = re.sub(r"\s*\(.*?kcal.*?\)\s*", "", text, flags=re.IGNORECASE).strip()
    return {
        "name": (clean_name or text)[:120],
        "calories": max(100, min(3000, calories)),
        "protein_g": Decimal("22.0"),
        "carbs_g": Decimal(str(round((calories * 0.50) / 4, 1))),
        "fat_g": Decimal(str(round((calories * 0.35) / 9, 1))),
    }