from app.fallback_patterns import get_fallback_patterns
from app.models import CyclotomicPattern


def generate_cyclotomic_patterns(n_root: int, max_patterns: int = 10) -> list[CyclotomicPattern]:
    return get_fallback_patterns(n_root, max_patterns)
