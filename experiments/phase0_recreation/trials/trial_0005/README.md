# Trial 0005 · Cursor coordinator

Use a fresh coordinator session. Keep this file out of worker context. Verify the pinned URL before launch (6943160 bytes, SHA-256 2ae174ca6b1dec4cbc9060f1aab88329813f502f8b31b94db3d0988a3a62a49f). Use six new independent no-repository cloud VMs. Same default coding and video tools, medium effort, one initial run each. Use gpt-6.3-astra-medium, gpt-6.2-sol-medium, gemini-4-neon-medium, claude-opus-5-5-medium, claude-sonnet-5-5-medium and grok-4.7-medium. Record unavailable models without substitution. During collection the coordinator and workers must keep submissions private. Do not create repositories, push changes or open PRs.

## Isolation and collection

Use an empty project store or isolate workers from earlier results. Check that prior outputs are absent or inaccessible before launching. Use no earlier conversations or sibling branches. Treat the coordinator store as worker-readable. Keep prior and current archives, reports, submissions, and tool traces out of worker-visible stores throughout generation and any resumes. If prior outputs are exposed, switch to a clean project before launching. Record any remaining access limitations.

## Exact worker message

```text
https://raw.githubusercontent.com/RubinThomas75/clip-assets/688a62669c4a20ad907036a05422bb4a1899b2d8/clip.mp4
Watch this video and recreate the animation as closely as you can.
```

Give each worker only those two lines. No stills, hints, output format instructions, or coaching. Preserve each first reply and trace. Keep VMs alive until collection. If an answer is analysis only with no implementation or the run was interrupted before producing one, allow at most one same-session same-model message consisting solely of "continue" if available. Record that attempt separately. Recover any existing files before considering a resume. Never change the reconstruction model or rerun successful workers.

## Return

After all generation and resumes end, collect source, dependencies, analysis scripts, assets, playback entry points, submitted videos if any, original and final replies and sanitized tool traces. Use read-only export. Check temporary directories and artifact folders as well as the workspace. Preserve original bytes, verify archive completeness and record missing files. Do not score or repair submissions. Return trial_0005-results.zip with one folder per model, inventory, model/effort, timings and costs where known, all interventions, access audit and SHA-256 manifest.

## Private evaluation commitments

SHA-256 digests frozen before collection. Evaluate the delivered five seconds, report implementation and visual checks separately, and produce synchronized comparisons after collection.

- trial.py 69fdc4dbb7ef67aa78ba00c306bb3585a5a93bf5f4f96ecb5cede5441d226772
- reference.npz 2eff4b1668a58f8957398644c2e00d5aa2edbc02810e4a101347b4ec2bef9cc6
- check.py dc4ee600870861b2807c597ca978df20789ac0afaf9bc9494dc5b08a92939c89
- PLAN.md 1143ab2569efddc361988e5916b334bc4b44bcf60a51a400992cbaef28886fee
- controls.json 3886a7ec90d1e3e031b89d4154ae6d6900076afa689d79cf015de93366cf164a
