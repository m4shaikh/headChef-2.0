import csv
from collections import defaultdict
from decimal import Decimal, InvalidOperation

from django.core.management.base import BaseCommand
from django.db import transaction
from django.db.models import Count, Q

from ingredients.models import Ingredient, IngredientUnitConversion, MeasurementUnit
from ingredients.reference_data import ZERO_CAL_ITEMS
from ingredients.services import (
    _normalize_ingredient_name,
    _normalize_lookup_unit,
    auto_fill_unit_conversions,
    backfill_duplicate_ingredients,
    ingredient_has_nutrition,
    resolve_display_unit,
)
from ingredients.services import is_unquantified_line
from recipes.models import Recipe
from recipes.services import sync_recipe_nutrition

CSV_COLUMNS = [
    "type",
    "slug",
    "name",
    "unit",
    "used_in_recipes",
    "calories_per_100g",
    "protein_per_100g",
    "carbs_per_100g",
    "fat_per_100g",
    "fiber_per_100g",
    "density_g_per_ml",
    "grams_per_unit",
    "aliases",
    "source",
    "notes",
]

NUTRITION_FIELDS = (
    "calories_per_100g",
    "protein_per_100g",
    "carbs_per_100g",
    "fat_per_100g",
    "fiber_per_100g",
    "density_g_per_ml",
)


def _parse_decimal(raw: str) -> Decimal | None:
    text = (raw or "").strip()
    if not text:
        return None
    try:
        val = Decimal(text)
    except InvalidOperation:
        raise ValueError(f"invalid number '{text}'")
    if val < 0:
        raise ValueError(f"negative value '{text}'")
    return val


class Command(BaseCommand):
    help = (
        "Full nutrition pipeline: optional CSV import, countable unit conversions, "
        "alias/synonym/plural backfill, starter estimates, recipe sync, and missing-item CSV export."
    )

    def add_arguments(self, parser):
        parser.add_argument("--dry-run", action="store_true", help="Preview changes without committing DB writes")
        parser.add_argument("--slug", type=str, help="Sync and inspect a single recipe by slug")
        parser.add_argument("--no-backfill", action="store_true", help="Skip duplicate/synonym/alias copying")
        parser.add_argument("--no-estimates", action="store_true", help="Skip starter nutrition & countable unit estimates")
        parser.add_argument("--only-unsynced", action="store_true", help="Sync only recipes missing metadata or at 0 kcal")
        parser.add_argument("--show-partial", action="store_true", help="Print skipped lines for every partial recipe")
        parser.add_argument("--import-csv", type=str, help="Import nutrition/conversions from a filled CSV before syncing")
        parser.add_argument("--export-missing", type=str, help="Write remaining missing ingredients/conversions to a CSV")
        parser.add_argument("--include-zero-cal", action="store_true", help="Include ~0 kcal items (e.g. baking soda) in export")

    def _import_csv(self, path: str) -> tuple[int, int, list[str]]:
        nut_updated = 0
        conv_updated = 0
        warnings: list[str] = []

        with open(path, mode="r", encoding="utf-8-sig", newline="") as fh:
            reader = csv.DictReader(fh)
            for row_num, row in enumerate(reader, start=2):
                slug = (row.get("slug") or "").strip()
                name = (row.get("name") or "").strip()

                ing = None
                if slug:
                    ing = Ingredient.objects.filter(slug=slug).first()
                if ing is None and name:
                    ing = Ingredient.objects.filter(name__iexact=name).first()
                if ing is None:
                    warnings.append(f"Row {row_num}: ingredient not found (slug={slug!r}, name={name!r})")
                    continue

                update_fields: list[str] = []
                row_has_nutrition = False
                try:
                    for field in NUTRITION_FIELDS:
                        val = _parse_decimal(row.get(field) or "")
                        if val is not None:
                            setattr(ing, field, val)
                            update_fields.append(field)
                            if field != "density_g_per_ml":
                                row_has_nutrition = True

                    grams_per_unit = _parse_decimal(row.get("grams_per_unit") or "")
                except ValueError as exc:
                    warnings.append(f"Row {row_num} ({ing.name}): {exc}")
                    continue

                aliases_raw = (row.get("aliases") or "").strip()
                if aliases_raw:
                    existing = list(ing.aliases or [])
                    seen = {_normalize_ingredient_name(a) for a in existing}
                    for part in aliases_raw.split(","):
                        clean = part.strip()
                        if clean and _normalize_ingredient_name(clean) not in seen:
                            existing.append(clean)
                            seen.add(_normalize_ingredient_name(clean))
                    ing.aliases = existing
                    update_fields.append("aliases")

                if update_fields:
                    src = (row.get("source") or "").strip()
                    if src:
                        ing.source = src[:24]
                        update_fields.append("source")
                    elif row_has_nutrition:
                        ing.source = "MANUAL"
                        update_fields.append("source")
                    update_fields.append("updated_at")
                    ing.save(update_fields=update_fields)
                    nut_updated += 1

                if grams_per_unit is not None:
                    raw_unit = (row.get("unit") or "").strip()
                    lookup_unit = _normalize_lookup_unit(raw_unit)
                    if grams_per_unit <= 0:
                        warnings.append(f"Row {row_num} ({ing.name}): grams_per_unit must be > 0")
                    elif lookup_unit not in MeasurementUnit.values:
                        warnings.append(
                            f"Row {row_num} ({ing.name}): unit '{raw_unit}' is not a DB MeasurementUnit choice; "
                            f"use density_g_per_ml or add it to ingredients/services.py"
                        )
                    else:
                        note = (row.get("notes") or "").strip()[:100]
                        IngredientUnitConversion.objects.update_or_create(
                            ingredient=ing,
                            unit=lookup_unit,
                            defaults={"grams_per_unit": grams_per_unit, "notes": note},
                        )
                        conv_updated += 1

        return nut_updated, conv_updated, warnings

    def _export_missing(
        self,
        path: str,
        conv_gaps: dict[tuple[str, str, str], set],
        *,
        include_zero_cal: bool,
    ) -> tuple[int, int, list[str]]:
        missing_qs = (
            Ingredient.objects.filter(
                calories_per_100g=0,
                protein_per_100g=0,
                carbs_per_100g=0,
                fat_per_100g=0,
            )
            .annotate(used_in=Count("recipe_usages__recipe", distinct=True))
            .filter(used_in__gt=0)
            .order_by("-used_in", "name")
        )

        rows: list[dict] = []
        exempt_names: list[str] = []
        nut_count = 0

        for ing in missing_qs:
            if not include_zero_cal and _normalize_ingredient_name(ing.name) in ZERO_CAL_ITEMS:
                exempt_names.append(ing.name)
                continue
            rows.append(
                {
                    "type": "nutrition",
                    "slug": ing.slug,
                    "name": ing.name,
                    "unit": "",
                    "used_in_recipes": ing.used_in,
                    "calories_per_100g": "",
                    "protein_per_100g": "",
                    "carbs_per_100g": "",
                    "fat_per_100g": "",
                    "fiber_per_100g": "",
                    "density_g_per_ml": "",
                    "grams_per_unit": "",
                    "aliases": ", ".join(ing.aliases or []),
                    "source": "",
                    "notes": "fill per-100g macros (or density_g_per_ml)",
                }
            )
            nut_count += 1

        conv_items = sorted(conv_gaps.items(), key=lambda kv: (-len(kv[1]), kv[0][1]))
        for (slug, name, unit), recipe_ids in conv_items:
            rows.append(
                {
                    "type": "conversion",
                    "slug": slug,
                    "name": name,
                    "unit": unit,
                    "used_in_recipes": len(recipe_ids),
                    "calories_per_100g": "",
                    "protein_per_100g": "",
                    "carbs_per_100g": "",
                    "fat_per_100g": "",
                    "fiber_per_100g": "",
                    "density_g_per_ml": "",
                    "grams_per_unit": "",
                    "aliases": "",
                    "source": "",
                    "notes": f"fill grams_per_unit for 1 {unit}",
                }
            )

        with open(path, mode="w", encoding="utf-8", newline="") as fh:
            writer = csv.DictWriter(fh, fieldnames=CSV_COLUMNS)
            writer.writeheader()
            writer.writerows(rows)

        return nut_count, len(conv_items), exempt_names

    def handle(self, *args, **options):
        dry_run = options["dry_run"]
        slug = options.get("slug")
        no_backfill = options["no_backfill"]
        no_estimates = options["no_estimates"]
        only_unsynced = options["only_unsynced"]
        show_partial = options["show_partial"]
        import_csv = options.get("import_csv")
        export_missing = options.get("export_missing")
        include_zero_cal = options["include_zero_cal"]
        mode = "[DRY RUN] " if dry_run else ""

        conv_gaps: dict[tuple[str, str, str], set] = defaultdict(set)

        with transaction.atomic():
            # 1. Optional CSV import (nutrition, densities, aliases, unit conversions)
            if import_csv:
                nut_n, conv_n, warnings = self._import_csv(import_csv)
                self.stdout.write(
                    f"{mode}CSV import: updated {nut_n} ingredient(s), {conv_n} conversion(s)."
                )
                for w in warnings:
                    self.stdout.write(self.style.WARNING(f"  {w}"))

            # 2. Auto-fill countable unit conversions used in recipes (never overwrites Admin rows)
            if not no_estimates:
                cf = auto_fill_unit_conversions()
                if cf["created"]:
                    self.stdout.write(f"{mode}Created {cf['created']} countable unit conversion(s):")
                    for ing_name, unit, grams in cf["items"][:20]:
                        self.stdout.write(f"  {ing_name}: 1 {unit} = {grams}g")
                    if cf["created"] > 20:
                        self.stdout.write(f"  ... and {cf['created'] - 20} more")

            # 3. Backfill duplicates, DB aliases, singular/plural, synonyms, then starter estimates
            if not no_backfill:
                bf = backfill_duplicate_ingredients(use_estimates=not no_estimates)
                if bf["matched"] or bf["estimated"]:
                    self.stdout.write(
                        f"{mode}Backfill: copied {bf['matched']} duplicate/synonym ingredient(s) "
                        f"({bf['conversions_copied']} conversion(s) copied), "
                        f"applied {bf['estimated']} starter estimate(s)."
                    )
                    for dst_name, src_name in bf["pairs"][:25]:
                        self.stdout.write(f"  [COPY] {dst_name} <- {src_name}")
                    if bf["matched"] > 25:
                        self.stdout.write(f"  ... and {bf['matched'] - 25} more copies")
                    for est_name in bf["estimated_items"][:25]:
                        self.stdout.write(f"  [EST]  {est_name}")
                    if bf["estimated"] > 25:
                        self.stdout.write(f"  ... and {bf['estimated'] - 25} more estimates")
                else:
                    self.stdout.write(f"{mode}No empty duplicate/synonym/starter ingredients needed filling.")

            # 4. Sync recipes -> RecipeFitnessMetadata
            qs = Recipe.objects.order_by("title")
            if slug:
                qs = qs.filter(slug=slug)
                if not qs.exists():
                    self.stderr.write(self.style.ERROR(f"No recipe found with slug '{slug}'"))
                    if dry_run:
                        transaction.set_rollback(True)
                    return
            elif only_unsynced:
                qs = qs.filter(
                    Q(fitness_meta__isnull=True) | Q(fitness_meta__calories_per_serving=0)
                )

            synced = 0
            partial = 0
            skipped_recipes = 0

            for recipe in qs.iterator(chunk_size=200):
                result = sync_recipe_nutrition(recipe, dry_run=dry_run)
                is_partial = result["matched"] < result["total"]

                if export_missing and is_partial:
                    for line in (
                        recipe.recipe_ingredients
                        .select_related("ingredient")
                        .prefetch_related("ingredient__unit_conversions")
                        .all()
                    ):
                        if not ingredient_has_nutrition(line.ingredient):
                            continue
                        try:
                            from ingredients.services import convert_to_grams
                            convert_to_grams(
                                line.ingredient, line.quantity, line.unit, prep_note=line.prep_note
                            )
                        except ValueError:
                            eff_unit, _ = resolve_display_unit(line.unit, line.prep_note)
                            conv_gaps[(line.ingredient.slug, line.ingredient.name, eff_unit)].add(recipe.id)

                if slug or (show_partial and (is_partial or not result["synced"])):
                    self.stdout.write(
                        f"\n{recipe.slug} ({result['matched']}/{result['total']} matched, "
                        f"base_servings={recipe.base_servings})"
                    )
                    if result["per_serving"]:
                        self.stdout.write(f"  Per serving: {result['per_serving']}")
                    for name, reason in result["skipped"]:
                        self.stdout.write(f"  - {name}: {reason}")

                if not result["synced"]:
                    skipped_recipes += 1
                    continue

                synced += 1
                if is_partial:
                    partial += 1

            # 5. Export missing rows while still inside transaction so dry-run previews are accurate
            if export_missing:
                nut_exp, conv_exp, exempt = self._export_missing(
                    export_missing, conv_gaps, include_zero_cal=include_zero_cal
                )
                self.stdout.write(
                    f"{mode}Exported {nut_exp} missing ingredient(s) and {conv_exp} missing conversion(s) "
                    f"to {export_missing}"
                )
                if exempt:
                    self.stdout.write(
                        f"  Ignored {len(exempt)} ~0 kcal item(s): {', '.join(exempt)}"
                    )

            if dry_run:
                transaction.set_rollback(True)

        self.stdout.write(
            self.style.SUCCESS(
                f"\n{mode}Synced {synced} recipes ({partial} partial). "
                f"Skipped {skipped_recipes} recipes with 0 matched lines."
            )
        )