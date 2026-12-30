from django.core.management.base import BaseCommand
from recipes.models import Recipe
from recipes.services import sync_recipe_nutrition


class Command(BaseCommand):
    help = "Compute RecipeFitnessMetadata from Ingredient nutrition values (supports partial data)"

    def add_arguments(self, parser):
        parser.add_argument("--dry-run", action="store_true", help="Preview without saving")
        parser.add_argument("--slug", type=str, help="Sync and inspect a single recipe by slug")

    def handle(self, *args, **options):
        dry_run = options["dry_run"]
        slug = options.get("slug")

        qs = Recipe.objects.prefetch_related(
            "recipe_ingredients__ingredient__unit_conversions"
        )
        if slug:
            qs = qs.filter(slug=slug)
            if not qs.exists():
                self.stderr.write(self.style.ERROR(f"No recipe found with slug '{slug}'"))
                return

        synced = 0
        partial = 0
        skipped_recipes = 0

        for recipe in qs.iterator(chunk_size=200):
            result = sync_recipe_nutrition(recipe, dry_run=dry_run)

            if slug:
                self.stdout.write(
                    f"Recipe: {recipe.title} (base_servings={recipe.base_servings})"
                )
                self.stdout.write(
                    f"Matched: {result['matched']}/{result['total']}"
                )
                if result["per_serving"]:
                    self.stdout.write(f"Per serving: {result['per_serving']}")
                if result["skipped"]:
                    self.stdout.write("Skipped lines:")
                    for name, reason in result["skipped"]:
                        self.stdout.write(f"  - {name}: {reason}")

            if not result["synced"]:
                skipped_recipes += 1
                continue

            synced += 1
            if result["matched"] < result["total"]:
                partial += 1

        mode = "[DRY RUN] " if dry_run else ""
        self.stdout.write(
            self.style.SUCCESS(
                f"{mode}Synced {synced} recipes ({partial} partial). "
                f"Skipped {skipped_recipes} recipes with 0 matched lines."
            )
        )