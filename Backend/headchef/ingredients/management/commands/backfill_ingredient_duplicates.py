from decimal import Decimal
from django.core.management.base import BaseCommand
from ingredients.models import Ingredient, IngredientUnitConversion


def _has_nutrition(ing: Ingredient) -> bool:
    return any(
        val is not None and Decimal(str(val)) > 0
        for val in (
            ing.calories_per_100g,
            ing.protein_per_100g,
            ing.carbs_per_100g,
            ing.fat_per_100g,
        )
    )


def _normalize(name: str) -> str:
    return " ".join((name or "").strip().lower().split())


def _singular_plural_variants(norm_name: str) -> list[str]:
    """Generate simple singular/plural variants for the final word (e.g. 'eggs' -> 'egg')."""
    parts = norm_name.split(" ")
    last = parts[-1]
    prefix = " ".join(parts[:-1])
    candidates: list[str] = []

    def add(word: str):
        if not word or word == last:
            return
        full = f"{prefix} {word}".strip() if prefix else word
        if full not in candidates:
            candidates.append(full)

    # Plural -> Singular
    if last.endswith("ies") and len(last) > 4:
        add(last[:-3] + "y")
    if last.endswith("ves") and len(last) > 4:
        add(last[:-3] + "f")
        add(last[:-3] + "fe")
    if last.endswith("es") and len(last) > 3:
        add(last[:-2])
    if last.endswith("s") and not last.endswith("ss") and len(last) > 2:
        add(last[:-1])

    # Singular -> Plural
    if last.endswith("y") and len(last) > 2 and last[-2] not in "aeiou":
        add(last[:-1] + "ies")
    if last.endswith(("o", "ch", "sh", "x", "z", "s")):
        add(last + "es")
    if not last.endswith("s"):
        add(last + "s")

    return candidates


class Command(BaseCommand):
    help = "Copy nutrition, density, allergens, and unit conversions across case/singular/plural duplicates"

    def add_arguments(self, parser):
        parser.add_argument("--dry-run", action="store_true", help="Preview matches without saving")
        parser.add_argument("--show-all", action="store_true", help="Print every matched pair")

    def handle(self, *args, **options):
        dry_run = options["dry_run"]
        show_all = options["show_all"]

        all_ingredients = list(
            Ingredient.objects.prefetch_related("unit_conversions").order_by("name")
        )

        # Index only nutrition-filled rows by normalized name
        by_norm: dict[str, list[Ingredient]] = {}
        empties: list[Ingredient] = []

        for ing in all_ingredients:
            if _has_nutrition(ing):
                by_norm.setdefault(_normalize(ing.name), []).append(ing)
            else:
                empties.append(ing)

        def find_source(dst: Ingredient) -> Ingredient | None:
            norm = _normalize(dst.name)
            # 1. Exact case/whitespace match (e.g. "Eggs" <- "eggs")
            for cand in by_norm.get(norm, []):
                if cand.id != dst.id:
                    return cand

            # 2. Singular/plural variant match (e.g. "eggs" <- "egg")
            for variant in _singular_plural_variants(norm):
                for cand in by_norm.get(variant, []):
                    if cand.id != dst.id:
                        return cand
            return None

        updated = 0
        conv_copied = 0
        matches: list[tuple[str, str]] = []

        for dst in empties:
            src = find_source(dst)
            if not src:
                continue

            matches.append((dst.name, src.name))
            updated += 1

            if dry_run:
                continue

            dst.calories_per_100g = src.calories_per_100g
            dst.protein_per_100g = src.protein_per_100g
            dst.carbs_per_100g = src.carbs_per_100g
            dst.fat_per_100g = src.fat_per_100g
            dst.fiber_per_100g = src.fiber_per_100g

            if dst.density_g_per_ml is None and src.density_g_per_ml is not None:
                dst.density_g_per_ml = src.density_g_per_ml
            if not dst.allergens and src.allergens:
                dst.allergens = list(src.allergens)
            if (
                dst.default_macro_role == Ingredient.MacroRole.SEASONING
                and src.default_macro_role != Ingredient.MacroRole.SEASONING
            ):
                dst.default_macro_role = src.default_macro_role
            if not dst.external_code and src.external_code:
                dst.external_code = src.external_code
            dst.source = src.source

            dst.save(
                update_fields=[
                    "calories_per_100g",
                    "protein_per_100g",
                    "carbs_per_100g",
                    "fat_per_100g",
                    "fiber_per_100g",
                    "density_g_per_ml",
                    "allergens",
                    "default_macro_role",
                    "external_code",
                    "source",
                    "updated_at",
                ]
            )

            existing_units = {c.unit for c in dst.unit_conversions.all()}
            for conv in src.unit_conversions.all():
                if conv.unit in existing_units:
                    continue
                IngredientUnitConversion.objects.create(
                    ingredient=dst,
                    unit=conv.unit,
                    grams_per_unit=conv.grams_per_unit,
                    notes=conv.notes,
                )
                conv_copied += 1

        limit = len(matches) if show_all else 50
        for dst_name, src_name in matches[:limit]:
            self.stdout.write(f"  {dst_name} <- {src_name}")
        if not show_all and len(matches) > limit:
            self.stdout.write(f"  ... and {len(matches) - limit} more (pass --show-all)")

        mode = "[DRY RUN] " if dry_run else ""
        self.stdout.write(
            self.style.SUCCESS(
                f"{mode}Matched {updated} empty ingredients (copied {conv_copied} unit conversions)."
            )
        )