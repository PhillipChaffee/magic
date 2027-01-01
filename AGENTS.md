# Repository guidance

This repository publishes the approved contents of the owner's `~/.agents`.
`agents.kit.md` is the home instruction file, installed as `~/.agents/agents.md`;
this file contains repository-only guidance.

## Sync boundaries

- Carry additions, edits, and deletions into `agents/`, `rules/`, and `skills/`.
- Do not import home `scripts/`, credentials, or the generated `.kit-stamp`.
- Keep the notice for each upstream skill. Check secrets in upstream
  copies even when their formatting and example links are excluded from lint.
- Retain repository documentation, installation, validation, and CI support.
- When adding or revising a task skill, follow the [skill contribution checklist](docs/adding-a-skill.md).
- When adding a new rule via `/writing-rules`:
  - Add `rules/<name>.md` (sorted `alwaysApply` and `description` frontmatter) and a `<= 25`-word single-bullet pointer in `agents.kit.md`.
  - Update the rule count and table in `docs/CATALOG.md`.
  - Run `./scripts/validate.sh`, `python3 -m unittest discover -s tests`, and `node --test tests/*.test.mjs`.

## Harness neutrality

- Keep every change harness-agnostic: it must work in each harness that `skills/magic-mode/references/harness-adapter.md` lists, never in one alone.
- In `skills/`, `rules/`, `agents/`, and `agents.kit.md`, use that file's neutral terms. When a change needs a harness-specific mechanism, add a harness adapter row with an equivalent or a stated fallback for every listed harness.
- Never make a feature, script, test, or eval depend on one harness's CLI, built-in feature, or file layout. Put per-harness code behind an adapter that covers every listed harness.

## Subagents and models

Users choose their subagent models in `/setup-magic`. Every step in a skill or agent that starts a subagent uses that choice:

- Write the model into the step that starts the subagent, in these words. Naming only the role often fails: agents then pass no model.

  ```markdown
  with `model` set from the `<role>` line in the `magic-models` role file (see [model roles](../magic-mode/references/model-roles.md))
  ```

- Pick the role from the "By kind of work" table in `skills/magic-mode/references/model-roles.md`. Never write a model name or a capability level such as "the most capable model".
- Add a role only when no row in that table fits, or when users need to set this subagent's model apart from the others. Add it to the Roles table there and, with the same default tier, to the template in step 5 of `skills/setup-magic/SKILL.md`. Tell users in `CHANGELOG.md` to rerun `/setup-magic`.
- Run the skill once and check the model on each subagent call. `./scripts/validate.sh` catches a misspelled role and lists that disagree, but not a step that names no role.

## Tests

- Never add a test or validator check that asserts on the wording of a Markdown file. A prose change to skills, rules, agents, or docs ships with no new test.
- Add a test only for executable behavior: run a script, hook, installer, or plugin and assert on what it does.

## Repository tooling

- Issues: GitHub Issues through `gh`.
- Domain docs: `CONTEXT.md`.
