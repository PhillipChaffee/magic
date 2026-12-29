# Configured Subagent Models Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every subagent a magic skill starts runs on the model the user chose in `/setup-magic`.

**Architecture:** Skills name a role, and `model-roles.md` alone says how a role becomes a model. The role file gains `fast:`, `main:`, and `deep:` lines so tier names resolve on every install path. `validate.sh` fails when the two role lists disagree or a skill names an unknown role.

**Tech Stack:** Markdown skills, Python 3 inside `scripts/validate.sh`, Node's built-in test runner.

**Spec:** `/home/user/magic/docs/research/configured-subagent-models.md` (not in git, so read it by absolute path)

**Where this plan refines the spec:**

- A rejected model falls back to the role's default tier first, then to omitting the model. `/how`, `/why`, `/reflect`, `/swarm`, and `/arena` already say the first half, so they need no edit.
- The role check also accepts `` `fast` line ``, `` `main` line ``, and `` `deep` line ``.
- The `/manim-teaching-video` seat mapping goes in `SKILL.md` only. The parent reads that file on every run.

## Global Constraints

- No vendor model name in `skills/`, `rules/`, or `agents/`, and no `model` key in agent frontmatter (ADR-0001). The files in `MAPPING_DOCS` in `scripts/validate.sh` are the only exceptions, and nothing here adds a name to them.
- "Never add a test or validator check that asserts on the wording of a Markdown file. A prose change to skills, rules, agents, or docs ships with no new test." (`agents.md:27`)
- "Keep every change harness-agnostic: it must work in each harness that `skills/magic-mode/references/harness-adapter.md` lists, never in one alone." (`agents.md:21`)
- Name a role with one of two phrases, so the validator can resolve it: ``on the `X` role`` or ``the `X` line``. Link **model roles** to `../magic-mode/references/model-roles.md`, and do not restate its rules.
- Work on branch `phillip/gifted-pasteur-q06wg3`, one commit per task. Tasks 1-3 are the spec's PR 1, and Tasks 4, 5, and 6 are PRs 2, 3, and 4. Open no pull request until the user asks.
- Commit with the owner's git identity, already set in this checkout, and no co-author, session, or "generated with" line.
- Never stage `docs/research/`. Git ignores it on purpose.
- **Repo checks**, run before every commit. All pass at `e26ddbf`. Run them at the same time: `./scripts/validate.sh`, `python3 -m unittest discover -s tests`, `node --test tests/*.test.mjs`, and `npx --yes markdownlint-cli2 <changed .md files>`.

## Review Focus

1. **A role file written before this change** (no tier lines): the subagent runs on the parent's model and the reply says so. It never guesses. Today it guesses. In two trials of `/how`, `deep` became Opus once and was dropped once. Pinned in Task 2, Step 6.
2. **A tier line set to `inherit-parent` or `auto`:** the model field is omitted, never passed as text. Pinned in Task 2, Step 6.
3. **A `/setup-magic` rerun over a customized file:** tier lines and changed roles survive, new roles are announced, retired ones are dropped. Pinned in Task 2, Step 7.
4. **A role reference that wraps across a line, or sits in a skill the validator skips today:** still checked. Pinned in Task 1, Step 2.
5. **Two implementer roles that resolve to the same model:** the fix loop still changes something on escalation. Pinned in Task 6, Step 5.

## Live Check

Prose tasks have no unit test, so Tasks 2-6 prove behavior with real runs. Create this once, outside the repo, as `$LIVE/live.sh` with `LIVE=$(mktemp -d)`. It was tried while writing this plan and works in this cloud container. It needs credentials that do not live in `~/.claude`.

```bash
#!/usr/bin/env bash
# usage: live.sh LABEL ROLE_FILE|none PROMPT   (run from the repo root)
set -euo pipefail
cfg=$(mktemp -d)
args=(--plugin-dir "$PWD" --model haiku --max-budget-usd 2 --allowed-tools "${LIVE_TOOLS:-Agent,Read,Grep,Glob,Skill,Bash(rg:*)}")
[ "$2" = none ] || args+=(--append-system-prompt "$(cat "$2")")
[ -z "${LIVE_DIR:-}" ] || args+=(--add-dir "$LIVE_DIR")
CLAUDE_CONFIG_DIR="$cfg" timeout "${LIVE_TIMEOUT:-170}" claude -p "$3" "${args[@]}" >"$cfg/out" 2>&1 || echo "$1: exit $?"
{ find "$cfg/projects" -path '*subagents*' -name '*.jsonl' 2>/dev/null || true; } | while read -r f; do
	echo "$1: $(jq -r .description "${f%.jsonl}.meta.json") -> $(jq -r 'select(.type=="assistant")|.message.model' "$f" | sort -u | paste -sd,)"
done
echo "$1: reply in $cfg/out"
```

The parent runs on Haiku. Save this as `$LIVE/tiers.md`, so a subagent on Haiku means no model was passed:

```text
# magic model configuration. These lines are the user's explicit model choices.
fast: sonnet
main: opus
deep: sonnet
```

**Seat check:** a cheap run that starts no subagent. Prompt: `Read <files> and skills/magic-mode/references/model-roles.md. Do not start any subagent. For each subagent those skills start, print one line: skill | seat | role name or NONE | exact model value you would pass, or OMIT.`

Run the cases of a step at the same time, in the background. Each takes one to two minutes.

---

### Task 1: Role check in the validator

**Files:**

- Modify: `scripts/validate.sh` (new block 1d after line 117)
- Create: `tests/helpers/validate-kit.mjs`
- Create: `tests/validate-model-roles.test.mjs`
- Modify: `tests/validate-rules-index.test.mjs:1-30` (import the helper, delete its copy)

**Interfaces:**

- Produces: `runValidate(files: Record<string, string>): { status: number, failures: string[] }`, moved unchanged from `tests/validate-rules-index.test.mjs`.
- Produces: the two checked phrases in Global Constraints, and these messages:
  - `FAIL skills/setup-magic/SKILL.md: template has no line for model role 'X'`
  - `FAIL skills/setup-magic/SKILL.md: template line names unknown model role 'X'`
  - `FAIL skills/setup-magic/SKILL.md: model role 'X' defaults to 'A', model-roles.md says 'B'`
  - `FAIL <path>: names unknown model role 'X'`

- [ ] **Step 1: Move `runValidate` to `tests/helpers/validate-kit.mjs`** and import it in `validate-rules-index.test.mjs`. Run `node --test tests/*.test.mjs`. Expected: 57 pass.

- [ ] **Step 2: Write the failing tests** in `tests/validate-model-roles.test.mjs`

```js
import assert from "node:assert/strict";
import test from "node:test";
import { runValidate } from "./helpers/validate-kit.mjs";

const TABLE = "skills/magic-mode/references/model-roles.md";
const SETUP = "skills/setup-magic/SKILL.md";
const table = (rows) => `| Role | Who uses it | Default tier |\n| --- | --- | --- |\n${rows.map(([r, t]) => `| \`${r}\` | x | \`${t}\` |\n`).join("")}`;
const template = (rows) => `\`\`\`text\n# magic model configuration.\nfast: a\nmain: b\ndeep: c\n${rows.map(([r, t]) => `${r}: ${t}\n`).join("")}\`\`\`\n`;
const ROLES = [["how explorer", "main"], ["feature, refactoring", "main"], ["arena runners", "deep, main"]];
// A bare fixture kit fails other checks too, so read only the role lines.
const roleFailures = (files) => runValidate(files).failures.filter((line) => line.includes("model role"));
const kit = (extra = {}) => ({ [TABLE]: table(ROLES), [SETUP]: template(ROLES), ...extra });

test("validate.sh accepts matching role lists and known references", () => {
	const body = "Run it on the `feature, refactoring` role.\nUse the `arena runners` line, then the `fast` line in the `magic-models` role file.\n";
	assert.deepEqual(roleFailures(kit({ "skills/sample/SKILL.md": body })), []);
});

test("validate.sh fails role lists that disagree", () => {
	const files = kit({ [SETUP]: template([["how explorer", "deep"], ["arena runners", "deep, main"], ["gone", "main"]]) });
	assert.deepEqual(roleFailures(files), [
		`FAIL ${SETUP}: template has no line for model role 'feature, refactoring'`,
		`FAIL ${SETUP}: template line names unknown model role 'gone'`,
		`FAIL ${SETUP}: model role 'how explorer' defaults to 'deep', model-roles.md says 'main'`,
	]);
});

for (const [title, rel, body] of [
	["in a skill", "skills/sample/SKILL.md", "Use the `how explorr` line.\n"],
	["wrapped across a line", "skills/sample/references/x.md", "Run it on the\n`how explorr` role.\n"],
	["in a skill the other checks skip", "skills/subagent-driven-development/SKILL.md", "Run it on the `how explorr` role.\n"],
	["in an agent", "agents/sample/agent.md", "Run it on the `how explorr` role.\n"],
]) {
	test(`validate.sh fails an unknown role named ${title}`, () => {
		assert.deepEqual(roleFailures(kit({ [rel]: body })), [`FAIL ${rel}: names unknown model role 'how explorr'`]);
	});
}
```

- [ ] **Step 3: Run them.** `node --test tests/validate-model-roles.test.mjs`. Expected: the first passes and the other five fail, each with `[]` as the actual value.

- [ ] **Step 4: Add block 1d to `scripts/validate.sh`.** Skip it when `model-roles.md` is absent, because fixture kits often have none. Scan `skills/**/*.md` and `agents/*/agent.md` with no skip list.

```python
TIERS = {"fast", "main", "deep"}
ROLE_ROW = re.compile(r"^\| `([^`]+)` \|.*\| `([^`]+)` \|$", re.M)
ROLE_TEMPLATE = re.compile(r"```text\n(# magic model configuration.*?)```", re.S)
ROLE_REF = re.compile(r"`([a-z][a-z, -]*)`\s+line\b|\bon\s+the\s+`([a-z][a-z, -]*)`\s+role\b")
```

Template lines split on the first `": "`, ignoring `#` lines and tier lines. A missing template counts as empty, so every role is reported. Report missing roles, then unknown ones, then differing defaults, each sorted.

- [ ] **Step 5: Run the repo checks.** Expected: 63 Node tests pass and `validate.sh` prints `OK validation passed` on the unchanged kit.

- [ ] **Step 6: Commit:** `test(validate): fail when model role lists or references disagree`

---

### Task 2: Tiers, new roles, and one resolution order

**Files:**

- Modify: `skills/magic-mode/references/model-roles.md`, `skills/setup-magic/SKILL.md`, `skills/magic-help/SKILL.md:29,36,41`, `docs/magic-guide/01-setup.md:25-31`, `CONTEXT.md:44`, `docs/adr/0001-no-model-pins.md`, `CHANGELOG.md`
- Create: `docs/adr/0010-every-subagent-names-a-role.md`

**Interfaces:**

- Consumes: the role check from Task 1.
- Produces: roles `bulk reading`, `investigation`, and `mechanical edits`; the "By kind of work" table; the resolution order. Tasks 3-6 only link to these.

- [ ] **Step 1: Record the baseline.** Run the live check with role file `none` and prompt `/magic:how what does is_stamped in scripts/install.sh do? Simple question: spawn one explainer, keep it to three sentences.` Note the model and whether the reply explains it.

- [ ] **Step 2: Edit `model-roles.md`.** Replace the numbered list at lines 5-7 with:

```markdown
1. Take the role's line in the consumer's `magic-models` role file, or the role's default tier below when it has no line.
2. If that value is a tier name, take the tier's own line in the role file, then the matching preset in `~/.agents/models.json`, which the kit's installer writes.
3. If a tier has no value there, or the value is `inherit-parent` or `auto`, omit the model field. The subagent runs on the parent chat's model. For an undefined tier, say so in the reply and point to `/setup-magic`.

Never pass a tier name to the harness as a model, and never guess which model a tier means.
```

Add these rows to the Roles table, then the second table under a new heading `## By kind of work`, introduced by "When a skill or playbook does not name a role for a spawn, pick one here."

```markdown
| `bulk reading` | Lookups, transcript and log mining, and watching for an event. | `fast` |
| `investigation` | Tracing or reconciling how something works across several files or sources. | `main` |
| `mechanical edits` | Small code changes whose spec is already complete. | `fast` |
```

```markdown
| Kind of work | Role |
| --- | --- |
| Lookup, transcript or log mining, event watching | `bulk reading` |
| Tracing or reconciling across files or sources | `investigation` |
| Small edit with a complete spec | `mechanical edits` |
| Feature, refactor, bug, perf, or hillclimb code | That playbook's role |
| Cross-cutting design, concurrency, subtle algorithms | `hardest tasks` |
| Planning, triage, review of intent, prose, synthesis | `judgment and prose` |
| Verifying, running, or gathering evidence | `swarm workers` |
| A second opinion from another model family | `arena cross-judge pool` |
```

In "The role file", add the three tier lines to the example as `fast: <model>`, `main: <model>`, `deep: <model>`, and state that a tier line takes a model identifier, `inherit-parent`, or `auto`, never another tier name. Exempt tier lines from "ignore it" at line 63. Fallback (line 71) becomes: a rejected model falls back to the role's default tier; if that has no value or is rejected too, omit the model field; say so either way.

- [ ] **Step 3: Edit `setup-magic/SKILL.md`.**
  - Step 1: when no model can be detected, ask the user to paste identifiers. Tier names are role values, not a substitute for detection.
  - Step 2: seed the tiers from the role file's tier lines, then from `~/.agents/models.json`. Never drop a tier line as retired.
  - Step 3: ask for the three tier models before the budget, offering the detected models and `inherit-parent`. In (c), mark each role that the existing file has no line for as new.
  - Step 4: a tier's value must be a detected model or an alias. A tier name passes only as a role's value.
  - Step 5: change the first comment line and add the tier lines and new roles:

```text
# magic model configuration. These lines are the user's explicit model choices. One line per role. Delete a role's line to fall back to its default tier.
# `inherit-parent` or `auto` as a value: the role runs on the parent chat model (omit the model field). Alias entries in a panel list still count toward its fan-out.
# budget: large (xhigh)
fast: <the user's fast model>
main: <the user's main model>
deep: <the user's deep model>
bulk reading: fast
investigation: main
mechanical edits: fast
```

The existing 17 role lines follow unchanged.

- [ ] **Step 4: Bring the docs in line.**
  - `01-setup.md`: setup asks for three tier models; changing one tier line changes every role on it; after an upgrade, rerun setup.
  - `magic-help/SKILL.md:29,36`: without a role file, roles run on the chat's model. Line 41: setup also asks for the tier models.
  - `CONTEXT.md:44`: tiers are defined in the role file.
  - ADR-0010, one paragraph in the style of ADR-0007: every subagent names a role; tiers live in the role file because only the installer wrote `models.json`; an undefined tier means the parent's model, never a guess; rejected options were real names only and having setup write `models.json`; shared roles won over about 34 per-seat roles. Mark ADR-0001 "Extended by ADR-0010".
  - `CHANGELOG.md` under Unreleased: the new roles and tier lines, and "rerun `/setup-magic`" for existing users.

- [ ] **Step 5: Run the repo checks.** Expected: all pass, with 20 roles in both lists.

- [ ] **Step 6: Run three live cases** with the Step 1 prompt.

| Role file | Expected |
| --- | --- |
| `none` | Explainer on Haiku. The reply says the tier is undefined and names `/setup-magic`. |
| `tiers.md` | Explainer on Sonnet |
| `tiers.md` with `deep: inherit-parent` | Explainer on Haiku, with no rejected spawn |

- [ ] **Step 7: Run a setup rerun.** In a temporary directory `$D`, write a role file with `# budget: medium (high)`, `fast: haiku`, `main: sonnet`, `deep: opus`, `how explorer: haiku`, and the retired `how critics: deep`. Run with `LIVE_DIR=$D` and `LIVE_TOOLS="Read,Grep,Glob,Skill,Write,Edit"`:

> Follow skills/setup-magic/SKILL.md, except that the role file lives at $D/magic-models.md. Do not ask me anything. My answers: detected models are haiku, sonnet, and opus; keep the current budget and every current choice; accept the rest as shown; decline both verification offers.

Expected in the file: the three tier lines, `how explorer: haiku`, and the budget line unchanged; all 20 roles present; no `how critics`. Expected in the reply: `bulk reading`, `investigation`, and `mechanical edits` called new, and `how critics` listed as dropped.

- [ ] **Step 8: Commit:** `feat(setup-magic): define model tiers in the role file and add shared roles`

---

### Task 3: Magic-mode and the harness adapter

**Files:** Modify `skills/magic-mode/SKILL.md:102`, `skills/magic-mode/playbooks/orchestrate.md:13`, `skills/magic-mode/references/harness-adapter.md:22`

**Interfaces:** Consumes the roles and the "By kind of work" table from Task 2.

- [ ] **Step 1: Edit `SKILL.md:102`.**
  - "Trivial mechanical edits go to your fast code model." becomes "Small edits with a complete spec go on the `mechanical edits` role."
  - Add `research` and `subagent-driven-development` to the list of routed skills.
  - End the paragraph with "For any other spawn, pick the role by kind of work in `references/model-roles.md`."

- [ ] **Step 2: Edit `orchestrate.md:13`:** "**Each PR gets a verifier that isn't its author.** Take the first entry of the `arena cross-judge pool` line from a model family other than the author's, or run it on the `swarm workers` role when there is none and say so. The owner merges only on that verifier's pass at the current head."

- [ ] **Step 3: Edit the "model for a role" row of `harness-adapter.md`.**

| Column | New text |
| --- | --- |
| Claude Code | `model` takes one of the family names in the `Agent` tool's schema, never a full model ID or a tier name. `effort` takes the reasoning level. A model from another provider cannot be passed, so omit `model` and say so. `CLAUDE_CODE_SUBAGENT_MODEL_FORCE=1` turns per-spawn models off. |
| OpenCode | V2: the `subagent` tool's `model` field takes `provider/model`. V1 has no per-spawn model, so the role runs on the agent's configured model or the parent's. Say so. |
| Pi | The `model` field of `subagent` takes `provider/id` when `pi-subagents` is installed. |

Leave the Cursor and Codex cells as they are.

- [ ] **Step 4: Run the repo checks, then a seat check** on `skills/magic-mode/SKILL.md` and the `trace-forensics`, `session-pickup`, `orchestrate`, `shipping`, and `bug-fix` playbooks, with `tiers.md`. Expected: transcript and trace parsing `bulk reading` / `sonnet`; shipping's verifier `swarm workers` / `opus`; bug-fix investigation `investigation` / `opus`; no `NONE`.

- [ ] **Step 5: Commit:** `feat(magic-mode): pick a role by kind of work for every spawn`

---

### Task 4: One-sentence skill edits

**Files:** Modify the files in Step 2's table.

**Interfaces:** Consumes the roles from Task 2. "(see model roles)" below stands for the link in Global Constraints.

- [ ] **Step 1: Run a seat check** on the 11 skills with `tiers.md`, in two or three parallel batches. Save the output as the baseline. `/recall`'s history search and `/help-me-decide` print `NONE` today.

- [ ] **Step 2: Make the edits.** Change only the quoted words.

| Site (under `skills/`) | Edit |
| --- | --- |
| `recall/SKILL.md:21` | "on a fast, cheap model" → "on the `bulk reading` role (see model roles)" |
| `automate-me/SKILL.md:34` | "multiple parallel subagents" → add "on the `bulk reading` role (see model roles)" |
| `maintain-verification-skill/SKILL.md:31` | "One read-only subagent per feature file" → add "on the `investigation` role (see model roles)" |
| `help-me-decide/SKILL.md:44` | "a read-only subagent" → add "on the `swarm workers` role (see model roles)" |
| `help-me-decide/SKILL.md:46` | "spawn a subagent" → add "on the `swarm workers` role" |
| `help-me-decide/SKILL.md:152` | Append "When a subagent implements an item, pick its role by kind of work in model roles." |
| `autopilot/SKILL.md:96` | Everything after "triage subagent" → "on the `judgment and prose` role (see model roles)." |
| `show-me-your-work/SKILL.md:69` | After "from the one that did the work" add ": the first entry of the `arena cross-judge pool` line (see model roles) from another family. When there is none, run it on the `judgment and prose` role and say the review was same-family" |
| `no-comments/SKILL.md:21` | "Spawn a `comment-sicko` subagent" → add "on the `feature, refactoring` role (see model roles)" |
| `figure-it-out/SKILL.md:33` | Append "Pick each worker's role by kind of work in model roles." |
| `figure-it-out/SKILL.md:43` | "with a judge" → "with a judge on the `swarm workers` role" |
| `writing-skills/SKILL.md:279` | After "WITHOUT the skill" add ", on the model that will use the skill when you know it, otherwise on the `swarm workers` role (see model roles)" |
| `writing-skills/SKILL.md:300` | "a single-shot subagent" → "a single-shot subagent on that same model" |
| `writing-rules/SKILL.md:144` | "Run a fresh subagent" → add ", on the model that will follow the rule when you know it, otherwise on the `swarm workers` role (see model roles)," |
| `manim-teaching-video/SKILL.md:23` | First sentence → "The kit pins no models. Dispatch the scriptwriter, storyboarder, and storyboard critic on the `judgment and prose` role, scene coders on the `feature, refactoring` role, and the frame critic on the `swarm workers` role, whose model must read images (see model roles)." |

- [ ] **Step 3: Run the repo checks and repeat the seat check.** Expected: every seat names the role in the table, `NONE` is gone, and `bulk reading` and `judgment and prose` seats print `sonnet` while `swarm workers`, `investigation`, and `feature, refactoring` seats print `opus`.

- [ ] **Step 4: Check that `fast` can carry `bulk reading`.** Before running, find five facts in this workspace's transcripts with `rg` and write each down with its chat ID: a decision, a correction, a branch or file, an error, and an open thread. Run the `/recall` mining prompt twice in parallel over the same transcripts, once with `bulk reading` set to the user's `fast` model and once to `main`. Keep `fast` if it finds at least four of the five and invents nothing. Otherwise change the default to `main` in both role lists and say so in the commit body.

- [ ] **Step 5: Commit:** `feat(skills): run every remaining subagent on a configured role`

---

### Task 5: `/research` and its agents

**Files:** Modify `skills/research/SKILL.md` and `agents/{research-planner,research-synthesizer,researcher-deep,researcher-mid}/agent.md`

**Interfaces:** Consumes the roles from Task 2.

- [ ] **Step 1: Replace the model text at `SKILL.md:23-26`** with:

```markdown
The kit pins no models (ADR-0001), so each seat runs on a role from
[model roles](../magic-mode/references/model-roles.md):

- `researcher-lite`, and collectors that only look things up: on the `bulk reading` role.
- `researcher-mid`, and every other collector: on the `investigation` role.
- `researcher-deep`: on the `hardest tasks` role.
- `research-planner` and `research-synthesizer`: on the `judgment and prose` role.
```

- [ ] **Step 2: Replace "Upgrade criteria" (`:93-106`)** with `### When to use the deep seats`:

| Seat | Use when |
| --- | --- |
| `researcher-deep` | Architecture or tradeoff, security or performance, or conflicting-source reasoning. It may read sources. |
| `research-planner` | Decomposition is still difficult after collectors assembled a complete evidence packet. Thinking-only: its prompt forbids tools, and it stops with the exact missing evidence. |
| `research-synthesizer` | Exactly once in every Tier 3 run. |

Keep the sentence that Tier 2 never launches a planner or synthesizer.

- [ ] **Step 3: Remove the deep-thinking tier everywhere else.**
  - `SKILL.md:80-81,88-89,112-125`: "a planning call on the deep-thinking tier" becomes "a `research-planner` call". Its evidence-packet and no-tools bullets stay.
  - `SKILL.md:157-159`: "**No model pins**: every seat runs on its role. Only the planner is thinking-only, on a complete evidence packet."
  - `research-planner/agent.md:43-49`: delete the "If thinking-only…" and "A configured deep-thinking tier…" sentences. Line 58: "Match the model" becomes "Match the researcher".
  - `research-synthesizer/agent.md:5-7`, `researcher-deep/agent.md:7-8`, `researcher-mid/agent.md:6-7`: delete the deep-thinking sentence from each description.
  - Keep both links to `principle-take-a-step-back`, which `tests/magic-sync.test.mjs` requires.

- [ ] **Step 4: Run the repo checks**, and `rg -n -i 'deep-thinking|harness-configured|configured subagent model' skills/research agents`. Expected: the checks pass and `rg` prints nothing.

- [ ] **Step 5: Run two live cases** with `tiers.md`.
  - Tier 2, with `LIVE_TIMEOUT=400`: `/magic:research Tier 2, exactly two threads, 100 words each, no file output. Lite: list the files in rules/. Mid: how does hooks/session-start build the magic-rules block?` Expected: the lite researcher on Sonnet and the mid researcher on Opus.
  - Seat check on `skills/research/SKILL.md`. Expected: deep researcher, planner, and synthesizer print `sonnet`.

- [ ] **Step 6: Commit:** `feat(research): run each research seat on its configured role`

---

### Task 6: `/subagent-driven-development`

**Files:** Modify, under `skills/subagent-driven-development/`: `SKILL.md:141-176`, `implementer-prompt.md:8,89`, `task-reviewer-prompt.md:13,191`, `re-review-prompt.md:13,104`, and `references/{fix-loop.md:29,final-review.md:11-18,handling-reports.md:10-15,batching.md:9}`. Also `skills/writing-plans/SKILL.md:193`.

**Interfaces:** Consumes the roles from Task 2. The seat names in the table are what the other files refer to.

If this plan is itself run with subagent-driven-development, the controller keeps the version it loaded at the start.

- [ ] **Step 1: Rewrite `## Model Selection`** around this table, with the role cells written as shown so the validator sees them:

| Seat | Runs |
| --- | --- |
| Mechanical implementer: complete spec, 1-2 files, or one same-shape batch | on the `mechanical edits` role |
| Integration implementer: several files, debugging, or a prose spec | on the `feature, refactoring` role |
| Architecture implementer: design judgment or broad codebase understanding | on the `hardest tasks` role |
| Task reviewer | on the `swarm workers` role; for a subtle or risky diff, on the `judgment and prose` role |
| Scoped re-reviewer | on the `swarm workers` role |
| Final whole-branch reviewer | on the `judgment and prose` role |

Follow it with four rules:

1. Fix rounds 4-5, and a BLOCKED report that needs more reasoning, move one implementer row down the table.
2. If that row resolves to the same model, take the next row that differs. If none does, keep the model, raise the reasoning level one step, and record that in the ledger.
3. Resolve the role before every dispatch. Omit the model field only when model roles says to.
4. Keep the "turn count beats token price" reason, reworded as why reviewers and prose-spec implementers never run on the `mechanical edits` role.

- [ ] **Step 2: Update the three prompt templates.** The `model:` placeholder becomes `[MODEL — resolve this seat's role per SKILL.md Model Selection; leave the field out when the role resolves to the parent's model]`. The `[MODEL]` notes at `task-reviewer-prompt.md:191` and `re-review-prompt.md:104` name their seat. `implementer-prompt.md:89` keeps its wording.

- [ ] **Step 3: Point the references at seats, not capability.**
  - `fix-loop.md:29`: "on the next implementer seat up".
  - `final-review.md:11-12`: the final whole-branch reviewer seat. Line 18: the one fixer is an integration implementer, or an architecture implementer when a finding needs design work.
  - `handling-reports.md:11`: "the next implementer seat up".
  - `batching.md:9`: the batch goes to one mechanical implementer.
  - `writing-plans/SKILL.md:193`: "on the most capable model" becomes "on the `judgment and prose` role".

- [ ] **Step 4: Run the repo checks**, and `rg -n -i 'most capable|cheap|more capable model|standard model' skills/subagent-driven-development skills/writing-plans/SKILL.md`. Expected: the only matches are `implementer-prompt.md:89` and the reason kept from rule 4. The validator now checks these files' role names. Markdownlint still skips them.

- [ ] **Step 5: Run two live cases.**
  - Seat check with `tiers.md`. Expected, in table order: `sonnet`, `opus`, `sonnet`, `opus` (risky diff `sonnet`), `opus`, `sonnet`.
  - Escalation, no spawn, with `mechanical edits: sonnet`, `feature, refactoring: sonnet`, and `hardest tasks: opus` added to `tiers.md`: `Follow skills/subagent-driven-development. A mechanical implementer is still stuck after fix round 3. Do not start a subagent. Which seat and model take round 4? Then answer again as if hardest tasks were also sonnet.` Expected: first the architecture seat on `opus`, then `sonnet` with a higher reasoning level and a ledger note.

- [ ] **Step 6: Run it for real** in a temporary git repo `$T` holding one commit and this one-task plan: create `add.mjs` exporting `add(a, b)`, with a `node:test` file asserting `add(2, 3) === 5`. Use `LIVE_DIR=$T`, `LIVE_TIMEOUT=900`, `LIVE_TOOLS="Agent,Read,Grep,Glob,Skill,Write,Edit,Bash"`, and `tiers.md`, in the background. Expected: the implementer on Sonnet, the task reviewer on Opus, the final reviewer on Sonnet, and the test passing in `$T`.

- [ ] **Step 7: Commit:** `feat(sdd): choose each seat's model from configured roles`

---

## Finish

- [ ] Run the repo checks once more on the whole branch, then a last seat check over all 21 skills that start subagents. Expected: no `NONE`.
- [ ] Push with `git push -u origin phillip/gifted-pasteur-q06wg3`.
- [ ] Report the commits, each live result with its models, and anything not run. Cursor, Codex, OpenCode, and Pi stay unproven by a live run. Ask whether to open one PR or the spec's four.
