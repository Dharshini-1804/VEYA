import re


def normalize_location(value: str) -> str:
    return re.sub(r"[^a-z0-9]+", " ", value.casefold()).strip()


def locations_match(first: str, second: str) -> bool:
    normalized_first = normalize_location(first)
    normalized_second = normalize_location(second)
    return bool(
        normalized_first
        and normalized_second
        and (
            normalized_first == normalized_second
            or normalized_first in normalized_second
            or normalized_second in normalized_first
        )
    )
