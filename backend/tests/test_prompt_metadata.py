from app.services.prompt_metadata import compute_prompt_hash


def test_compute_prompt_hash_stable():
    first = compute_prompt_hash("system", "user")
    second = compute_prompt_hash("system", "user")
    assert first == second
    assert len(first) == 32


def test_compute_prompt_hash_differs_for_different_prompts():
    a = compute_prompt_hash("system-a", "user")
    b = compute_prompt_hash("system-b", "user")
    assert a != b