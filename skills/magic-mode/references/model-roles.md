# Model roles

The kit pins no models. magic skills never name a model. They name a **role**, and the role resolves to a model when the subagent is spawned:

1. Take the role's line in the consumer's `magic-models` role file, or the role's default tier below when it has no line. The file is an always-applied rule, so look for its lines in your context first. Only when they are not there, read the file at the path given under [The role file](#the-role-file).
2. If that value is a tier name, take the tier's own line in the role file, then the matching preset in `~/.agents/models.json`, which the kit's installer writes.
3. If a tier has no value there, or the value is `inherit-parent` or `auto`, omit the model field. The subagent runs on the parent chat's model. For an undefined tier, say so in the reply and point to `/setup-magic`.

Never pass a tier name to the harness as a model, and never guess which model a tier means. The [harness adapter](harness-adapter.md) says how each harness takes a model for a subagent.

Where the harness exposes no model field for subagents, every role runs on the parent chat's model. Say so in the reply when a skill expected a diverse panel.

## Roles

| Role | Who uses it | Default tier |
| --- | --- | --- |
| `feature, refactoring` | The Feature and Refactoring playbooks' code delegates. | `main` |
| `bug-fix` | The Bug fix playbook's code delegate. | `main` |
| `perf-issue` | The Perf issue playbook's code delegate. | `main` |
| `hillclimb` | The Hillclimb playbook's code delegate. | `main` |
| `hardest tasks` | Cross-cutting design, gnarly concurrency, subtle algorithms, and precisely specified long step sequences. | `deep` |
| `judgment and prose` | Replies, docs, reviews of intent, synthesis. | `deep` |
| `how explorer` | The **how** skill's explorers. | `main` |
| `how explainer` | The **how** skill's explainer. | `deep` |
| `why investigators` | The **why** skill's investigators. | `main` |
| `why synthesizer` | The **why** skill's synthesizer. | `deep` |
| `reflect tooling` | The **reflect** skill's tooling reviewer. | `main` |
| `reflect judgment, divergent, synthesizer` | The **reflect** skill's judgment and divergent reviewers and its synthesizer. | `deep` |
| `bulk reading` | Lookups, transcript and log mining, and watching for an event. | `main` |
| `investigation` | Tracing or reconciling how something works across several files or sources. | `main` |
| `mechanical edits` | Small code changes whose spec is already complete. | `fast` |
| `swarm workers` | Every **swarm** worker, and the verification lanes other playbooks run through it. | `main` |
| `arena runners` | The **arena** skill's candidates. A panel. | `deep, main` |
| `arena cross-judge pool` | The **arena** skill's cross-judge. One seat is chosen from the pool, preferring a family different from the parent chat's. | `deep, main` |
| `architect runners` | The **architect** skill's runners, in place of `arena runners`. A panel. | `deep, main` |
| `interrogate reviewers` | The **interrogate** skill's reviewers. A panel. | `deep, main` |

A panel role's value is a list. One subagent runs per entry, alias entries included, so the list length sets the fan-out.

## By kind of work

When a skill or playbook does not name a role for a spawn, pick one here and set `model` from its line.

| Kind of work | Role |
| --- | --- |
| Lookup, transcript or log mining, event watching | `bulk reading` |
| Tracing or reconciling across files or sources | `investigation` |
| Small edit with a complete spec | `mechanical edits` |
| Feature or refactor code | `feature, refactoring` |
| Bug-fix code | `bug-fix` |
| Performance-fix code | `perf-issue` |
| One attempt at moving a metric | `hillclimb` |
| Cross-cutting design, concurrency, subtle algorithms | `hardest tasks` |
| Planning, triage, review of intent, prose, synthesis | `judgment and prose` |
| Verifying, running, or gathering evidence | `swarm workers` |
| A second opinion from another model family | `arena cross-judge pool` |

## Upstream model names

A skill ported from upstream may still write a Cursor model slug. If a skill names one, read it as a tier: `claude-opus-5-5-xhigh` is the `deep` tier, `grok-4.7-xhigh-fast` is the `main` tier, and the `magic-models.mdc` rule is the role file below.

## Reasoning level and speed

Where the harness exposes a reasoning-effort setting, the ladder is `max` > `xhigh` > `high` > `medium` > `low`. The role file's `# budget` line sets every role's starting level. The default budget is `large`, which is `xhigh`. Before each spawn, start from the role's level, raise it one step for the hardest or subtlest work, lower it one step for judgment and two or more for routine work. Where the harness exposes a fast speed variant, use it only when the job is urgent (CI or trunk is red, or a person is blocked on the result right now). Verification stays at its role's configured level and speed. Where the harness exposes neither setting, ignore this section.

## The role file

`/setup-magic` writes the role file. It lives at `~/.claude/rules/magic-models.md` in Claude Code, `~/.cursor/rules/magic-models.mdc` in Cursor, and `~/.agents/rules/magic-models.md` in every other harness. This example shows its shape, not the consumer's choices:

```text
# magic model configuration. These lines are the user's explicit model choices. One line per role. Delete a role's line to fall back to its default tier.
# `inherit-parent` or `auto` as a value: the role runs on the parent chat model (omit the model field).
# budget: large (xhigh)
fast: <model>
main: <model>
deep: <model>
feature, refactoring: main
judgment and prose: deep
arena runners: deep, <a model from another family>
swarm workers: main
```

The `fast`, `main`, and `deep` lines define the tiers. A tier line takes a model identifier, `inherit-parent`, or `auto`, never another tier name. Changing one changes every role on that tier.

A role's value is one of:

- A tier name, `fast`, `main`, or `deep`.
- A model identifier the harness accepts for a subagent, exactly as the harness spells it.
- `inherit-parent` or `auto`. The role runs on the parent chat's model. Omit the model field.

A role with no line keeps its default tier. A line that names neither a tier nor a role in the table is from a retired role; ignore it.

## Diversity

A family is one provider's line of models, so a large and a small model from one provider are the same family. A panel is diverse only when its seats resolve to different families. When the consumer's `deep` and `main` tiers are the same family, pin one seat of each panel to another family in the role file, or accept a same-family panel and say so in the reply. Agreement between two models of one family is weaker evidence than agreement across families.

## Fallback

When the harness rejects the resolved model, follow the calling skill's own fallback if it has one. Otherwise try these in order, skip any model already rejected, and say which one you used:

1. The closest valid model of the same family, when the harness's error lists its valid models.
2. The role's default tier.
3. No model field, so the subagent runs on the parent chat's model.

Do not try other guesses. Never treat `inherit-parent` or `auto` as a rejected model.
