# Single-object baseline 01 audit

Protocol commit: `660b496993b569d035f9e9d0d1cb4121b9a5968a`.
Results branch: `results/single-object-01`.
Lead published these records. Submissions were not scored.

## Isolation

Four trial coordinators were launched, one per clip. Nested worker launch from those coordinators was unavailable, so the lead dispatched all 24 reconstruction workers onto fresh no-repository Ubuntu VMs. Each worker received only the two-line prompt from `run.py prompt <trial>`. No retries, continuation messages, or coaching were sent during generation. Several workers asked for a repository URL; those requests were not answered.

Access risks that remained: some workers wrote deliverables into the lead store during generation. Those files were snapshotted immediately. Worker stores and sibling outputs were otherwise kept out of each reconstruction context. The private evaluation files were not given to workers.

## Models and effort

Scheduled model IDs were used at medium effort: `claude-opus-5-5-medium`, `claude-sonnet-5-5-medium`, `gemini-4-neon-medium`, `gpt-6.2-sol-medium`, `gpt-6.3-astra-medium`, `grok-4.7-medium`. No substitutions.

## Timing and cost

Worker launch was recorded at 2026-12-20T07:21:28Z (02:21 AM ET). Exact elapsed seconds, token counts, and dollar costs were not available from worker metadata, so those fields are null.

## Collection

All 24 reconstruction turns finished before collection. Read-only export of no-repository worker VMs was unavailable, so the lead requested unchanged file copies after generation ended. That intervention is logged. Original replies and sanitized generation traces were taken from worker transcripts. Canvas sources that existed only as canvas exports were preserved from the generation-time canvas files.

## Exclusions

Comparison renders that embed the input clip were omitted: side-by-side videos, compare videos/images, and source-versus-recreation stills. Input clips, caches, installed dependencies, ZIP archives, credentials, canvas metadata, and infrastructure identifiers were not published. Canvas URLs, agent IDs, and store IDs were redacted from replies, traces, and any copied notes that contained them.

## Completeness

24 of 24 runs have status `submitted`. No run was marked unavailable, interrupted, or no_implementation. No file exceeded 90 MiB.
