import math
from app.models import CyclotomicPattern

HARDCODED_PATTERNS: dict[int, list[list[int]]] = {
    3: [[0, 1, 2]],
    4: [[0, 2], [1, 3], [0, 1, 2, 3]],
    6: [[0, 3], [1, 4], [2, 5], [0, 2, 4], [1, 3, 5]],
    8: [[0, 4], [1, 5], [2, 6], [3, 7], [0, 2, 4, 6], [1, 3, 5, 7]],
    12: [[0, 6], [1, 7], [2, 8], [3, 9], [4, 10], [5, 11], [0, 4, 8], [1, 5, 9], [0, 3, 6, 9]],
    16: [
        [0, 8], [1, 9], [2, 10], [3, 11], [4, 12], [5, 13], [6, 14], [7, 15],
        [0, 4, 8, 12], [1, 5, 9, 13], [2, 6, 10, 14], [0, 2, 4, 6, 8, 10, 12, 14],
    ],
    24: [
        [0, 12], [1, 13], [2, 14], [3, 15], [4, 16], [5, 17],
        [6, 18], [7, 19], [8, 20], [9, 21], [10, 22], [11, 23],
        [0, 8, 16], [1, 9, 17], [2, 10, 18], [3, 11, 19],
        [0, 6, 12, 18], [1, 7, 13, 19], [0, 4, 8, 12, 16, 20],
    ],
}


def _exponents_to_vectors(n: int, exponents: list[int]) -> list[list[float]]:
    vectors = []
    for k in exponents:
        angle = 2 * math.pi * k / n
        vectors.append([round(math.cos(angle), 6), round(math.sin(angle), 6)])
    return vectors


def _balance_score(vectors: list[list[float]]) -> float:
    sx = sum(v[0] for v in vectors)
    sy = sum(v[1] for v in vectors)
    residual = math.sqrt(sx * sx + sy * sy)
    n = len(vectors)
    if n == 0:
        return 0.0
    return max(0.0, 1.0 - residual / n)


def get_fallback_patterns(n_root: int, max_patterns: int = 10) -> list[CyclotomicPattern]:
    exponent_sets = HARDCODED_PATTERNS.get(n_root, HARDCODED_PATTERNS[6])
    patterns = []
    for i, exps in enumerate(exponent_sets[:max_patterns]):
        vectors = _exponents_to_vectors(n_root, exps)
        bs = _balance_score(vectors)
        sx = sum(v[0] for v in vectors)
        sy = sum(v[1] for v in vectors)
        residual = math.sqrt(sx * sx + sy * sy)
        patterns.append(CyclotomicPattern(
            id=f"fallback-n{n_root}-{i}",
            nRoot=n_root,
            exponents=exps,
            vectors=vectors,
            residualAbs=round(residual, 6),
            isMinimal=len(exps) == 2,
            balanceScore=round(bs, 4),
            explanation=f"Fallback pattern N={n_root}, exponents={exps}",
        ))
    return patterns
