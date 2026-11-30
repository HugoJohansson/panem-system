"""Exporterar schema/schema.json ur engine/models.py.

    python -m engine.export_schema           # skriv filen
    python -m engine.export_schema --check   # avsluta med kod 1 om filen är inaktuell

Roten är ett objekt med en egenskap per filtyp. json-schema-to-typescript genererar då
ett interface per modell i en enda körning.
"""

from __future__ import annotations

import json
import sys

from pydantic.json_schema import GenerateJsonSchema, models_json_schema

from engine.data import ROOT
from engine.models import EXPORTED_MODELS, SCHEMA_VERSION

SCHEMA_PATH = ROOT / "schema" / "schema.json"


class _NoFieldTitles(GenerateJsonSchema):
    """Utan fälttitlar skapar json-schema-to-typescript inga alias som Label1, Label2, Id2."""

    def field_title_should_be_set(self, schema) -> bool:  # noqa: ARG002
        return False


def _bare_refs(node: object) -> object:
    """Tar bort syskonnycklar till $ref, t.ex. default och description.

    Annars skapar json-schema-to-typescript dubbletter som BookRef1 och Quantity2.
    """
    if isinstance(node, dict):
        if "$ref" in node:
            return {"$ref": node["$ref"]}
        return {k: _bare_refs(v) for k, v in node.items()}
    if isinstance(node, list):
        return [_bare_refs(v) for v in node]
    return node


def build_schema() -> dict:
    keyed, defs = models_json_schema(
        [(m, "serialization") for m in EXPORTED_MODELS], title="PanemSchema", schema_generator=_NoFieldTitles
    )
    keyed, defs = _bare_refs(keyed), _bare_refs(defs)
    return {
        "$schema": "https://json-schema.org/draft/2020-12/schema",
        "title": "PanemSchema",
        "description": f"Genererad ur engine/models.py (schema_version {SCHEMA_VERSION}). Redigera inte för hand.",
        "type": "object",
        "properties": {m.__name__: keyed[(m, "serialization")] for m in EXPORTED_MODELS},
        "additionalProperties": False,
        "$defs": defs["$defs"],
    }


def render() -> str:
    return json.dumps(build_schema(), indent=2, ensure_ascii=False, sort_keys=True) + "\n"


def main(argv: list[str]) -> int:
    text = render()
    if "--check" in argv:
        current = SCHEMA_PATH.read_text(encoding="utf-8") if SCHEMA_PATH.exists() else ""
        if current != text:
            print(f"{SCHEMA_PATH.relative_to(ROOT)} är inaktuell: kör python -m engine.export_schema", file=sys.stderr)
            return 1
        return 0
    SCHEMA_PATH.parent.mkdir(exist_ok=True)
    SCHEMA_PATH.write_text(text, encoding="utf-8")
    print(f"skrev {SCHEMA_PATH.relative_to(ROOT)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
