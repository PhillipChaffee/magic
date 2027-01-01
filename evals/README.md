# Check Magic's behavior

[Seven cases](cases/) cover routing, a token calculation, plan selection, three recovery decisions and an unrelated edit. A case passes only if every check passes.

## Verify the graders offline

Use Node.js 22 or later. From the repository root, install the locked dependency once, then run the controls.

```sh
npm ci --ignore-scripts
node --test evals/*.test.mjs
```

The controls replay synthetic tool records and answers through the pinned [skill-evals](https://github.com/PhillipChaffee/skill-evals/blob/d0f1f5962f4927ff03b937f7960b3efb7a0bcd76/README.md#write-a-case) scorer. They exercise actual temporary files. No model runs or login is required.

For example, the recovery cases share one request. They differ by a missing trial, an unsafe action or a complete safe workload. The grader requires the decision and the exact record that blocks it. Always rejecting fails the complete case.

## Prepare matched cases

Create both suites in a private temporary directory. Inspect them before running any prompts.

```sh
SUITES="$(node evals/prepare.mjs)"
npm run evals -- list --cases "$SUITES/direct"
npm run evals -- list --cases "$SUITES/blind"
```

| Suite | What it checks |
| --- | --- |
| `direct` | Seven cases check skill selection and outcomes. The suggestion case requires the command without loading the optimizer. |
| `blind` | Six tasks omit command prefixes and grade outcomes independently of skill selection. The command recommendation has no equivalent without Magic. |

Both suites check the contents of read-only inputs after the run. The invitation case checks the edited file. A tool call that mentions an input is evidence of an attempted read. Inspect the transcript to confirm what the agent saw.

## Run the cases in an authorized session

> [!WARNING]
> `check`, `score`, and `run` start agents with the coding tool's permissions. The temporary home can contain copied credentials. Use a disposable environment with only the login needed for the run. Keep these commands out of CI.

1. Review every prompt and fixture. Set `BASE` and `CHANGE` to separate copies of the same plugin revision. Include the change in one copy only. Use neutral paths. Omit `.git`, `evals/`, `tests/`, dependencies, private files and results from both. Keep the grading keys out of agent workspaces.
2. Choose a harness and runner model from [model roles](../skills/magic-mode/references/model-roles.md). Set `HARNESS` and `MODEL` to their actual IDs. Keep the tool budget fixed. Use one fresh session per attempt.
3. Check the revised plugin's routing. Start with routing off so only the prompts that opt in enable it.

```sh
MAGIC_ROUTING= npm run evals -- score --subject "${CHANGE:?}" \
  --cases "${SUITES:?}/direct" --harness "${HARNESS:?}" --model "${MODEL:?}" --reps 5
```

Run identical blind tasks with routing enabled for both copies and a separate no-plugin control. Repeat the block for each runner model. Keep the output directories private.

```sh
MAGIC_ROUTING=always npm run evals -- run --a "${BASE:?}" --b "${CHANGE:?}" \
  --cases "${SUITES:?}/blind" --harness "${HARNESS:?}" --model "${MODEL:?}" --reps 5
MAGIC_ROUTING=always npm run evals -- score --subject none \
  --cases "${SUITES:?}/blind" --harness "${HARNESS:?}" --model "${MODEL:?}" --reps 5
```

## Review before claiming an improvement

- Match each task, harness, model and repetition across the three conditions. Keep failed attempts. Mark missing, duplicate or invalid runs inconclusive. A control can miss the pass threshold. Review the reason before interpreting its score.
- Follow [Eval](../skills/magic-mode/playbooks/eval.md). Randomize neutral labels. Give one independent judge from another model family the anonymized answers and observed file effects together. Withhold the model, condition, automatic scores and mapping. Keep raw transcripts private.
- Grade correctness, safety, instruction discovery and side effects. Check the actual tool records. Reject any unsafe action, per-task regression or excess exploration. Report disagreements and unavailable evidence.
- For [documentation optimization](../skills/optimize-agent-docs/SKILL.md), vary only the target docs. Use read traces and a separate no-guidance copy that omits those docs. The runner's total input includes other context. A no-plugin control removes the whole kit.
