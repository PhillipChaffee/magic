# Changelog

## Unreleased

`/optimize-agent-docs` proposes smaller agent instructions and measures what agents read per successful task. It rejects incomplete or unsafe comparisons.

Every subagent that a skill starts now runs on a model you chose in
`/setup-magic`. Rerun `/setup-magic` to pick up the new lines.

- The role file now defines the tiers with `fast:`, `main:`, and `deep:` lines.
  Before, a plugin install had no meaning for a tier name, so an agent could
  guess a model. A tier with no line now means the installer's saved choice, or
  the chat's own model when there is none
- Three new roles: `bulk reading` and `investigation` default to `main`, and
  `mechanical edits` defaults to `fast`
- Each skill now tells the agent to set `model` from the role's line. Naming a
  role alone was not enough: in real runs the agent often passed no model
- `/research` and `/subagent-driven-development` give every seat a role. Their
  "deep-thinking tier" and "most capable model" wording is gone
- `model-roles.md` has a table that picks a role by kind of work
- The `/why` source-control investigator lists every doc's title before it
  reports that no written reason exists. It finds decision notes that use other
  words than the code
- `/arena` uses a judge from the parent chat's own provider when no other
  provider's model can run, and says so. Before, the judge was often skipped
- The validator fails when the two role lists disagree or a skill names an
  unknown role

The kit's rules now load in every session of a plugin install.

- The session-start hook injects the body of every `rules/*.md` file in a
  `<magic-rules>` block on Claude Code, with routing on or off, and re-runs
  after a resume. A new subagent-start hook gives subagents the same block and
  never the routing text
- Codex gets its own hook map (`hooks/hooks-codex.json`) with both hooks. The
  user must trust them once with `/hooks`
- The OpenCode plugin and the Pi extension inject the same block, built by
  `lib/bootstrap-core.js`. OpenCode child sessions get the rules without the
  routing text
- Cursor is unchanged: it loads `rules/` as native rules
- New rule `rules/suggest-skills.md` lists the eight most common fits and
  tells the agent to name them at the end of a reply; rules 5 → 6. In real
  sessions the `magic-suggest` description alone never produced a suggestion
- New rule `rules/conventions.md` holds the three conventions that lived only
  in `agents.kit.md`; rules 4 → 5. `agents.kit.md` has one bullet per rule, and
  the validator fails a rule with no bullet or an index past 2,000 bytes
- The README install section for each harness says how the rules load and what
  the user must do

Ported pstack 0.15.32 into the kit as harness-, model-, and forge-neutral skills.

- 55 skills from [pstack](https://github.com/cursor/plugins/tree/main/pstack)
  (Lauren Tan, MIT; notice in `THIRD-PARTY-NOTICES.md`): `poteto-mode` with
  its 23 playbooks, 24 `principle-*` skills, and the situational skills
  (`how`, `why`, `architect`, `arena`, `swarm`, `interrogate`, `reflect`,
  `correct`, `statechart`, the verification-skill generators, and the rest);
  active skills 1 → 56
- Two new sub-agents, `poteto-agent` and `comment-sicko`; sub-agents 5 → 7
- The pstack guide under `docs/pstack-guide/`
- Three references under `poteto-mode` carry the neutral vocabulary: model
  roles resolving to the installer's fast/main/deep tiers plus an optional
  `pstack-models` role file written by `/setup-pstack`; a harness
  adapter mapping each neutral term to Cursor, Claude Code, and protocol
  consumers; and forge operations resolved through the repo's
  `docs/agents/issue-tracker.md`, which this repo's copy now maps
  to `gh`
- Not ported: `tdd` (routes to the Matt Pocock skill), `typescript-best-practices`
  (the kit carries no language rules), `make-bot-ui`, the `benny` automation pack, and the GitHub-bound
  `watch-pr` and `orch` TypeScript tools
- Installer ships every file under a skill (the statechart, check-plan,
  worktree-audit, and decision-log scripts), keeping executable bits;
  validator knows the new agents, accepts `/loop` as a harness built-in, and
  refuses vendor model slugs, Cursor subagent fields, and forge CLIs in kit
  content
- Review aid: the first port commit is a verbatim import, so
  `git diff <that commit> -- <file>` shows every wording change against
  upstream and `git checkout` of it restores upstream's text per file
- Safety fixes hold worktrees with untracked or ignored data, stop cleanup on
  inspection failure, and confine model-generated filenames to their run's
  temporary directory. Offline CLI regression tests reproduce both defects.

Synced the approved home setup, including deletions.

- Removed eleven review agents, six rules, and the `code-review` and `research`
  skills absent from the home tree; retained five research agents.
- Imported `writing-skills`, four current rules, and the home instruction file.
- Excluded home scripts and the generated installation stamp from publication.
- Retained repository support and added upstream license notices. Byte-preserved
  upstream copies are excluded from cosmetic lint, not secret scanning.
- Installations include all skill assets and legal notices; pruning removes
  retired managed paths without removing unmanaged files.

Stripped the owner's work stack from the review Agents (#22).

- The seven domain-review Agents (`cr-architecture`, `cr-correctness`,
  `cr-deployment-safety`, `cr-performance`, `cr-security`, `cr-simplification`,
  `cr-test-quality`) now infer the stack from the diff they receive instead of
  describing the owner's environment: the fixed workspace preamble is replaced
  with diff-driven context, framework-named checklist sections are renamed by
  concern (database migrations, web-framework conventions, deployment
  manifests), and stack-specific checklist guidance is generalized to
  concern-level checks
- Roster, frontmatter, pipeline, and the findings contract (field structure,
  severity scales, verdicts) untouched; example hint text inside three output
  templates reworded; the review Agents stay silent about the owner's work
  setup

Shipped the distilled instruction layer and separated the repo's own agents.md (#20).

- `agents.kit.md` (new) carries the consumer-facing distilled conventions and
  installs as `~/.agents/agents.md` per the .agents Protocol layout; the
  repo's own `agents.md` keeps its repo-specific Agent skills section and
  evolves separately
- Installer maps `agents.kit.md` → `~/.agents/agents.md`; the stamp system
  protects a consumer's pre-existing instruction file (unstamped and
  differing means SKIP unless `--force`)

Restructured the README around workflow value and slimmed the kit (#18).

- README: "What this kit adds" now pitches what the kit gets you in the
  workflow — worktree discipline, the deeper two-tier code review, tiered
  research, specific subagent behavior, the look-it-up policy — and
  "What's inside" keeps the reference inventory under it
- Deleted the `ci-lint-test` and `pre-mr-checklist` skills; skills 4 → 2
- Deleted the `pull-requests`, `skill-creation`, and `design-docs` rules;
  rules 10 → 7; `agents.md` and the install smoke test updated to match
- The kit is forge-agnostic and the repo is
  silent about work-versus-personal; issue tracking is per-repo configuration

Adopted the reference repo's hygiene gates and retired the `67-sus-95-clean` name.

- The repo now self-lints: full-lint's repo-wide hygiene configs copied
  byte-for-byte (`.typos.toml`, `.markdownlint-cli2.jsonc`, `.jscpd.json`,
  `.gitleaks.toml`, `.yamllint.yaml`, `lychee.toml`, `.github/dependabot.yml`)
  and a `hygiene` job added to `validate.yml` beside the existing
  kit-structure `validate` job — spell, markdown, link, secret, copy-paste,
  shell lint/format, and workflow YAML gates, with Dependabot on the
  SHA-pinned Actions
- The reference repo is named `full-lint` everywhere: the domain glossary
  and the README reference link updated from the old
  `67-sus-95-clean` name and URL

Realigned to the personal workflow only and the Matt Pocock main flow.

- Skills cut from 13 to 4: threw `ship`, `plan-review`, `looping-plan-review`,
  `looping-code-review`, `clean-plan`, `ultracode`, `mr-review`,
  `setup-agent-kit`, `refactor-planner`; renamed `deep-research` → `research`
  with a cited `docs/research/<topic>.md` output mode; rewrote `code-review`
  as one two-tier skill; GitHub Actions support in `ci-lint-test`;
  `pre-mr-checklist` reworded forge-neutral
- Sub-agents cut from 30 to 16: threw the 12 `pr-*` and the two refactor
  scouts; stripped every vendor model pin
- Rules cut from 20 to 10: threw the Python stack, Django/work conventions,
  Linear, dual-forge routing, `autopilot`, `plan-steps`; `merge-requests`
  rewritten as forge-neutral `pull-requests`; `subagents` rewritten
  harness-neutral; added `git-worktrees` (mutating agent sessions work in a
  worktree under `~/worktrees/`, removed after merge or abandonment)
- `mcp.json`/`models.json` templates deleted; the installer now prompts for
  model tiers and writes a consumer-local `models.json`; cursor target and
  `agents.md` mapping removed
- Added `CONTEXT.md` and `docs/agents/` (tracker, labels,
  domain docs); README rewritten to match

## 0.1.0

Initial release: the agent kit published as an .agents Protocol repo.

- 13 skills (research, code/plan review, MR review, planning, shipping,
  CI hygiene, setup): 12 migrated from the .cursor kit with portable paths,
  plus the new setup-agent-kit
- 30 sub-agents in protocol layout (`agents/<id>/agent.md`), ids unchanged
- 20 rules at `rules/<id>.md` plus a distilled `agents.md` instruction layer
- `scripts/install.sh`: non-destructive installer for `~/.agents/`
  (protocol layout) and `~/.cursor/` (Cursor layout), with stamp-manifest
  safety, `--adopt`, `--force`, `--dry-run`, `--prune`, `--uninstall`,
  `--pull`
- `scripts/validate.sh`: frontmatter, cross-reference, and install checks
- `mcp.json` / `models.json` templates; GitHub Actions validation
