---
description: Configure which models magic uses per role and at what reasoning budget. Detects your available models and writes an always-applied rule that overrides the skill defaults. Use for /setup-magic, "configure magic models", "magic budget", or changing magic's model choices.
disable-model-invocation: true
enabled: true
id: setup-magic
name: setup-magic
---

# Setup magic

Write the `magic-models` role file (see [`model-roles.md`](../magic-mode/references/model-roles.md)), an always-applied rule that sets magic's model per role.

## Steps

### 1. Detect available models

Enumerate the model identifiers you can pass to a subagent in this session (the [harness adapter](../magic-mode/references/harness-adapter.md) says how each harness takes a model for a subagent). That is the dependable source. If the harness also exposes a models API or CLI that lists the user's entitled models, prefer it for completeness. Keep only the models a spawn accepts, spelled the way the harness adapter says. If you cannot detect any, ask the user to paste the model identifiers they have access to. Never write a real model identifier you have not confirmed is available. The aliases `inherit-parent` and `auto` are always valid even though they are not detected models. A tier name (`fast`, `main`, `deep`) is a value for a role, not a model, so it never stands in for detection.

### 2. Load current state

The default role-to-model mapping is the rule shape shown in step 5 below. If the role file already exists at the location the harness adapter names, read it and treat its `# budget` line, its tier lines, and its role values as the current choices. Otherwise start from those defaults. For a tier with no line, take the matching preset in `~/.agents/models.json` as its current choice when that file has one. A line that names neither a tier nor a role in step 5, such as `how critics`, is from a retired role. Drop it. Never drop a tier line.

### 3. Tiers, budget, map, and confirm

**(a) Ask for the tier models.** Every role that is set to a tier runs on that tier's model, so ask which model each tier means: `fast` for small edits with a complete spec, `main` for code, lookups, and verification, `deep` for judgment and the hardest work. Offer the detected models plus `inherit-parent` for each, and name the current choice when there is one. A tier the user leaves open gets `inherit-parent`.

**(b) Ask for a budget.** Prefer a multiple-choice question over free text (plain text where the harness has no question tool). Offer these four options with these exact labels, and name the current budget when the rule records one. With no rule, say that `large` matches the skill defaults.

- `unlimited — max reasoning`
- `large — xhigh reasoning`
- `medium — high reasoning`
- `small — medium reasoning`

**(c) Apply it.** Build the working table from the skill defaults, and on a re-run keep any role you changed by tier, model, list, or alias (`inherit-parent`, `auto`). `unlimited`, `large`, `medium`, and `small` set the starting reasoning level of every role, panel entries included, to `max`, `xhigh`, `high`, or `medium`, on the ladder `max` > `xhigh` > `high` > `medium` > `low`. Where the harness exposes a reasoning-effort setting, the `# budget` line sets that level. Where it does not, the `# budget` line records the label only. A model that tops out below the target stays at its highest level. `inherit-parent` and `auto` do not change. `large` keeps the defaults.

**(d) Show the roles and confirm.** Show the three tiers, then every role with its model, marking any real model identifier not in the detected set as needing a choice. When a role file already exists, mark each role it has no line for as new. Also list each line step 2 dropped. Ask whether to accept as-is or change specific roles, offering the tier names and the detected models plus `inherit-parent` and `auto` (both mean: this role runs on the parent chat model, which is how users of the harness's automatic model selection stay on it) as the options. Prefer a multiple-choice question over free text. For panel roles (arena runners, architect runners, interrogate reviewers) the value is a list, and one subagent runs per entry, alias entries included, so the list length sets the count. `arena cross-judge pool` is also a list, but Arena runs one judge. It tries values from a family other than the parent's first, in list order, then a different model of the parent's family, so order it by preference. An `inherit-parent` or `auto` value never judges. `swarm workers` is the default model for every worker unless a race or comparison assigns another model per arm.

### 4. Validate

Every real model identifier written must be in the detected set. The aliases `inherit-parent` and `auto` always pass. The tier names `fast`, `main`, and `deep` pass as a role's value only. A tier's own value must be a detected model that a spawn accepts, or an alias, because one bad tier line breaks every role on that tier. If a chosen real model identifier is not available, stop and ask again.

### 5. Write the rule

Write the role file at the location the harness adapter names, with any header that harness needs for an always-applied rule, a `# budget` line with the chosen label and its target effort, one line per tier, and one line per role, using the same labels magic-mode uses. Overwrite the whole file so re-runs stay idempotent. Never write `CLAUDE.md`, `AGENTS.md`, or `agents.md`. Shape:

```text
# magic model configuration. These lines are the user's explicit model choices. One line per role. Delete a role's line to fall back to its default tier.
# `inherit-parent` or `auto` as a value: the role runs on the parent chat model (omit the model field). Alias entries in a panel list still count toward its fan-out.
# budget: large (xhigh)
fast: <the user's fast model>
main: <the user's main model>
deep: <the user's deep model>
bulk reading: main
investigation: main
mechanical edits: fast
feature, refactoring: main
bug-fix: main
perf-issue: main
hillclimb: main
judgment and prose: deep
hardest tasks: deep
how explorer: main
how explainer: deep
why investigators: main
why synthesizer: deep
reflect tooling: main
reflect judgment, divergent, synthesizer: deep
arena runners: deep, main
arena cross-judge pool: deep, main
swarm workers: main
architect runners: deep, main
interrogate reviewers: deep, main
```

### 6. Confirm

Tell the user the rule was written and that it applies to new sessions. When a role file already existed, name each role step 3 marked as new, with its value, and each line step 2 dropped. Re-running this skill updates it.

### 7. Offer a verification skill (optional)

Check whether the project has a way to drive the real app for proof (a `verify-*` skill, or an existing harness). If not, offer once: "want a project-local verification skill, so agents can drive the app the way a user does and prove changes work? I can generate one with /create-verification-skill." On yes, invoke `/create-verification-skill` (resolves wherever the kit is installed). On no, move on without pushing.

### 8. Offer a formal verification skill (optional)

Check whether the project already has a formal verification skill (a project skill that runs a model checker, a proof, or another verifier against the code). If not, offer once: "want a formal verification skill, so agents can prove a key property of your code holds in every case in scope, not only the cases tests reach? I can generate one with /create-formal-verification-skill." On yes, invoke `/create-formal-verification-skill` (resolves wherever the kit is installed). On no, move on without pushing.
