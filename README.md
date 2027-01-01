# magic

Magic gives coding agents reusable instructions called **skills**. Use them to explore code, fix bugs, and review pull requests (PRs).

[Install](#installation) · [Browse the kit](#catalog) · [Read the guide](docs/magic-guide/README.md)

<p align="center">
  <img src="assets/magic-banner.png" alt="An open book beneath a glowing astrolabe" width="100%" />
</p>

> *"Any sufficiently advanced technology is indistinguishable from magic."*<br>Arthur C. Clarke, Clarke's Third Law

## The Basic Workflow

Use your coding agent as you normally would. When a magic skill could help, your agent suggests it at the end of its response.

After a code change, for example, you might see this suggestion.

> [`/blast-radius`](skills/blast-radius/SKILL.md) would check whether this change breaks anything elsewhere in your codebase.

You can run the suggested skill, request a different one, or ignore the suggestion.

**Want magic to handle the entire workflow?** Start your request with [`/magic-mode`](skills/magic-mode/SKILL.md). Your agent will choose the appropriate skills, plan the work, and verify the results.

> `/magic-mode` The CSV export lists each order twice. Fix it and test that each order appears once.

The diagram below shows one possible workflow for a code change.

<p align="center">
  <picture>
    <source media="(max-width: 579px)" srcset="assets/workflow-diagram-phone.svg" />
    <source media="(max-width: 1199px)" srcset="assets/workflow-diagram-tablet.svg" />
    <img src="assets/workflow-diagram.svg" alt="Start a task. The agent chooses whether to research the problem or plan the change. It then makes, verifies, and reviews the change. Ask it to ship, then reflect on the work." />
  </picture>
</p>

The diagram shortens [`/subagent-driven-development`](skills/subagent-driven-development/SKILL.md) to `/sdd` and [`/proof-driven-development`](skills/proof-driven-development/SKILL.md) to `/proof`. Use the full names in chat. `/shipping` means asking the agent to ship the PR.

- **1. Start a task** · Use [`/magic-mode`](skills/magic-mode/SKILL.md) with your request, [`/using-magic`](skills/using-magic/SKILL.md) for this chat, or [enable automatic skill selection for every chat](#enable-automatic-skill-selection).
- **2. Understand** · Ask [`/how`](skills/how/SKILL.md) to trace the code or [`/why`](skills/why/SKILL.md) to explain a past decision. [`/research`](skills/research/SKILL.md) saves detailed reports in `docs/research/`. [`/research-summary`](skills/research-summary/SKILL.md) gives you the key findings and sources.
- **3. Design** · [`/architect`](skills/architect/SKILL.md) maps out which modules need to change and how they fit together. [`/writing-plans`](skills/writing-plans/SKILL.md) breaks the work into testable steps.
- **4. Execute** · [`/magic-mode`](skills/magic-mode/SKILL.md) handles small edits directly. For larger changes it chooses a step-by-step plan called a **playbook**. [`/subagent-driven-development`](skills/subagent-driven-development/SKILL.md) assigns independent tasks to other agents, called **subagents**.
- **5. Prove** · For the CSV bug, [`/tdd`](skills/tdd/SKILL.md) writes a test that fails before the fix and passes afterward. Use [`/proof-driven-development`](skills/proof-driven-development/SKILL.md) to prove a requirement holds for every case within a defined scope.
- **6. Review** · [`/interrogate`](skills/interrogate/SKILL.md) looks for bugs it can reproduce. [`/clean-code`](skills/clean-code/SKILL.md) simplifies the changes, [`/no-comments`](skills/no-comments/SKILL.md) removes unnecessary comments, and [`/unslop`](skills/unslop/SKILL.md) edits awkward prose.
- **7. Ship** · [`/make-pr-easy-to-review`](skills/make-pr-easy-to-review/SKILL.md) prepares the PR. [`/autopilot`](skills/autopilot/SKILL.md) addresses review comments and failed checks, then stops before merging. When you ask to [ship](skills/magic-mode/playbooks/shipping.md), a separate agent verifies each PR before the merge.
- **Reflect** · After a task, [`/reflect`](skills/reflect/SKILL.md) proposes edits to existing skills based on this chat. You decide which edits to apply to a personal or project copy.

## Installation

**Plugin** · Choose your tool to install the skills and six [rules](rules/) that guide your agent.

This README uses `/name` for skills. Open your tool below to see how to run `/setup-magic` and other skills in chat.

<details id="claude-code">
<summary><strong>Claude Code</strong></summary>

In Claude Code, run these commands one at a time.

```text
/plugin marketplace add PhillipChaffee/magic
/plugin install magic@magic-dev
```

**In a new chat**, type `/magic:setup-magic`.

**Rules load automatically** for chats and subagents, including after you resume or clear a chat. For cloud sessions, enable the plugin in your account or repository settings.

*Tested in a live chat and a subagent.*

</details>

<details id="cursor">
<summary><strong>Cursor</strong></summary>

Choose one installation method.

- **From GitHub.** Open **Customize → Plugins → From GitHub Repository** or **Dashboard → Plugins & MCPs → Add Marketplace → Import from Repo**. Import the following URL, then install `magic`.

  ```text
  https://github.com/PhillipChaffee/magic
  ```

- **Local install.** Run this command in your terminal, then reload Cursor.

  ```bash
  git clone https://github.com/PhillipChaffee/magic.git ~/.cursor/plugins/local/magic
  ```

**In chat**, type `/` and select `setup-magic`.

**Rules load automatically** for local and cloud agents. If a subagent misses a rule, include the rule in its task.

*Tested in local and cloud chats. Subagents remain untested.*

</details>

<details id="codex">
<summary><strong>Codex</strong></summary>

1. In your terminal, register the marketplace.

   ```bash
   codex plugin marketplace add PhillipChaffee/magic
   ```

2. Install `magic` from `/plugins` in the Codex CLI or from **Plugins Directory** in the app.
3. Open `/hooks` in the CLI to review the two scripts that load rules for chats and subagents. Trust them if you approve. Codex asks again when either script changes.

**In the Codex CLI**, type `$` and select `setup-magic`.

**Skills work without hooks.** If the scripts cannot run, copy the text from [`rules/`](rules/) into your instructions.

- **Hooks missing?** Use `~/.codex/AGENTS.md`.
- **Cloud tasks** skip plugin scripts. Use the repository's `AGENTS.md`.

*This setup still needs a live test in Codex.*

</details>

<details id="opencode">
<summary><strong>OpenCode</strong></summary>

Add `magic` to `opencode.json`. Use `"plugins"` on V2 as shown, or `"plugin"` on V1. Keep any existing entries.

```json
{
  "plugins": ["magic@git+https://github.com/PhillipChaffee/magic.git"]
}
```

**In chat**, mention `@setup-magic` in OpenCode V2. In V1, ask the agent to load the `setup-magic` skill.

**Rules load automatically** in the first message of each chat, including chats started by another agent.

*Tested with a simulation of OpenCode only.*

</details>

<details id="pi">
<summary><strong>Pi</strong></summary>

In your terminal, install the Pi package.

```bash
pi install git:github.com/PhillipChaffee/magic
```

For a local checkout, run `pi -e /path/to/magic` instead.

**In a new chat**, type `/skill:setup-magic`.

**Rules load automatically** at startup and after Pi condenses the chat history. Without a subagent extension, Pi handles tasks in the current chat.

*Tested with a simulation of Pi only.*

</details>

**Manual installation** · Use `~/.agents/` for all projects or `.agents/` for one. Configure rules separately.

<details id="agents-directory-agents-or-agents">
<summary><strong>Install in <code>.agents</code></strong></summary>

**For all projects**, run the following in a terminal. The installer skips conflicting files it does not manage.

```bash
git clone https://github.com/PhillipChaffee/magic.git &&
  cd magic &&
  ./scripts/install.sh --target agents
```

**For one project**, clone the kit into an empty `.agents/` directory at the project root. If you already have `.agents/`, add the kit's skills to `.agents/skills/` without overwriting your own.

### Set up your tool

A directory install runs no plugin hooks. You can still use individual skills or start a task with `/magic-mode`.

- **Cursor** finds local skills. Put always-applied `.mdc` rules in `~/.cursor/rules/`. Cloud agents cannot read your local files.
- **Codex** finds the skills. Copy the text from [`rules/`](rules/) into `~/.codex/AGENTS.md` or the project's `AGENTS.md`.
- **OpenCode** finds the skills. For global rules, add `"instructions": ["~/.agents/agents.md", "~/.agents/rules/*.md"]` to `opencode.json`.
- **Claude Code** looks in `~/.claude/` or `.claude/`. Link the kit's `skills`, `agents`, and `rules` directories there. For global installs, add `@~/.agents/agents.md` to `~/.claude/CLAUDE.md`. Use `/setup-magic` for this installation.
- **Pi** [finds the skills](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/skills.md) in both locations starting with version 0.54.0. Install the Pi package to load the rules automatically.

### Installer options

`./scripts/install.sh` tracks managed files in `~/.agents/.kit-stamp`.

- `--dry-run` previews changes without applying them.
- `--force` overwrites conflicting files, including ones you created.
- `--prune` removes managed files that the kit no longer includes.
- `--pull` copies edits from `~/.agents/` back to the repository. This overwrites the corresponding files in your checkout.
- `--uninstall` deletes every file listed in `.kit-stamp` and the stamp itself.

Keep `models.json` and `.kit-stamp` in `~/.agents/`. Never commit API keys, tokens, or private MCP configuration files.

</details>

**After installation** · Run [`/setup-magic`](docs/magic-guide/01-setup.md#pick-your-models) in chat to choose the models and reasoning effort for delegated tasks. Start a new chat to use your choices. Skip this step to keep the defaults.

**Try it** · Ask [`/magic-help`](skills/magic-help/SKILL.md) `Which skill can review my changes?` It suggests a prompt. You decide when to send it and start the review.

<details id="enable-automatic-skill-selection">
<summary><strong>Enable Automatic Skill Selection</strong></summary>

With automatic skill selection on, the agent can pick `/research` for an investigation or `/magic-mode` for a bug fix. You can still choose a specific skill.

- **For one task**, start your request with `/magic-mode`. Some tools attach the skill to a single message.
- **For this chat**, use [`/using-magic`](skills/using-magic/SKILL.md). To turn it off, ask the agent to stop choosing skills for you.
- **For every chat with the plugin**, set `MAGIC_ROUTING=always` in the environment that starts Claude Code, OpenCode, or Pi. In Codex, also trust the hooks. In Cursor, use the instruction file method below.

In Claude Code, put the setting in the `env` block of `settings.json`.

```json
{
  "env": { "MAGIC_ROUTING": "always" }
}
```

**Using Cursor or a manual install?** To let the agent choose skills in every chat, add the following line to your tool's startup instructions, such as `AGENTS.md` or `CLAUDE.md`. In Cursor, use an always-applied rule. Adjust the path to match your installation.

> For every task, read `~/.agents/skills/using-magic/SKILL.md` and follow it.

**With automatic selection off**, the agent still suggests skills when the rules are loaded. Engineering principles still apply. For new or updated PRs, `/make-pr-easy-to-review` prepares the PR and `/clean-code` checks any code changes.

</details>

## Catalog

Pick a question that sounds like yours. You can use any of these skills directly, even with automatic selection off.

- **What did I miss?** [`/ketchup`](skills/ketchup/SKILL.md) recaps changes since your last message. [`/recall`](skills/recall/SKILL.md) finds where you left off across chats and PRs.
- **Can I review several decisions at once?** [`/help-me-decide`](skills/help-me-decide/SKILL.md) puts the options and evidence on one page.
- **Can I see what the agent did overnight?** Start [`/show-me-your-work`](skills/show-me-your-work/SKILL.md) before you step away. It records what the agent decided, why, and what happened.
- **Can we try both designs?** [`/arena`](skills/arena/SKILL.md) builds alternatives, compares them, and combines the parts that work best.
- **What could this rename break?** [`/blast-radius`](skills/blast-radius/SKILL.md) tests whether code that uses the old name still works.
- **Is checkout really 30% faster?** [`/benchmark-checklist`](skills/benchmark-checklist/SKILL.md) checks that both versions did the same work and the speedup holds across runs.
- **Can a canceled order still ship?** [`/statechart`](skills/statechart/SKILL.md) diagrams how orders move through your system. If it finds a way to ship after cancellation, it shows the exact steps.
- **Can you animate this lesson?** [`/manim-teaching-video`](skills/manim-teaching-video/SKILL.md) turns an explanation into a narrated animation using Manim.
- **Can I teach my agent a new skill?** [`/writing-skills`](skills/writing-skills/SKILL.md) creates or revises the instructions and tests whether agents follow them.
- **Do agents keep making the same mistake?** [`/correct`](skills/correct/SKILL.md) changes your code to prevent it or adds a check that catches it.
- **What can we learn from this chat?** [`/reflect`](skills/reflect/SKILL.md) proposes changes to existing skills. It needs your approval for edits and can file follow-up tasks in your team's tracker automatically.

### Browse the kit

<details>
<summary><strong>54 task skills</strong> · Choose a skill by task</summary>

- **Set up magic and choose skills** [`/setup-magic`](skills/setup-magic/SKILL.md) · [`/magic-help`](skills/magic-help/SKILL.md) · [`/magic-suggest`](skills/magic-suggest/SKILL.md) · [`/using-magic`](skills/using-magic/SKILL.md) · [`/magic-mode`](skills/magic-mode/SKILL.md)
- **Clarify a request or improve a prompt** [`/in-your-own-words`](skills/in-your-own-words/SKILL.md) · [`/sharpen`](skills/sharpen/SKILL.md)
- **Catch up** [`/ketchup`](skills/ketchup/SKILL.md) · [`/ketchup-video`](skills/ketchup-video/SKILL.md) · [`/recall`](skills/recall/SKILL.md)
- **Compare options and decide** [`/help-me-decide`](skills/help-me-decide/SKILL.md)
- **Understand code** [`/how`](skills/how/SKILL.md) · [`/why`](skills/why/SKILL.md) · [`/teach`](skills/teach/SKILL.md)
- **Research a question** [`/research`](skills/research/SKILL.md) · [`/research-summary`](skills/research-summary/SKILL.md)
- **Design and plan** [`/architect`](skills/architect/SKILL.md) · [`/writing-plans`](skills/writing-plans/SKILL.md)
- **Split work across agents** [`/subagent-driven-development`](skills/subagent-driven-development/SKILL.md) · [`/arena`](skills/arena/SKILL.md) · [`/swarm`](skills/swarm/SKILL.md)
- **Design a custom playbook** [`/figure-it-out`](skills/figure-it-out/SKILL.md)
- **Keep a decision log** [`/show-me-your-work`](skills/show-me-your-work/SKILL.md)
- **Review a change** [`/interrogate`](skills/interrogate/SKILL.md) · [`/blast-radius`](skills/blast-radius/SKILL.md) · [`/thermo-nuclear-code-quality-review`](skills/thermo-nuclear-code-quality-review/SKILL.md)
- **Write a failing test before fixing a bug** [`/tdd`](skills/tdd/SKILL.md)
- **Verify a speedup** [`/benchmark-checklist`](skills/benchmark-checklist/SKILL.md)
- **Create or update a skill that tests your app** [`/create-verification-skill`](skills/create-verification-skill/SKILL.md) · [`/maintain-verification-skill`](skills/maintain-verification-skill/SKILL.md)
- **Choose a proof method** [`/proof-driven-development`](skills/proof-driven-development/SKILL.md)
- **Find sequences of events that break a rule** [`/model-checking-protocols-and-code`](skills/model-checking-protocols-and-code/SKILL.md) · [`/statechart`](skills/statechart/SKILL.md)
- **Prove that code meets a requirement** [`/proving-with-hoare-logic`](skills/proving-with-hoare-logic/SKILL.md) · [`/proving-with-dependent-types`](skills/proving-with-dependent-types/SKILL.md)
- **Check for runtime errors** [`/analyzing-with-abstract-interpretation`](skills/analyzing-with-abstract-interpretation/SKILL.md)
- **Check that a proof covers the intended claim** [`/auditing-proof-specifications`](skills/auditing-proof-specifications/SKILL.md)
- **Create or update a formal verification skill** [`/create-formal-verification-skill`](skills/create-formal-verification-skill/SKILL.md) · [`/maintain-formal-verification-skill`](skills/maintain-formal-verification-skill/SKILL.md)
- **Clean up code** [`/clean-code`](skills/clean-code/SKILL.md) · [`/no-comments`](skills/no-comments/SKILL.md)
- **Prepare a PR** [`/make-pr-easy-to-review`](skills/make-pr-easy-to-review/SKILL.md) · [`/autopilot`](skills/autopilot/SKILL.md)
- **Write and edit technical explanations** [`/technical-writing`](skills/technical-writing/SKILL.md) · [`/simple-english`](skills/simple-english/SKILL.md) · [`/unslop`](skills/unslop/SKILL.md) · [`/bro`](skills/bro/SKILL.md)
- **Animate a lesson** [`/manim-teaching-video`](skills/manim-teaching-video/SKILL.md)
- **Create or revise skills and rules** [`/writing-skills`](skills/writing-skills/SKILL.md) · [`/writing-rules`](skills/writing-rules/SKILL.md)
- **Turn your working style into a skill** [`/automate-me`](skills/automate-me/SKILL.md)
- **Improve skills after a task** [`/reflect`](skills/reflect/SKILL.md)
- **Prevent recurring mistakes** [`/correct`](skills/correct/SKILL.md)
- **Build a Grok Bot interface** [`/make-bot-ui`](skills/make-bot-ui/SKILL.md)

</details>

<details>
<summary><strong>23 playbooks</strong> · Step-by-step plans for common tasks</summary>

Give `/magic-mode` a goal and a way to check it. The agent picks a playbook and adds its steps to the task list.

- **Investigate** [answer a question](skills/magic-mode/playbooks/investigation.md) · [diagnose a live issue](skills/magic-mode/playbooks/runtime-forensics.md) · [analyze a trace](skills/magic-mode/playbooks/trace-forensics.md)
- **Build** [add a feature](skills/magic-mode/playbooks/feature.md) · [fix a bug](skills/magic-mode/playbooks/bug-fix.md) · [refactor](skills/magic-mode/playbooks/refactoring.md) · [prototype](skills/magic-mode/playbooks/prototype.md) · [match an existing UI](skills/magic-mode/playbooks/visual-parity.md)
- **Optimize** [fix a slowdown](skills/magic-mode/playbooks/perf-issue.md) · [improve a metric over repeated runs](skills/magic-mode/playbooks/hillclimb.md)
- **Manage PRs** [open a PR](skills/magic-mode/playbooks/opening-a-pr.md) · [address review comments and failing checks](skills/magic-mode/playbooks/babysit.md) · [verify and ship](skills/magic-mode/playbooks/shipping.md)
- **Coordinate work** [plan several phases](skills/magic-mode/playbooks/multi-phase-plan.md) · [work until a specific check passes](skills/magic-mode/playbooks/autonomous-run.md) · [coordinate a project](skills/magic-mode/playbooks/orchestrate.md)
- **Handle a queue of PRs** [prepare dependent PRs for review](skills/magic-mode/playbooks/autopilot-stack.md) · [verify and merge independent PRs](skills/magic-mode/playbooks/autopilot-full.md)
- **Manage sessions** [pause safely](skills/magic-mode/playbooks/pause-safely.md) · [resume work](skills/magic-mode/playbooks/session-pickup.md) · [clean up worktrees](skills/magic-mode/playbooks/worktree-cleanup.md)
- **Develop skills** [write or update a skill](skills/magic-mode/playbooks/authoring-a-skill.md) · [test how a skill change affects an agent](skills/magic-mode/playbooks/eval.md)

</details>

<details>
<summary><strong>25 engineering principles</strong> · How the agent makes decisions</summary>

The agent applies these principles when they fit the task. The [guide](docs/magic-guide/08-principles.md) shows how to request one by name.

- **Choosing an approach** [recheck the goal](skills/principle-take-a-step-back/SKILL.md) · [make the smallest change that works](skills/principle-laziness-protocol/SKILL.md) · [choose the core data structures first](skills/principle-foundational-thinking/SKILL.md) · [rethink the design when requirements change](skills/principle-redesign-from-first-principles/SKILL.md) · [test the assumption behind failed fixes](skills/principle-attack-the-premise/SKILL.md) · [remove unused code first](skills/principle-subtract-before-you-add/SKILL.md) · [make code easy to follow](skills/principle-minimize-reader-load/SKILL.md) · [plan for the final design](skills/principle-outcome-oriented-execution/SKILL.md) · [consider the user first](skills/principle-experience-first/SKILL.md) · [compare several designs](skills/principle-exhaust-the-design-space/SKILL.md) · [automate repeatable work](skills/principle-build-the-lever/SKILL.md)
- **Architecture** [represent the real states of the system](skills/principle-model-the-domain/SKILL.md) · [validate inputs where they enter the system](skills/principle-boundary-discipline/SKILL.md) · [use types to prevent invalid states](skills/principle-type-system-discipline/SKILL.md) · [make retries safe](skills/principle-make-operations-idempotent/SKILL.md) · [update callers before removing old APIs](skills/principle-migrate-callers-then-delete-legacy-apis/SKILL.md) · [avoid sharing data that several tasks can change](skills/principle-separate-before-serializing-shared-state/SKILL.md)
- **Verification** [check the result in the real system](skills/principle-prove-it-works/SKILL.md) · [fix the underlying cause](skills/principle-fix-root-causes/SKILL.md) · [verify each step before continuing](skills/principle-sequence-verifiable-units/SKILL.md) · [test what users can observe](skills/principle-test-behavior-not-implementation/SKILL.md) · [explain what a measurement shows](skills/principle-explain-the-number/SKILL.md)
- **Working with other agents** [keep the main chat focused](skills/principle-guard-the-context-window/SKILL.md) · [continue work that needs no new decision](skills/principle-never-block-on-the-human/SKILL.md)
- **Learning from mistakes** [turn repeated corrections into checks](skills/principle-encode-lessons-in-structure/SKILL.md)

</details>

<details>
<summary><strong>7 specialist agents</strong> · Tasks the main agent can delegate</summary>

- [`magic-agent`](agents/magic-agent/agent.md) handles a task from a playbook.
- [`comment-sicko`](agents/comment-sicko/agent.md) flags unnecessary comments and suggests ways to make the code clearer.
- [`research-planner`](agents/research-planner/agent.md) breaks a research question into smaller questions.
- [`researcher-lite`](agents/researcher-lite/agent.md), [`researcher-mid`](agents/researcher-mid/agent.md), and [`researcher-deep`](agents/researcher-deep/agent.md) investigate those questions at different levels of detail.
- [`research-synthesizer`](agents/research-synthesizer/agent.md) combines the findings and checks where sources disagree.

</details>

<details>
<summary><strong>6 rules</strong> · Instructions the plugin gives your agent</summary>

- [Check official sources for tool and API questions](rules/look-it-up.md)
- [Set up new repositories](rules/new-repo-setup.md)
- [Check on background tasks at short intervals](rules/sleeps-and-polling.md)
- [Write large files in smaller chunks](rules/large-file-creation.md)
- [Follow search, test, and commit conventions](rules/conventions.md)
- [Suggest skills that fit the task](rules/suggest-skills.md)

</details>

[Full catalog](docs/CATALOG.md) · [More example prompts](docs/magic-guide/10-recipes-and-pitfalls.md)

## Run the checks

If you're changing the kit, run these commands from the repository root. They check the kit's structure, installer, command-line tools, and skills.

```sh
./scripts/validate.sh
python3 -m unittest discover -s tests
node --test tests/*.test.mjs
```

[Continuous integration (CI)](.github/workflows/validate.yml) also checks spelling, formatting, links, exposed secrets, duplicate code, and workflow files.

### Evaluate agent responses

[`skill-evals`](https://github.com/PhillipChaffee/skill-evals) runs prompts in a coding tool with magic loaded. Each run gets a score from 0 to 1.

**Review every prompt first.** These tests run unattended with the coding tool's full permissions.

Add your first test prompts to `evals/cases/` using the [case format](https://phillipchaffee.github.io/skill-evals/docs/). Run `check` to see which tools are available, then `score` to run the cases.

```sh
npm install
npm run evals -- check
npm run evals -- score
```

## Acknowledgments

Thank you to the people and projects whose work shaped magic.

- **[pstack](https://github.com/cursor/plugins/tree/main/pstack) by Lauren Tan (`@poteto`)** contributed the playbooks, engineering principles, review skills, specialist agents, and walkthrough guide.
- **[Superpowers](https://github.com/obra/superpowers) by Jesse Vincent (`@obra`) and [Prime Radiant](https://primeradiant.com)** provided the plugin startup scripts and workflows for planning, writing skills, and delegating tasks.
- **[cursor-team-kit](https://github.com/cursor/plugins) by Cursor** provided the skills for preparing PRs and checking how easy the code is to maintain.
- **[SimpleEnglish](https://github.com/AminBlg/SimpleEnglish) by Amin Boulouma (`@AminBlg`)** provided the plain-language editing skill and checks against ASD-STE100 Issue 9.
- **[mattpocock/skills](https://github.com/mattpocock/skills) by Matt Pocock** inspired the questions we ask before planning a change and the way we divide work into testable steps.

See the [third-party notices](THIRD-PARTY-NOTICES.md) for source commits and licenses.
