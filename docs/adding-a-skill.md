# Add a task skill to Magic

Use this checklist for a new task skill. For an edit, check the parts that change.

## Define when it runs

- [ ] Write a realistic request and a similar request that belongs elsewhere. Record the baseline behavior before changing the kit. Use [Writing Skills](../skills/writing-skills/SKILL.md) to pressure-test decisions.
- [ ] Create `skills/<name>/SKILL.md` with sorted frontmatter. Match `name` and `id` to the directory. Describe triggers. Set `disable-model-invocation: true` and copy the [explicit invocation policy](../skills/optimize-agent-docs/agents/openai.yaml) to `agents/openai.yaml` inside the skill.
- [ ] Add one [Magic Suggest](../skills/magic-suggest/SKILL.md) row. List permitted callers on each **called** skill's row. Use `none` when there is no automatic caller. For an opt-in route, update [Using Magic](../skills/using-magic/SKILL.md) and the permission together. Check the broadest matching route for conflicts.
- [ ] Reuse [model roles](../skills/magic-mode/references/model-roles.md). Follow [repository guidance](../AGENTS.md#subagents-and-models) for new roles, adapters and upstream notices.

## Make it discoverable

- [ ] Update the [README task accordion](../README.md#browse-the-kit), [catalog](CATALOG.md) and their counts. A task skill leaves the playbook and principle counts alone.
- [ ] Add a [Magic Help](../skills/magic-help/SKILL.md#pick-a-skill) row. Explain close calls. Link [prompt recipes](../skills/magic-help/references/recipes.md) to a [guide example](magic-guide/README.md) for a new use case.
- [ ] Trace callers and relative links, including what the [installer](../scripts/install.sh) copies. Bundle scripts with the skill and call them through their interpreter. Keep credentials, caches and trial outputs outside the package.

## Verify the change

- [ ] Run the [repository checks](../README.md#run-the-checks). Exercise the installed skill in a disposable home. Test executable behavior, including missing dependencies. Keep prose out of assertions.
- [ ] Repeat the requests with and without the change. Check explicit use, routing on and off, unrelated requests and unsafe shortcuts. Follow the [evaluation guide](../evals/README.md). Mark any unrun trials unverified.
- [ ] Inspect `git status --short -uall` and `git diff --check`. Include new assets when preparing a patch. Note user-visible changes under [Unreleased](../CHANGELOG.md#unreleased). Leave version bumps to the release process.
