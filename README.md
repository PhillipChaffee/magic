# magic

<p align="center">
  <img src="assets/magic-banner.png" alt="magic — an open grimoire with a luminous geometric astrolabe diagram on an artisan drafting desk" width="100%" />
</p>

> *"Any sufficiently advanced technology is indistinguishable from magic."*
> — **Arthur C. Clarke**, Clarke's Third Law (*Science*, January 19, 1968; *Profiles of the Future*, rev. ed. 1973)

## The Basic Workflow

`magic` suggests skills by default. After you opt in, it chooses a workflow for each task. The diagram shows one possible path for a code change and uses `/sdd`, `/proof`, and `/shipping` as shorthand.

<p align="center">
  <picture>
    <source media="(max-width: 579px)" srcset="assets/workflow-diagram-phone.svg" />
    <source media="(max-width: 1199px)" srcset="assets/workflow-diagram-tablet.svg" />
    <img src="assets/workflow-diagram.svg" alt="Magic workflow. Opt In, then Route Task to Research or Architect and Plan. Continue to Execute and Prove, Review and Clean, Ship, then Reflect with /reflect." />
  </picture>
</p>

- **1. Opt in ([`magic-mode`](skills/magic-mode/SKILL.md), [`using-magic`](skills/using-magic/SKILL.md))** — Run `/magic-mode` or `/using-magic` to enable routing for this session, or [turn routing on for every session](#opt-in-to-routing).
- **2. Understand ([`research`](skills/research/SKILL.md), [`research-summary`](skills/research-summary/SKILL.md), [`how`](skills/how/SKILL.md), [`why`](skills/why/SKILL.md))** — For a question, the agent can stop at a cited answer. For deeper investigations, `/research` writes `docs/research/<topic>.md`.
- **3. Design ([`architect`](skills/architect/SKILL.md), [`writing-plans`](skills/writing-plans/SKILL.md))** — Use `/architect` to define types and module boundaries. For multi-step changes, `/writing-plans` turns a specification into a plan.
- **4. Execute ([`magic-mode`](skills/magic-mode/SKILL.md), [`subagent-driven-development`](skills/subagent-driven-development/SKILL.md))** — Small, fully specified edits skip routing. For larger changes, `/magic-mode` chooses among 23 playbooks. For independent tasks, you can use `/subagent-driven-development` to implement and review each one separately.
- **5. Prove ([`tdd`](skills/tdd/SKILL.md), [`proof-driven-development`](skills/proof-driven-development/SKILL.md))** — The agent verifies the change and uses TDD when requested or when a bug has a simple local test. For formal proofs, it selects a verification method ([Hoare/SMT](skills/proving-with-hoare-logic/SKILL.md), [Lean 4](skills/proving-with-dependent-types/SKILL.md), [TLA+/Kani](skills/model-checking-protocols-and-code/SKILL.md), [abstract interpretation](skills/analyzing-with-abstract-interpretation/SKILL.md), [spec audit](skills/auditing-proof-specifications/SKILL.md)).
- **6. Review ([`clean-code`](skills/clean-code/SKILL.md), [`interrogate`](skills/interrogate/SKILL.md), [`no-comments`](skills/no-comments/SKILL.md), [`unslop`](skills/unslop/SKILL.md))** — Even with routing off, `/clean-code` and `/make-pr-easy-to-review` help prepare PRs. Use `/interrogate` for an adversarial review.
- **7. Ship ([`make-pr-easy-to-review`](skills/make-pr-easy-to-review/SKILL.md), [`autopilot`](skills/autopilot/SKILL.md), [`shipping`](skills/magic-mode/playbooks/shipping.md))** — Use `/autopilot` to get a PR ready to merge. When you ask to ship, the Shipping playbook requires independent verification before each merge.
- **Reflect ([`reflect`](skills/reflect/SKILL.md))** — Run this at the end of a task to turn lessons from the session into suggested skill edits. You choose which ones to apply.
- **First-time walkthrough:** [The magic guide (`docs/magic-guide/README.md`)](docs/magic-guide/README.md) · **Full catalog:** [Catalog reference (`docs/CATALOG.md`)](docs/CATALOG.md) · **Configure model roles:** [`/setup-magic`](skills/setup-magic/SKILL.md) · **Ask what to run:** [`/magic-help`](skills/magic-help/SKILL.md)

## Installation

**Plugin** — Choose your tool to install `magic` with its [rules](rules/).

<details id="claude-code">
<summary><strong>Claude Code</strong></summary>

Register the marketplace and install the plugin:

```bash
/plugin marketplace add PhillipChaffee/magic
/plugin install magic@magic-dev
```

**Rules:** no setup step. The plugin's hooks add the rules to every session (at startup, and after a resume, a clear, or a compaction) and to every subagent. A cloud session gets them when the plugin is enabled for it, through your account or the repository's settings. Checked in a real session and a real subagent.

</details>

<details id="cursor">
<summary><strong>Cursor</strong></summary>

- **From GitHub:** Import the repository in **Customize → Plugins → From GitHub Repository** (or in **Dashboard → Plugins & MCPs → Add Marketplace → Import from Repo**), then install `magic`:

  ```text
  https://github.com/PhillipChaffee/magic
  ```

- **Local install:** Clone directly into `~/.cursor/plugins/local/magic` and reload Cursor:

  ```bash
  git clone https://github.com/PhillipChaffee/magic.git ~/.cursor/plugins/local/magic
  ```

**Rules:** no setup step. Cursor loads the kit's `rules/` folder as its own always-applied rules, in local agents and in cloud agents. Checked in one local and one cloud session. Not yet checked: whether a Cursor subagent gets the rules. If one does not follow a rule, name the rule in the task you give it.

</details>

<details id="codex">
<summary><strong>Codex</strong></summary>

1. Register the repository marketplace:

   ```bash
   codex plugin marketplace add PhillipChaffee/magic
   ```

2. Install `magic` from **Plugins** (`/plugins` in the Codex CLI or **Plugins Directory** in the Codex App).
3. Run `/hooks` and trust the plugin's two hooks. Codex does not run a plugin's hooks until you review them, and it asks again when the hook script changes.

**Rules:** they load only after step 3. The two hooks then add the rules to every session and every subagent. If you skip step 3, the skills work and the rules do not load. Not yet run in a real Codex session. Two limits come from the Codex documentation:

- It names plugin hooks as supported "for plugins installed manually in Codex desktop", and does not say whether they run for a plugin the CLI installs from a marketplace. If `/hooks` does not list the two hooks, copy the text of the files in [`rules/`](rules/) into `~/.codex/AGENTS.md`.
- Codex on the web does not deploy a plugin's hook scripts, so a cloud task does not get the rules. Copy the rule text into the repository's `AGENTS.md`.

</details>

<details id="opencode">
<summary><strong>OpenCode</strong></summary>

Add `magic` to your `opencode.json` (use `"plugins"` on OpenCode V2 or `"plugin"` on V1):

```json
{
  "plugins": ["magic@git+https://github.com/PhillipChaffee/magic.git"]
}
```

**Rules:** no setup step. The plugin adds the rules to the first message of every session and every child session. OpenCode has no hosted cloud agent. Covered by tests against a stand-in host; not yet run in a real OpenCode session.

</details>

<details id="pi">
<summary><strong>Pi</strong></summary>

Install `magic` as a Pi package (or run `pi -e /path/to/magic` for a local checkout):

```bash
pi install git:github.com/PhillipChaffee/magic
```

**Rules:** no setup step. The extension adds the rules at session start and after a compaction. Pi has no built-in subagents and no hosted cloud agent. Covered by tests against a stand-in host; not yet run in a real Pi session.

</details>

**Manual setup** — Use `~/.agents` for all projects or `.agents/` for one. Configure rules separately.

<details id="agents-directory-agents-or-agents">
<summary><strong><code>.agents</code> Directory</strong></summary>

Sync `magic` non-destructively into `~/.agents` (or clone directly to `~/.agents` / `.agents/`):

```bash
git clone https://github.com/PhillipChaffee/magic.git && cd magic && ./scripts/install.sh --target agents
```

**What works vs. what doesn't without a plugin:** `Cursor`, `Codex`, and `OpenCode` auto-discover `~/.agents/skills/` (and `.agents/skills/`), whereas `Claude Code` and `Pi` do not scan `~/.agents/` by default. Without native plugin installation or manual bridging, no harness runs `SessionStart` hooks, plugin injectors, or `~/.agents/rules/*.md`, so `MAGIC_ROUTING=always` does nothing there and the kit's rules do not load. Start each task with `/magic-mode`, and wire the rules by hand as the table below shows for your harness. The plugin install is the route that needs no wiring.

<details>
<summary><strong><code>.agents</code> directory CLI flags &amp; per-harness behavior</strong></summary>
<br />

| `./scripts/install.sh` Flag | Behavior | Touches Unmanaged Files in `~/.agents`? |
| --- | --- | --- |
| *(default)* | Copies managed skills (both `SKILL.md` and `skill.md`), assets, scripts, agents, rules, `agents.md`, and notices into `~/.agents`; records `.kit-stamp` | No (skips differing unstamped files) |
| `--dry-run` | Prints every `ADD`, `UPDATE`, `SKIP`, or `PRUNE` action without writing to disk | No |
| `--force` | Overwrites pre-existing unstamped files that differ from the kit source | Only colliding kit paths |
| `--prune` | Removes previously stamped files whose source was deleted from the kit | No |
| `--pull` | Reverse-syncs local edits on existing mapped files from `~/.agents` back into the repo working tree | No |
| `--uninstall` | Removes all paths listed in `.kit-stamp` and deletes `.kit-stamp` | No |

**Security boundary:** Never commit API keys, tokens, or private MCP configs. `models.json` and `.kit-stamp` stay local to `~/.agents/`.

| Harness | What Works from `~/.agents` Alone | What Does **Not** Work Without the Plugin (and How to Bridge Manually) |
| --- | --- | --- |
| **Cursor** | Auto-discovers `~/.agents/skills/` and `.agents/skills/` in local sessions | **No `sessionStart` hook**, **no `~/.agents/rules/*.md` or `agents.md`** (Cursor requires `.mdc` files in `~/.cursor/rules/`), **no named `agents/` registration**, and local `~/.agents/` is not mounted in Cloud Agents. |
| **Codex CLI / App** | Auto-discovers `~/.agents/skills/` and `.agents/skills/` | **No `~/.agents/rules/*.md` or `agents.md`** (Codex reads `~/.codex/AGENTS.md` and uses `~/.codex/rules/*.rules` for Starlark command allowlists, not Markdown rules). |
| **OpenCode (V1 & V2)** | Auto-discovers `~/.agents/skills/` and `.agents/skills/` | **No `.opencode/plugins/magic.js` bootstrap or V1/V2 tool-mapping injection**, and **no `~/.agents/rules/*.md` or `agents.md`** unless you add `"instructions": ["~/.agents/agents.md", "~/.agents/rules/*.md"]` to `opencode.json`. |
| **Claude Code** | *None by default* (Claude Code only scans `~/.claude/` and `.claude/`) | **No `SessionStart` hook, skills, agents, or rules** unless you symlink `~/.claude/{skills,agents,rules}` to `~/.agents/` and `@`-import `~/.agents/agents.md` in `~/.claude/CLAUDE.md`. |
| **Pi** | *None by default* (Pi does not scan `~/.agents/`) | **No `.pi/extensions/magic.ts` bootstrap, Pi tool mapping, or skills** unless installed as a Pi package (`pi install` or `pi -e`). |

</details>

</details>

**After installation** — Run [`/setup-magic`](docs/magic-guide/01-setup.md#pick-your-models) in chat to choose subagent models and a reasoning budget. Your choices apply to new chats.

<details id="opt-in-to-routing">
<summary><strong>Opt In to Routing</strong></summary>

Routing sends each task to its entry-point skill (`/magic-mode`, `/research`, `/proof-driven-development`, or the PR skills). It is off until you turn it on.

| How you opt in | Lasts | Works on |
| --- | --- | --- |
| Start a task with `/magic-mode` | The session, until you tell it to stop | Every harness |
| Set `MAGIC_ROUTING=always` in the environment your harness runs in | Every session. The plugin loads [`using-magic`](skills/using-magic/SKILL.md) at session start. | Plugin installs on Claude Code, OpenCode, and Pi, and on Codex after you trust its hooks |
| Add a line such as "For every task, read `~/.agents/skills/using-magic/SKILL.md` and follow it" to your instruction file (`CLAUDE.md`, `AGENTS.md`). Use the path where the kit is installed. The skill is user-invoked, so the agent cannot load it by name. | Every session | Every harness, including Cursor, Codex, and bare `.agents` installs. On Cursor, put the line in an always-applied rule. |

On Claude Code, set the variable in the `env` block of `settings.json`:

```json
{
  "env": { "MAGIC_ROUTING": "always" }
}
```

Without any of these, the agent names the skills that fit at the end of its reply and does not run them. It stops to ask only when a suggestion would change its next step. Two kinds of skill still run on their own. The principles apply whenever their situation comes up. `/clean-code` and `/make-pr-easy-to-review` run on any task that opens or updates a PR.

</details>

## Catalog

Try a skill in chat, even with routing off. Ask [`/magic-help`](skills/magic-help/SKILL.md) for a prompt that fits your task.

- **What did I miss?** [`/ketchup`](skills/ketchup/SKILL.md) recaps this chat. [`/recall`](skills/recall/SKILL.md) follows a topic across chats and PRs.
- **Can I review five decisions at once?** [`/help-me-decide`](skills/help-me-decide/SKILL.md) puts the options on one page.
- **Can I audit an overnight run?** [`/show-me-your-work`](skills/show-me-your-work/SKILL.md) logs decisions and links to evidence as the agent works.
- **Can we try both designs?** [`/arena`](skills/arena/SKILL.md) compares alternatives and combines the best parts.
- **What could this rename break?** [`/blast-radius`](skills/blast-radius/SKILL.md) tests how the change affects code outside the diff.
- **Is checkout really 30% faster?** [`/benchmark-checklist`](skills/benchmark-checklist/SKILL.md) checks for noise, errors, and skipped work.
- **Can a canceled order still ship?** [`/statechart`](skills/statechart/SKILL.md) diagrams the order flow and shows how that could happen.
- **Can you animate this lesson?** [`/manim-teaching-video`](skills/manim-teaching-video/SKILL.md) renders a narrated video with Manim.
- **Can I create my own skills?** [`/writing-skills`](skills/writing-skills/SKILL.md) writes or revises a skill and tests whether agents follow it.
- **Do agents keep making the same mistake?** [`/correct`](skills/correct/SKILL.md) changes your code or adds a check to catch it.
- **What can we learn from this session?** [`/reflect`](skills/reflect/SKILL.md) proposes changes to existing skills for your approval.

### Browse the kit

<details>
<summary><strong>54 task skills</strong> · Find the right command</summary>

- **Setup and routing** [`/setup-magic`](skills/setup-magic/SKILL.md) · [`/magic-help`](skills/magic-help/SKILL.md) · [`/magic-suggest`](skills/magic-suggest/SKILL.md) · [`/using-magic`](skills/using-magic/SKILL.md) · [`/magic-mode`](skills/magic-mode/SKILL.md)
- **Clarify a request** [`/in-your-own-words`](skills/in-your-own-words/SKILL.md) · [`/sharpen`](skills/sharpen/SKILL.md)
- **Catch up** [`/ketchup`](skills/ketchup/SKILL.md) · [`/ketchup-video`](skills/ketchup-video/SKILL.md) · [`/recall`](skills/recall/SKILL.md)
- **Review decisions** [`/help-me-decide`](skills/help-me-decide/SKILL.md)
- **Understand code** [`/how`](skills/how/SKILL.md) · [`/why`](skills/why/SKILL.md) · [`/teach`](skills/teach/SKILL.md)
- **Research a question** [`/research`](skills/research/SKILL.md) · [`/research-summary`](skills/research-summary/SKILL.md)
- **Design and plan** [`/architect`](skills/architect/SKILL.md) · [`/writing-plans`](skills/writing-plans/SKILL.md)
- **Delegate work** [`/subagent-driven-development`](skills/subagent-driven-development/SKILL.md) · [`/arena`](skills/arena/SKILL.md) · [`/swarm`](skills/swarm/SKILL.md)
- **Run a custom workflow** [`/figure-it-out`](skills/figure-it-out/SKILL.md)
- **Keep a decision log** [`/show-me-your-work`](skills/show-me-your-work/SKILL.md)
- **Review a change** [`/interrogate`](skills/interrogate/SKILL.md) · [`/blast-radius`](skills/blast-radius/SKILL.md) · [`/thermo-nuclear-code-quality-review`](skills/thermo-nuclear-code-quality-review/SKILL.md)
- **Fix a bug test-first** [`/tdd`](skills/tdd/SKILL.md)
- **Verify a speedup** [`/benchmark-checklist`](skills/benchmark-checklist/SKILL.md)
- **Test a running app** [`/create-verification-skill`](skills/create-verification-skill/SKILL.md) · [`/maintain-verification-skill`](skills/maintain-verification-skill/SKILL.md)
- **Choose a proof method** [`/proof-driven-development`](skills/proof-driven-development/SKILL.md)
- **Check a model** [`/model-checking-protocols-and-code`](skills/model-checking-protocols-and-code/SKILL.md) · [`/statechart`](skills/statechart/SKILL.md)
- **Prove a property** [`/proving-with-hoare-logic`](skills/proving-with-hoare-logic/SKILL.md) · [`/proving-with-dependent-types`](skills/proving-with-dependent-types/SKILL.md)
- **Check for runtime errors** [`/analyzing-with-abstract-interpretation`](skills/analyzing-with-abstract-interpretation/SKILL.md)
- **Audit a proof** [`/auditing-proof-specifications`](skills/auditing-proof-specifications/SKILL.md)
- **Save formal checks** [`/create-formal-verification-skill`](skills/create-formal-verification-skill/SKILL.md) · [`/maintain-formal-verification-skill`](skills/maintain-formal-verification-skill/SKILL.md)
- **Clean up code** [`/clean-code`](skills/clean-code/SKILL.md) · [`/no-comments`](skills/no-comments/SKILL.md)
- **Prepare a PR** [`/make-pr-easy-to-review`](skills/make-pr-easy-to-review/SKILL.md) · [`/autopilot`](skills/autopilot/SKILL.md)
- **Write and edit** [`/technical-writing`](skills/technical-writing/SKILL.md) · [`/simple-english`](skills/simple-english/SKILL.md) · [`/unslop`](skills/unslop/SKILL.md) · [`/bro`](skills/bro/SKILL.md)
- **Animate a lesson** [`/manim-teaching-video`](skills/manim-teaching-video/SKILL.md)
- **Create skills and rules** [`/writing-skills`](skills/writing-skills/SKILL.md) · [`/writing-rules`](skills/writing-rules/SKILL.md)
- **Learn from past sessions** [`/automate-me`](skills/automate-me/SKILL.md) · [`/reflect`](skills/reflect/SKILL.md)
- **Prevent recurring mistakes** [`/correct`](skills/correct/SKILL.md)
- **Build a Grok Bot interface** [`/make-bot-ui`](skills/make-bot-ui/SKILL.md)

</details>

<details>
<summary><strong>23 playbooks</strong> · What <code>/magic-mode</code> runs</summary>

Describe the goal to `/magic-mode`. It picks a playbook for the job.

- **Investigate** [answer a question](skills/magic-mode/playbooks/investigation.md) · [diagnose a live issue](skills/magic-mode/playbooks/runtime-forensics.md) · [analyze a trace](skills/magic-mode/playbooks/trace-forensics.md)
- **Build** [add a feature](skills/magic-mode/playbooks/feature.md) · [fix a bug](skills/magic-mode/playbooks/bug-fix.md) · [refactor](skills/magic-mode/playbooks/refactoring.md) · [prototype](skills/magic-mode/playbooks/prototype.md) · [match an existing UI](skills/magic-mode/playbooks/visual-parity.md)
- **Optimize** [fix a slowdown](skills/magic-mode/playbooks/perf-issue.md) · [improve a metric over repeated runs](skills/magic-mode/playbooks/hillclimb.md)
- **Manage PRs** [open a PR](skills/magic-mode/playbooks/opening-a-pr.md) · [resolve reviews and CI failures](skills/magic-mode/playbooks/babysit.md) · [verify and ship](skills/magic-mode/playbooks/shipping.md)
- **Coordinate work** [plan several phases](skills/magic-mode/playbooks/multi-phase-plan.md) · [run to a clear goal](skills/magic-mode/playbooks/autonomous-run.md) · [coordinate a project](skills/magic-mode/playbooks/orchestrate.md)
- **Handle a queue of PRs** [prepare a stack for review](skills/magic-mode/playbooks/autopilot-stack.md) · [take independent PRs through merge](skills/magic-mode/playbooks/autopilot-full.md)
- **Manage sessions** [pause safely](skills/magic-mode/playbooks/pause-safely.md) · [resume work](skills/magic-mode/playbooks/session-pickup.md) · [clean up worktrees](skills/magic-mode/playbooks/worktree-cleanup.md)
- **Develop skills** [author a skill](skills/magic-mode/playbooks/authoring-a-skill.md) · [evaluate a change](skills/magic-mode/playbooks/eval.md)

</details>

<details>
<summary><strong>25 engineering principles</strong> · How agents decide</summary>

These [engineering principles](docs/magic-guide/08-principles.md) guide the agent when a task calls for them.

- **Core** [take a step back](skills/principle-take-a-step-back/SKILL.md) · [laziness protocol](skills/principle-laziness-protocol/SKILL.md) · [foundational thinking](skills/principle-foundational-thinking/SKILL.md) · [redesign from first principles](skills/principle-redesign-from-first-principles/SKILL.md) · [attack the premise](skills/principle-attack-the-premise/SKILL.md) · [subtract before you add](skills/principle-subtract-before-you-add/SKILL.md) · [minimize reader load](skills/principle-minimize-reader-load/SKILL.md) · [outcome oriented execution](skills/principle-outcome-oriented-execution/SKILL.md) · [experience first](skills/principle-experience-first/SKILL.md) · [exhaust the design space](skills/principle-exhaust-the-design-space/SKILL.md) · [build the lever](skills/principle-build-the-lever/SKILL.md)
- **Architecture** [model the domain](skills/principle-model-the-domain/SKILL.md) · [boundary discipline](skills/principle-boundary-discipline/SKILL.md) · [type system discipline](skills/principle-type-system-discipline/SKILL.md) · [make operations idempotent](skills/principle-make-operations-idempotent/SKILL.md) · [migrate callers then delete legacy APIs](skills/principle-migrate-callers-then-delete-legacy-apis/SKILL.md) · [separate before serializing shared state](skills/principle-separate-before-serializing-shared-state/SKILL.md)
- **Verification** [prove it works](skills/principle-prove-it-works/SKILL.md) · [fix root causes](skills/principle-fix-root-causes/SKILL.md) · [sequence verifiable units](skills/principle-sequence-verifiable-units/SKILL.md) · [test behavior not implementation](skills/principle-test-behavior-not-implementation/SKILL.md) · [explain the number](skills/principle-explain-the-number/SKILL.md)
- **Delegation** [guard the context window](skills/principle-guard-the-context-window/SKILL.md) · [never block on the human](skills/principle-never-block-on-the-human/SKILL.md)
- **Learning from mistakes** [encode lessons in structure](skills/principle-encode-lessons-in-structure/SKILL.md)

</details>

<details>
<summary><strong>7 specialist agents</strong> · Who does what</summary>

- Run a playbook assignment with [`magic-agent`](agents/magic-agent/agent.md).
- Review code comments with [`comment-sicko`](agents/comment-sicko/agent.md).
- Plan an investigation with [`research-planner`](agents/research-planner/agent.md).
- Split research by depth across [`researcher-lite`](agents/researcher-lite/agent.md), [`researcher-mid`](agents/researcher-mid/agent.md), and [`researcher-deep`](agents/researcher-deep/agent.md).
- Combine evidence and resolve conflicting sources with [`research-synthesizer`](agents/research-synthesizer/agent.md).

</details>

<details>
<summary><strong>6 rules</strong> · What the plugin adds to every session</summary>

- [Check official sources for tool and API questions](rules/look-it-up.md)
- [Set up new repositories](rules/new-repo-setup.md)
- [Keep waits short during background work](rules/sleeps-and-polling.md)
- [Write large files in smaller chunks](rules/large-file-creation.md)
- [Follow search, test, and commit conventions](rules/conventions.md)
- [Suggest skills that fit the task](rules/suggest-skills.md)

</details>

[Full catalog](docs/CATALOG.md) · [More example prompts](docs/magic-guide/10-recipes-and-pitfalls.md)

## Acknowledgments

`magic` stands on the shoulders of several open-source agent frameworks whose ideas, skills, playbooks, and plugin infrastructure were borrowed, combined, and augmented here. Huge thanks to their creators and maintainers:

- **[pstack](https://github.com/cursor/plugins/tree/main/pstack) by Lauren Tan (`@poteto`)** — The heart of the execution engine (adapted here as `/magic-mode`, `/magic-help`, `/setup-magic`, `magic-agent`, and `docs/magic-guide/`): all 23 execution playbooks, the 24 `principle-*` skills, the situational engineering and review skills (such as `/how`, `/why`, `/architect`, `/arena`, `/interrogate`, and `/statechart`), the `magic-agent` and `comment-sicko` sub-agents, and the walkthrough guide. Augmented here with vendor-neutral harness, model-role, and forge adapters so the entire stack runs outside Cursor too.
- **[Superpowers](https://github.com/obra/superpowers) by Jesse Vincent (`@obra`) and [Prime Radiant](https://primeradiant.com)** — The multi-harness plugin and zero-fork session-start bootstrap architecture (`hooks/run-hook.cmd`, `hooks/session-start`, `.opencode/plugins/magic.js`, `.pi/extensions/magic.ts`, and the Claude Code, Cursor, and Codex plugin manifests), plus the `/writing-skills`, `/writing-plans`, and `/subagent-driven-development` workflows.
- **[cursor-team-kit](https://github.com/cursor/plugins) by Cursor** — The `/make-pr-easy-to-review` and `/thermo-nuclear-code-quality-review` PR review and maintainability audit skills.
- **[SimpleEnglish](https://github.com/AminBlg/SimpleEnglish) by Amin Boulouma (`@AminBlg`)** — The `/simple-english` plain-language writing, rewriting, and ASD-STE100 Issue 9 verification skill and reference tables.
- **[mattpocock/skills](https://github.com/mattpocock/skills) by Matt Pocock** — Inspiration for spec-first grilling and vertical-slice planning workflows.

Full upstream commit hashes, provenance notes, and MIT license notices are preserved in [`THIRD-PARTY-NOTICES.md`](THIRD-PARTY-NOTICES.md).

## Verification & CI Gates

```sh
./scripts/validate.sh
python3 -m unittest discover -s tests
node --test tests/*.test.mjs
```

| Gate | Command / Tool | What It Verifies |
| --- | --- | --- |
| **Kit Structure & Contract** | `./scripts/validate.sh` | Frontmatter keys, cross-skill/agent/rule links, and zero vendor model slugs, Cursor fields, or forge CLIs |
| **Installer Sandbox Suite** | `python3 -m unittest discover -s tests` | Byte-identical install, executable bit preservation, `SKILL.md`/`skill.md` parity, `--dry-run`, `--prune`, `--uninstall` |
| **CLI & Skill Safety Suite** | `node --test tests/*.test.mjs` | Worktree dirty/untracked/ignored hold gates, statechart path confinement, proof cheat scanner, plugin manifests/hooks, and flowchart rendering |
| **Repo Hygiene CI (`validate.yml`)** | `typos` · `markdownlint-cli2` · `lychee` · `gitleaks` · `jscpd` · `shellcheck` · `shfmt` · `yamllint` · `actionlint` | Zero typos, clean Markdown, live links, zero secrets, `< 5%` code duplication, and clean shell/workflow scripts |

### Run evals against the kit

[`skill-evals`](https://github.com/PhillipChaffee/skill-evals) is installed as a dev dependency. It runs prompts in a real harness with the kit loaded and scores each run from 0 to 1. The kit has no eval cases yet; put them in `evals/cases/`, where `skill-evals` looks by default.

```sh
npm install
npm run evals -- check   # which harnesses work on this machine
npm run evals -- score   # score this checkout, once cases exist
```

Every run is unattended and has full permissions in its harness, so only run prompts you wrote or read. See the [`skill-evals` docs](https://phillipchaffee.github.io/skill-evals/docs/) for the case format and the flags.
