# Trial 0002 · Cursor coordinator runbook

Run one independent attempt per model. Keep this document in the coordinator environment. Each worker receives only the two lines in the prompt block. The user will return the raw outputs for external scoring and later publication.

## Preflight before spending model calls

1. Check which models are available. Use the same Cursor agent mode and budget settings for every attempt. Record the actual model ID and settings. Mark unavailable models explicitly and skip substitutions.
2. Provision a fresh disposable machine or equivalently isolated sandbox for each worker. If a repository is required, use only RubinThomas75/clip-assets at commit 20382e8f160bf900aa7c90f37555ba27548734b2. Start with an empty working directory where possible. Give workers ordinary local coding, shell and video analysis tools. Preinstall the same packages for each worker, including Python, NumPy, OpenCV, FFmpeg and Node.
3. Verify isolation from the worker side before starting its chat. Check mounts, repository list, shared storage, context inheritance, connected search tools and network policy. The benchmark checkout, coordinator files, prior chats, other outputs, credentials and shared caches must be inaccessible. Allow the direct clip download and restrict worker access to other repositories, search and external sources. Keep model service connectivity available. Record the actual restrictions. A new chat, worktree or changed working directory alone is insufficient.
4. From the coordinator, verify the URL returns SHA-256 `da61f1817f957b848110b13727a8c5af05b396d9a69870065cedf9bbb430d579`. Check URL access in a disposable preflight environment. Keep downloaded preflight files outside the workers.
5. If the current Cursor session shares mounts or parent context with its subagents, use independent remote environments. If unavailable, stop before model calls and report the missing isolation capability. Never pass these instructions to a reconstruction agent.

## Exact worker prompt

```text
https://raw.githubusercontent.com/RubinThomas75/clip-assets/20382e8f160bf900aa7c90f37555ba27548734b2/clip.mp4
Watch this video and recreate the animation as closely as you can.
```

Give no hints, extracted frames, output contract, feedback or follow-up questions. Let each worker choose its own approach. Record any access failures. Preserve the first attempt, including incomplete or unexpected outputs.

## Collection

| Requested model | Return folder |
| --- | --- |
| OpenAI Astra 6.3 | openai-astra-6.3 |
| OpenAI Sol 6.2 | openai-sol-6.2 |
| Gemini 4 Neon | gemini-4-neon |
| Claude Opus 5.5 | claude-opus-5.5 |
| Claude Sonnet 5.5 | claude-sonnet-5.5 |
| Grok 4.7 | grok-4.7 |

After each worker finishes, collect its files outside all worker environments. Keep the original source, analysis scripts, rendered output and playback code under `<folder>/artifacts/`. Preserve relative paths. Include `response.md` with its final reply, and a sanitized tool activity log if available. Exclude credentials, environment dumps, dependencies and unrelated files. Record unavailable evidence as unknown.

Write `<folder>/run.json` using this template. Record actual observations and use null for unavailable measurements.

```json
{
  "requested_model": "", "actual_model": null, "status": "pending",
  "agent_mode": null, "budget": null, "elapsed_seconds": null, "cost_usd": null,
  "isolation_evidence": null, "network_policy": null, "tool_log_available": null,
  "clip_accessed": null, "download_sha256": null, "possible_exposure": null,
  "entry_point": null, "playback_behavior": null, "issues": []
}
```

Bundle the six folders and a brief run inventory into `trial_0002-results.zip`. Return privately to the user. Leave submissions unmodified and unscored. Keep results off GitHub until the analysis is complete.

## Evaluation plan for after collection

The hidden reference and evaluator live outside GitHub. SHA-256 commitments for later verification follow.

- Ground truth JSON — `12ff92660bea4277718d4b07593662d0e32cb713d976cb286e2e689eb5612dca`
- Reference states — `04eac8dcfa3dceca6dc9b3bab2f8dffc74d20ff6a1ea5346f5afbb4f677d7e3f`

Audit isolation and input access before scoring. Preserve all attempts, including cases where output format prevents mathematical scoring. Review whether the deliverable actually reconstructs the input or embeds it. Use the frozen Phase 0 evaluator on compatible outputs with minimal documented adapters. Compare velocity error, layout and completeness over the delivered interval. Treat continuation as exploratory, with player behavior recorded independently of any extrapolation of its internal equations. This is a fresh scene, so comparisons with trial 0001 are descriptive only.
