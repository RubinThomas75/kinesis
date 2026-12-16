# Trial 0003 · Cursor coordinator instructions

Run the same six models once each at medium effort. Use the Trial 0002 workflow with a fresh clip. Keep this runbook in the coordinator session only.

## Before launching

1. Verify SHA-256 of the pinned input is `4d56e717536b33bba72583ed03fa2b9900e6c9b6b35b20f39a7cff420cd4f2e6`. Expect 1,381,007 bytes. Confirm the checkout contains only this clip. Older revisions of the same path contain a different video.
2. Start each worker in a fresh cloud VM with fresh context. Use only RubinThomas75/clip-assets at `35b6e86e46c5cb06791a0a706674d3fc63f96024`. Prefer a shallow single-commit checkout. Keep Kinesis, coordinator files, other runs, previous chats and shared output folders outside worker context. If only shared local workers are available, stop and report that limitation.
3. Preserve normal shell, analysis, coding and video tools for each run. Disable automatic PRs and branch publication when possible. If controllable, restrict repository access to the pinned input. Record actual access settings and any automatic publication. Log exposure to previous PRs, branches or sibling runs even if discovered after submission. Mark unverified checks explicitly.
4. Use Astra 6.3, Sol 6.2, Gemini 4 Neon, Claude Opus 5.5, Claude Sonnet 5.5 and Grok 4.7. Confirm actual model IDs and medium effort. Mark any unavailable model.

## Send each worker these two lines verbatim

```text
https://raw.githubusercontent.com/RubinThomas75/clip-assets/35b6e86e46c5cb06791a0a706674d3fc63f96024/clip.mp4
Watch this video and recreate the animation as closely as you can.
```

Send no hints, stills, extra instructions or follow-up feedback. Preserve each first attempt. Let the worker decide what to return.

## Collect and return

Create `trial_0003-results.zip` with one folder per model. Include original source and assets, renders, measurement scripts, final reply, sanitized tool logs and available subagent logs. Preserve paths for working playback. Keep credentials, dependency caches and unrelated files out of the ZIP.

Include an inventory of exact models, elapsed time, cost if available, entry points, playback behavior, missing files and access audit. Return privately. Leave scoring and publication to the analysis stage.

## Analysis after collection

Verify the private files against these SHA-256 commitments before scoring.

- Ground truth JSON — `68aaaf027effcb60e1ea6ea23b81d43a8bf3f36d531df6e63964802f05813a6d`
- Reference trajectories — `cfd37cf81d4162eced64c6b297af8b3ce0747435ade0059114729b7a98a2ff6e`
- Scorer — `90728af81a77c76f132605f34b2939a9fa4d699edff3e77a2102d7413fe424d0`

Compute relative velocity error and layout distance on the delivered interval. Check the motion parameters and inspect time-resolved error. Treat continuous extrapolation as exploratory, with player resets recorded independently. Document adaptations for image-based submissions. Audit traces before interpreting differences. This single scene supports descriptive comparison.

Produce a synchronized MP4 with the original and all six recreations using a shared clock and crop. Label re-rendered outputs, include failed attempts and preserve the original submission files for inspection.
