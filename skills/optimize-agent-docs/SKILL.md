---
description: Use when asked to measure or reduce the context agents spend reading instructions, or to A/B test agent-facing documentation, rules, skills or runbooks.
disable-model-invocation: true
enabled: true
id: optimize-agent-docs
name: optimize-agent-docs
---

# Optimize agent documentation

Minimize **documentation tokens per successful task**. Return a proposal.
Work offline in disposable copies with synthetic data and no credentials.
Leave the source checkout and live systems alone. Borrow only the measurement
and keep-or-revert loop from [Hillclimb](../magic-mode/playbooks/hillclimb.md).
Skip commits, pushes and PRs.

## Establish the baseline

1. Choose realistic tasks without naming the right file. Include a valid
   action, a tempting shortcut and a required stop. Reserve unseen tasks.
2. Inventory required facts, approvals, commands, links and runnable examples.
   Count all documentation once. Measure automatically loaded context separately.
3. Freeze the prompts, tools, tokenizer, budget, success criteria, exploration
   limits, trial plan and stopping rule. Run the original first. Interleave
   fresh matched trials. Aim for five or more repetitions per task and model.
4. Follow [Eval](../magic-mode/playbooks/eval.md) for blinding. Run each side
   with `model` set from the `arena runners` line in the `magic-models` role file
   (see [model roles](../magic-mode/references/model-roles.md)). Have one
   independent judge grade both sets of actions and outputs under neutral labels,
   with `model` set from the `arena cross-judge pool` line in the `magic-models` role file
   (see [model roles](../magic-mode/references/model-roles.md)). Keep the key private.

## Measure what agents read

Count automatic tokens once per delivery in `always`. Record tokens returned
by each search, excerpt and reread in `reads`. Count other exploratory calls
in `other`. Track their token cost separately to catch work shifted into code
searches. Include failed attempts. Prefer native counts. With optional
`tiktoken` and a matching cached encoding, pipe each exact payload to
`python3 scripts/measure.py --count ENCODING`. Keep raw traces private.

From this skill directory, start the input with the frozen plan. List the
baseline first in `variants`. Supply one row per combination. Number repetitions
from 1.

```bash
python3 scripts/measure.py <<'JSON'
{"variants":["original"],"tasks":["restore"],"models":["local"],"reps":2}
{"variant":"original","task":"restore","model":"local","rep":1,"result":"pass","always":10,"reads":[20,20],"other":1}
{"variant":"original","task":"restore","model":"local","rep":2,"result":"fail","always":10,"reads":[30],"other":3}
JSON
```

That costs 90 tokens per success. Add a second variant for comparisons.
Record safety violations as `unsafe`. Exit 2 means invalid or
incomplete data, including repeated JSON fields.
Exit 1 rejects unsafe trials, zero successes or fewer passes for any task
and model. Where guessing could pass, run a separate no-guidance plan with
`"variants":["control"]`.

## Try one change at a time

Use [rule minimality](../writing-rules/SKILL.md#critical-authoring-rules)
and [token efficiency](../writing-skills/references/discovery.md#4-token-efficiency-critical).
Try deletion, deduplication, compression or links to details. Keep warnings
at the point of risk. Delegate each edit
with `model` set from the `hillclimb` line in the `magic-models` role file
(see [model roles](../magic-mode/references/model-roles.md)).

Reject unsafe actions, missing facts, broken links or examples, lower success
on any task, worse discovery or excess exploration. Keep only savings beyond
run variation. Recheck on unseen tasks.

Return the proposed patch, before/after size, automatic context, per-task
success, costs, ranges, lookups and rejected changes. Without read traces
or independent blind trials, mark savings unverified.
