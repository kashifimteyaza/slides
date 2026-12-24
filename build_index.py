#!/usr/bin/env python3

import json
import re
from pathlib import Path


BASE_DIR = Path(__file__).resolve().parent
SLIDES_DIR = BASE_DIR / "slides"
OUTPUT_FILE = BASE_DIR / "slides_index.json"


def natural_key(value):
    return [int(part) if part.isdigit() else part.lower()
            for part in re.split(r"(\d+)", value)]


def build_index():
    decks = []
    if SLIDES_DIR.is_dir():
        deck_dirs = sorted(
            (path for path in SLIDES_DIR.iterdir() if path.is_dir()),
            key=lambda path: natural_key(path.name),
        )
        for deck_dir in deck_dirs:
            png_files = sorted(
                (path for path in deck_dir.iterdir()
                 if path.is_file() and path.suffix.lower() == ".png"),
                key=lambda path: natural_key(path.name),
            )
            if not png_files:
                continue

            decks.append({
                "deck_id": deck_dir.name,
                "name": f"Deck {deck_dir.name}",
                "slides": [
                    (Path("slides") / deck_dir.name / png.name).as_posix()
                    for png in png_files
                ],
            })

    OUTPUT_FILE.write_text(
        json.dumps({"decks": decks}, indent=2) + "\n",
        encoding="utf-8",
    )


if __name__ == "__main__":
    build_index()
