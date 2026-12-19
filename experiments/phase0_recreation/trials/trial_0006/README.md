# Trial 0006 · Cursor coordinator

Use a fresh coordinator session. Keep this file out of worker context. Verify the pinned URL before launch (1927178 bytes, SHA-256 95242b399c369dc7235ca9960210bad38c25315585043b442a25e972a7bd9b66). Use six new independent no-repository cloud VMs. Same default coding and video tools, medium effort, one initial run each. Use gpt-6.3-astra-medium, gpt-6.2-sol-medium, gemini-4-neon-medium, claude-opus-5-5-medium, claude-sonnet-5-5-medium and grok-4.7-medium. Record unavailable models without substitution. During collection the coordinator and workers must keep submissions private. Do not create repositories, push changes or open PRs.

## Isolation and collection

Use an empty project store or isolate workers from earlier results. Check that prior outputs are absent or inaccessible before launching. Use no earlier conversations or sibling branches. Treat the coordinator store as worker-readable. Keep prior and current archives, reports, submissions, and tool traces out of worker-visible stores throughout generation and any resumes. If prior outputs are exposed, switch to a clean project before launching. Record any remaining access limitations.

## Exact worker message

```text
https://raw.githubusercontent.com/RubinThomas75/clip-assets/789f253b417b29848e406ad96fa221b5ec345741/clip.mp4
Watch this video and recreate the animation as closely as you can.
```

Give each worker only those two lines. No stills, hints, output format instructions, or coaching. Preserve each first reply and trace. Keep VMs alive until collection. If an answer is analysis only with no implementation or the run was interrupted before producing one, allow at most one same-session same-model message consisting solely of "continue" if available. Record that attempt separately. Recover any existing files before considering a resume. Never change the reconstruction model or rerun successful workers.

## Return

After all generation and resumes end, collect source, dependencies, analysis scripts, assets, playback entry points, submitted videos if any, original and final replies and sanitized tool traces. Use read-only export when possible. If unavailable, after all workers finish, request unchanged copies into separate per-model folders. Never share a destination. Preserve worker uploads immediately outside shared stores and audit any visibility. Verify that all external assets needed for playback are included. Do not ask workers to regenerate missing files. Check temporary directories and artifact folders as well as the workspace. Preserve original bytes, verify archive completeness and record missing files. Do not score or repair submissions. Return trial_0006-results.zip with one folder per model, inventory, model/effort, timings and costs where known, all interventions, access audit and SHA-256 manifest.

## Private evaluation commitments

SHA-256 digests frozen before collection. Evaluate the delivered five seconds, report implementation and visual checks separately, and produce synchronized comparisons after collection.

- PLAN.md 5d133a22de70ab7470d34390828da81f46a8cae454bf7af44c959fd10d70a520
- Generator ee12342b8801d6b2f15443854a89d160994561fabbc30ed461b99e9946947791
- score.py 81a4656f7cacf3dc884317f361bc578b413d5496df9cf22cc9756441ad7b04d5
- reference.npz 7df17836cec9429a0c58cf647a6963a4caa8236faf230b673fc7326436b9338a
- checks.json 99cf2e3ac010fe67001848564496c7ca77cdfc55e2ab385815daab4d75debc79
