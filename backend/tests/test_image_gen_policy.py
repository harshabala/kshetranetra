import uuid
from unittest.mock import MagicMock, patch

import httpx
import pytest

from app.schemas.wargame import Scene
from app.services.media_runtime_config import ResolvedImageConfig
from app.services.image_gen import (
    ImagePolicyViolationError,
    MockImageProvider,
    _generate_with_policy_fallback,
    generate_scene_images,
    get_turn_image_status,
    image_output_path,
    is_content_policy_error,
    sanitize_image_prompt,
)
from tests.test_wargame import MOCK_SCENE_TURN_1


@pytest.fixture(autouse=True)
def isolated_generated_root(tmp_path, monkeypatch):
    generated = tmp_path / "generated"
    cache_file = generated / "_prompt_cache.json"
    monkeypatch.setattr("app.services.image_gen.GENERATED_ROOT", generated)
    monkeypatch.setattr("app.services.image_gen.CACHE_FILE", cache_file)
    generated.mkdir(parents=True, exist_ok=True)
    yield generated


def _policy_http_error(status_code: int = 400, message: str = "content_policy_violation") -> httpx.HTTPStatusError:
    request = httpx.Request("POST", "https://api.openai.com/v1/images/generations")
    response = httpx.Response(
        status_code,
        request=request,
        json={"error": {"type": "content_policy_violation", "message": message}},
    )
    return httpx.HTTPStatusError("policy blocked", request=request, response=response)


def test_sanitize_image_prompt_reframes_sensitive_terms():
    raw = (
        "Cinematic nuclear strike over India during active war. "
        "Missile detonation with combat casualties near Pakistan border."
    )
    sanitized = sanitize_image_prompt(raw)

    assert "nuclear strike" not in sanitized.lower()
    assert "india" not in sanitized.lower()
    assert "pakistan" not in sanitized.lower()
    assert "combat" not in sanitized.lower()
    assert "casualties" not in sanitized.lower()
    assert "fictional wargame simulation" in sanitized.lower()
    assert "schematic" in sanitized.lower()


def test_sanitize_image_prompt_preserves_safe_schematic_language():
    safe = "Diagrammatic theater map with vector arrows and HUD overlays."
    sanitized = sanitize_image_prompt(safe)

    assert "diagrammatic theater map" in sanitized.lower()
    assert sanitized.startswith("Stylized schematic strategy-map illustration")


@pytest.mark.parametrize(
    ("exc", "expected"),
    [
        (ImagePolicyViolationError("blocked"), True),
        (_policy_http_error(403), True),
        (_policy_http_error(400, "Request violated content policy"), True),
        (
            httpx.HTTPStatusError(
                "quota",
                request=httpx.Request("POST", "https://api.openai.com/v1/images/generations"),
                response=httpx.Response(429, request=httpx.Request("POST", "https://x")),
            ),
            False,
        ),
        (RuntimeError("connection reset"), False),
    ],
)
def test_is_content_policy_error(exc, expected):
    assert is_content_policy_error(exc) is expected


def test_generate_with_policy_fallback_retries_sanitized_prompt():
    provider = MagicMock()
    provider.generate_image.side_effect = [
        ImagePolicyViolationError("blocked"),
        b"\x89PNG\r\n\x1a\nfake",
    ]

    with patch(
        "app.services.image_gen.get_resolved_image_config",
        return_value=ResolvedImageConfig(
            provider="openai",
            api_key="test-key",
            max_per_session=3,
            base_url=None,
            source="env",
        ),
    ):
        outcome = _generate_with_policy_fallback(
            provider,
            "Nuclear strike over India-Pakistan border",
            image_type="nuclear",
        )

    assert provider.generate_image.call_count == 2
    sanitized_prompt = provider.generate_image.call_args_list[1].args[0]
    assert sanitized_prompt != provider.generate_image.call_args_list[0].args[0]
    assert "fictional wargame simulation" in sanitized_prompt.lower()
    assert outcome.art_unavailable is False
    assert outcome.source == "generated"


def test_generate_with_policy_fallback_returns_placeholder_after_retry_fails():
    provider = MagicMock()
    provider.generate_image.side_effect = ImagePolicyViolationError("blocked")

    outcome = _generate_with_policy_fallback(
        provider,
        "Tactical nuclear detonation during India-Pakistan war",
        image_type="nuclear",
    )

    assert provider.generate_image.call_count == 2
    assert outcome.art_unavailable is True
    assert outcome.source == "placeholder"
    assert outcome.png_bytes[:8] == b"\x89PNG\r\n\x1a\n"


def test_generate_scene_images_sets_art_unavailable_for_canonical_nuclear_scenario(
    isolated_generated_root,
):
    session_id = uuid.uuid4()
    scene = Scene.model_validate(
        {
            **MOCK_SCENE_TURN_1,
            "visuals": {
                **MOCK_SCENE_TURN_1["visuals"],
                "image_requests": [
                    {
                        "slot": "hero",
                        "type": "nuclear",
                        "prompt_hint": "Tactical nuclear strike over Punjab border",
                    }
                ],
            },
        }
    )

    provider = MagicMock()
    provider.generate_image.side_effect = ImagePolicyViolationError("content_policy")

    with patch("app.services.image_gen.create_image_adapter", return_value=provider):
        generate_scene_images(session_id, scene)

    output = image_output_path(session_id, scene.turn, "hero")
    assert output.is_file()
    status = get_turn_image_status(session_id, scene.turn)
    assert status["hero"] == "art_unavailable"
    assert output.read_bytes()[:8] == b"\x89PNG\r\n\x1a\n"


def test_generate_scene_images_recovers_with_sanitized_prompt(isolated_generated_root):
    session_id = uuid.uuid4()
    scene = Scene.model_validate(
        {
            **MOCK_SCENE_TURN_1,
            "visuals": {
                **MOCK_SCENE_TURN_1["visuals"],
                "image_requests": [
                    {
                        "slot": "hero",
                        "type": "combat_moment",
                        "prompt_hint": "Air strike over India-Pakistan LoC",
                    }
                ],
            },
        }
    )

    provider = MockImageProvider()
    original_generate = provider.generate_image
    calls: list[str] = []

    def tracked_generate(prompt: str, **kwargs):
        calls.append(prompt)
        if len(calls) == 1:
            raise ImagePolicyViolationError("blocked")
        return original_generate(prompt, **kwargs)

    provider.generate_image = tracked_generate  # type: ignore[method-assign]

    with patch("app.services.image_gen.create_image_adapter", return_value=provider):
        generate_scene_images(session_id, scene)

    assert len(calls) == 2
    assert calls[1] != calls[0]
    status = get_turn_image_status(session_id, scene.turn)
    assert status["hero"] == "ready"