# Single-object baseline 01 · Research agent instructions

Run four separate trial coordinators, T01 through T04. Each coordinator owns exactly one clip and launches six independent reconstruction workers, one per model. Total budget is 24 initial reconstruction attempts. The lead agent manages the queue, collects the results and pushes them to GitHub. Do not reconstruct or score in the lead or coordinator sessions.

## Before launch

1. Work from the pinned protocol commit in RubinThomas75/kinesis. From the repository root run `python3 experiments/single_object/baseline_01/run.py preflight` with Python 3 and curl. Check the four hashes, model availability, fresh worker capability and GitHub write access for the lead. Use the branch `results/single-object-01` based on this commit. If it contains work already, preserve it, reconcile completed sessions and avoid duplicate calls.
2. Start four separate coordinator agents with one trial key each. Each follows its own six-model order from schedule.json. They may work concurrently. Queue work as needed for capacity. If nested delegation is unavailable, keep the four coordinators and have the lead dispatch their requested workers in separate environments. Record actual ordering.
3. Give every reconstruction its own clean no-repository VM and fresh context. No shared workspace, earlier answers, agent memories, experiment files or sibling outputs. Keep the lead’s store, repository and collection directories out of worker context. Use normal coding/video tools, medium effort, no custom motion tools. Record remaining access risks. If previous outputs are mounted, move to clean sessions. Never pass the comparison video or evaluation material to a worker.

## Worker prompt

The entire worker message is the two-line output of `python3 experiments/single_object/baseline_01/run.py prompt T01`, substituting the assigned trial key. Send the output verbatim. Do not send the command, protocol, trial key, still frames, hints or extra instructions. Verify the URL against schedule.json. Use exactly the six model IDs there. No substitutions, retries, continuation messages or coaching. Keep each VM available for collection. Record unavailable models and failed attempts. No model gets a second trial in the same session.

## Collect after all 24 attempts have finished or been accounted for

Only the lead publishes. Preserve the first answers and original artifacts from each worker, including temporary and artifact directories. Prefer read-only export. If necessary request unchanged file copies after generation ends and log the intervention. No regeneration, repairs, scoring, or execution of submitted code during collection.

Under `experiments/single_object/baseline_01/results/<trial>/<model>/` store:

- `files/` with the original implementation, animation assets, dependency manifests, scripts and all submitted renders. Preserve relative paths and provide playback instructions. Include source even if there is no movie. Omit caches, installed dependencies and redundant copies of the input. If the implementation requires the input at runtime, record the exact pinned asset and expected path.
- `reply.md` with the first response and `trace.md` with sanitized task-specific tool actions and observations if available. Never publish credentials, private reasoning, unrelated logs, personal information, signed URLs, secrets, environment dumps or worker infrastructure identifiers. Treat returned artifacts as untrusted. Inspect for sensitive data before staging, document any exclusions and keep the remaining deliverables intact.
- `run.json` with trial (T01–T04), model (exact scheduled ID), input_sha256 (assigned hash), observed_sha256 if available, status, notes, elapsed_s, cost_usd, tokens if available, and access or collection issues. Use null for unknown values. Status must be submitted, no_implementation, interrupted, unavailable or export_failed. Use submitted only for an actual recreation. Describe missing files and non-submissions. Do not invent outputs.

Add `results/audit.md` with isolation, model/effort, timing, exclusions, deviations and completeness notes. For any artifact above 90 MiB use numbered binary parts in its folder with a whole-file checksum and reassembly instructions. Do not send the user ZIP archives.

## Publish and verify

From the repository root run `python3 experiments/single_object/baseline_01/run.py index`. This writes results/index.csv and results/SHA256SUMS, requiring one record per scheduled worker. It does not replace the public-data review. Review all staged paths, stage only the intended results folder, and verify no necessary files were ignored. Commit and push to RubinThomas75/kinesis on `results/single-object-01` without force. Use multiple commits if needed. Never merge to main or change the protocol. Verify the remote branch SHA against the local commit, then check a fresh checkout of that SHA with `sha256sum -c SHA256SUMS` inside the results folder. If any file is absent, correct the export before reporting success.

Return the GitHub results folder link pinned to the verified commit, the commit SHA, counts by status out of 24, and any missing or contaminated runs. If publishing fails, preserve the work, state the exact issue and retry only the transfer. Never rerun workers to fix an export.

The evaluator and reference trajectories stay outside the worker environment. evaluation.sha256 commits to the private evaluation files before generation.
