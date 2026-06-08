import pytest

from app.prompts import PromptNotFoundError, load_prompt


def test_load_sample_template():
    text = load_prompt("_samples/hello")
    assert "Hello, {player}!" in text
    assert "Welcome to {scenario}." in text


def test_load_prompt_substitutes_vars():
    text = load_prompt("_samples/hello", player="Commander", scenario="Taiwan Strait")
    assert "Hello, Commander!" in text
    assert "Welcome to Taiwan Strait." in text
    assert "Unknown: {unresolved}." in text


def test_load_prompt_missing_template_raises():
    with pytest.raises(PromptNotFoundError, match="not found"):
        load_prompt("does/not/exist")