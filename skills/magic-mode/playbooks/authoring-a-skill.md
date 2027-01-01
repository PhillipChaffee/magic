# Authoring or modifying a skill

**You own the skill's voice.**

1. In Magic's source repository, follow `docs/adding-a-skill.md` and use [Writing Skills](../../writing-skills/SKILL.md) for authoring and pressure trials. Elsewhere, use the project's authoring tool or **create-skill** when installed.
2. Validate the frontmatter, bundled files, and cross-skill links. Check discovery and caller permissions.
3. Exercise executable behavior and try a nearby request that should take a different route. Report any unverified behavior.
4. Run **Opening a PR** only when publication is in scope.

When in doubt, delete. Keep only prose that changes a decision. Tell it to do the thing and skip the reason. Explain only when the rule is confusing without one. Match tone to scope. Point at structural sources (types, READMEs, config) per the **encode-lessons-in-structure** principle skill. Delegate to other skills by path. Don't restate. A workflow you keep hitting but isn't captured → propose a new skill.

**Reply:** summary of the skill, key design decisions, validation notes.
