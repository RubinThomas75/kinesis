# kinesis

A suite of AI video-understanding tools and controlled motion experiments investigating whether video agents can accurately infer physical motion from video — and distinguish **unsampled evidence**, **inaccurate tool measurements**, and **physically unresolvable ambiguity**.

## Research Documents

- **Phase 0 Baseline (active):** [`docs/baseline-experiments.md`](docs/baseline-experiments.md) — Blind executable motion recreation from video alone (Agent A generator -> Agent B multi-model reconstructor -> independent frozen scorer & 7 s synchronized replay).
- **Broader Research Agenda:** [`docs/research-agenda.md`](docs/research-agenda.md) — Literature map (2024–2026), frozen-schedule ablations, 3-ledger budget accounting, and follow-up experiments (aliasing, transient reversals + flashes, crossing streams / tool reliability, perspective depth parallax).

## Quickstart

Requires Python 3.12+, Node.js 22+, and `ffmpeg`.

```bash
pip install -r requirements.txt
pytest tests/
```
