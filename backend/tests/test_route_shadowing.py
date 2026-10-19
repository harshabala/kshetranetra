"""No endpoint may be unreachable because an earlier `/{param}` route matches it.

Starlette matches routes in declaration order, so `GET /missiles/{name}`
declared before `GET /missiles/nuclear-capable` silently turns the latter
into a 404 lookup for a missile called "nuclear-capable".
"""

import re

from app.main import app


def _flatten(routes, prefix=""):
    for route in routes:
        # FastAPI wraps include_router() targets; their paths keep the
        # router's own prefix, which is all the comparison below needs.
        inner = getattr(route, "original_router", None) or getattr(route, "router", None)
        if inner is not None and hasattr(inner, "routes"):
            yield from _flatten(inner.routes, prefix)
        elif getattr(route, "methods", None):
            yield prefix + route.path, set(route.methods)


def _regex(path: str) -> re.Pattern:
    return re.compile(
        "^" + re.sub(r"\{[^}:]+(:path)?\}", lambda m: ".+" if m.group(1) else "[^/]+", path) + "$"
    )


def test_no_route_is_shadowed_by_an_earlier_parameterised_route():
    routes = list(_flatten(app.routes))
    assert len(routes) > 100
    shadowed = []
    for i, (path, methods) in enumerate(routes):
        for earlier, earlier_methods in routes[:i]:
            if "{" not in earlier or not methods & earlier_methods:
                continue
            if _regex(earlier).pattern == _regex(path).pattern:
                continue
            if _regex(earlier).match(path):
                shadowed.append(f"{sorted(methods & earlier_methods)} {path} (by {earlier})")
    assert not shadowed, "\n".join(shadowed)
