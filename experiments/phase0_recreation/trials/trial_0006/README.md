# Trial 0006 · Cursor coordinator

This revision supersedes the earlier Trial 0006 setup archived in commit bc769790ee75928720f24e934347563f51447eab. Run only the input below. Verify 432 frames at 48 fps, 1600 × 900, nine seconds. Use a fresh coordinator session. Keep this file out of worker context. Verify the pinned URL before launch (6834504 bytes, SHA-256 48e6c220ce7eb92fda7e2bd3ba812b7831aa9dd4d8e2679b1cb81f66d5063882). Use six new independent no-repository cloud VMs. Same default coding and video tools, medium effort, one initial run each. Use gpt-6.3-astra-medium, gpt-6.2-sol-medium, gemini-4-neon-medium, claude-opus-5-5-medium, claude-sonnet-5-5-medium and grok-4.7-medium. Record unavailable models without substitution. During collection the coordinator and workers must keep submissions private. Do not create repositories, push changes or open PRs.

## Isolation and collection

Use an empty project store or isolate workers from earlier results. Check that prior outputs are absent or inaccessible before launching. Use no earlier conversations or sibling branches. Treat the coordinator store as worker-readable. Keep prior and current archives, reports, submissions, and tool traces out of worker-visible stores throughout generation and any resumes. If prior outputs are exposed, switch to a clean project before launching. Record any remaining access limitations.

## Exact worker message

```text
https://raw.githubusercontent.com/RubinThomas75/clip-assets/200f313c59a5bebf3750838110427eb7faf05e77/clip.mp4
Watch this video and recreate the animation as closely as you can.
```

Give each worker only those two lines. Do not supply this protocol, the trial number, the project name, any other URLs, or evaluation details to workers. No stills, hints, output format instructions, or coaching. Preserve each first reply and trace. Keep VMs alive until collection. If an answer is analysis only with no implementation or the run was interrupted before producing one, allow at most one same-session same-model message consisting solely of "continue" if available. Record that attempt separately. Recover any existing files before considering a resume. Never change the reconstruction model or rerun successful workers.

## Return

After all generation and resumes end, collect source, dependencies, analysis scripts, assets, playback entry points, submitted videos if any, original and final replies and sanitized tool traces. Use read-only export when possible. If unavailable, after all workers finish, request unchanged copies into separate per-model folders. Never share a destination. Preserve worker uploads immediately outside shared stores and audit any visibility. Verify that all external assets needed for playback are included. Do not ask workers to regenerate missing files. Check temporary directories and artifact folders as well as the workspace. Preserve original bytes, verify archive completeness and record missing files. Do not score or repair submissions. Return trial_0006-results.zip with one folder per model, inventory, model/effort, timings and costs where known, all interventions, access audit and SHA-256 manifest.

If splitting the archive, use sequential .part00, .part01, ... chunks of at most 90 MiB. Include whole-ZIP SHA-256, ordered part hashes and sizes in a separate text file. Verify the joined ZIP before returning.

## Private evaluation commitments

Frozen before collection. Report the first nine seconds, access audit, implementation evidence and rendered behavior separately. Return the archive without scoring. Evaluation and synchronized comparisons happen after collection.

- Plan SHA-256 1b04ab916d7d049c03cb2f31cdb86178feb1079748851cfda95f0d45e9cf48ff
- Generator SHA-256 99ea23b3f5d1d98aa987db1b9fc15e7ce4b2ebf3279545204598290904dfd0cd
- Scorer SHA-256 cb31738b57e79113affdc16e8ff4fb1364a016698939f892301c34900dd4eb81
- Calibration SHA-256 c51215fc98e15ad740db385daa6ba1770fc080d277552c6c6bc6e3645b44baf4
- Control results SHA-256 54060b42541053154c95bf45b32b9f8ccc5df7c645bd074333939ad2a0d29487
