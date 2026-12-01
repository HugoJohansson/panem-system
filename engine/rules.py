"""Skördens regler, lästa ur canon.yaml. Ingen regel hårdkodas.

Lotter för en person i åldern a:
    n(a) = grundlotter(a) + lotter_per_tessera · tesserae_per_år · tesserae-år(a)
    grundlotter(a)  = base_first + base_added · (a − min_age)
    tesserae-år(a)  = a − första_tessera_ålder + 1   (0 innan första året)
Tesserae som tagits ett år räknas redan i det årets skörd. Katniss 20, Gale 42 och
Madge 5 kräver det.
"""

from __future__ import annotations

from dataclasses import dataclass

from engine.models import CanonFile

RULE_IDS: tuple[str, ...] = (
    "reaping.min_age",
    "reaping.max_age",
    "reaping.base_entries_first_year",
    "reaping.base_entries_added_per_year",
    "reaping.separate_bowls_by_sex",
    "tessera.entries_per_tessera",
    "tessera.entries_carry_over",
    "tessera.per_family_member",
)


@dataclass(frozen=True)
class ReapingRules:
    min_age: int
    max_age: int
    base_first: int
    base_added: int
    entries_per_tessera: int

    @classmethod
    def from_canon(cls, canon: CanonFile) -> ReapingRules:
        v = {e.id: e.value for e in canon.values}
        missing = [i for i in RULE_IDS if i not in v]
        if missing:
            raise ValueError(f"canon.yaml saknar regler: {missing}")
        # Motorn stöder bara de här regelvarianterna. Om kanon säger något annat ska det
        # märkas direkt, inte ge tyst felaktiga resultat.
        for flag in ("reaping.separate_bowls_by_sex", "tessera.entries_carry_over", "tessera.per_family_member"):
            if v[flag] is not True:
                raise ValueError(f"motorn förutsätter {flag} = true, canon säger {v[flag]!r}")
        rules = cls(
            min_age=int(v["reaping.min_age"]),
            max_age=int(v["reaping.max_age"]),
            base_first=int(v["reaping.base_entries_first_year"]),
            base_added=int(v["reaping.base_entries_added_per_year"]),
            entries_per_tessera=int(v["tessera.entries_per_tessera"]),
        )
        if rules.max_age < rules.min_age:
            raise ValueError("max_age < min_age")
        return rules

    @property
    def ages(self) -> range:
        return range(self.min_age, self.max_age + 1)

    def base_entries(self, age: int) -> int:
        return self.base_first + self.base_added * (age - self.min_age)

    def tessera_years(self, age: int, first_age: int | None) -> int:
        if first_age is None or age < first_age:
            return 0
        return age - max(first_age, self.min_age) + 1

    def entries(self, age: int, tesserae_per_year: int, first_age: int | None) -> int:
        return self.base_entries(age) + self.entries_per_tessera * tesserae_per_year * self.tessera_years(age, first_age)
