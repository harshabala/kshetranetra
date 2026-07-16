# Red Commander Plan

Return exactly one JSON object matching this contract:

```json
{{"actor":"{actor}","mlcoa":{{"summary":"...","domain":"...","risk":"low|medium|high"}},"mdcoa":{{"summary":"...","domain":"...","risk":"low|medium|high"}},"rationale":"..."}}
```

The opposing actor is `{actor}`. Current escalation rung: `{ladder_level}`.
Objectives: `{objectives_json}`. Allowed domains: `{allowed_domains_json}`.
Prior scene: `{prior_scene_json}`. Replay seed: `{seed}`.

Select only allowed domains. Keep both courses bounded, plausible, and consistent with the current rung. Do not add fields or markdown.
