---
description: "Use when the user starts a task that is more than a quick answer or a small edit and has not named a magic skill. Names the magic commands that fit, without running them. Keep working and list them at the end of the reply. Ask first only when a suggestion would change your next step. Common fits: design before code that crosses modules (/architect); how or why code works (/how, /why); a question across files, web, or tools (/research); the same check over many files (/swarm); several candidate implementations (/arena); adversarial review of a diff (/interrogate); a bug, feature, or refactor run through playbooks with verification (/magic-mode); a PR to drive to merge-ready (/autopilot); prose to tighten (/unslop, /simple-english); proofs or model checking (/proof-driven-development). Also use when the user names a magic skill in words. The table in this skill says where each skill's file is."
enabled: true
id: magic-suggest
name: magic-suggest
---

# Magic Suggest

No magic skill runs on its own, apart from the principles and the two PR skills. This skill names the skills that fit a task and leaves running them to the user. It also says which skills a workflow the user started may run without asking.

## When to suggest

Suggest a skill when the task fits its "Suggest when" cell in the table and the user did not name that skill.

Never suggest for a small, fully specified task, for pure conversation, or for a single-fact lookup. Do not suggest a skill again in the session after the user declined it.

## How to suggest

Keep working. Collect each suggestion and list them in the last section of the reply, before a closing TL;DR if the reply has one. Give each one line: "`/<name>` would <one clause>." Write each command in the harness's own syntax, which the row "A skill that loads only when the user asks" of the [harness adapter](../magic-mode/references/harness-adapter.md) names.

Stop only when blocked. A suggestion blocks when taking it would change the next step you take. Then stop before that step, list every suggestion collected so far, and ask which to run: "The next step depends on this. `/<name>` would <one clause>. Run it, or should I continue without it?"

## When the user names a skill

Run it, whether the user typed the command or named the skill in words. Read `../<name>/SKILL.md` from this file (`skill.md` in a protocol install) and follow it.

## Inside a workflow

A skill the user started may run another skill without asking only when the table lists it in that skill's `Runs unasked inside` cell.

When a step names any other skill, suggest it. That suggestion blocks when the step would go differently without the skill, which is the usual case. An unattended playbook (autonomous run, autopilot-full, autopilot-stack, orchestrate) or a standing grant such as "run until done" lifts the ask for every skill.

These rules cover magic's own skills, which are the rows of the table. A skill with no row, such as the project's verification skill or a skill from another kit, runs as the step says.

Reading another skill's reference file, or a named section of it, is not running that skill and needs no suggestion. Examples are the harness adapter, the model roles, the forge operations, and the Subagents section of `magic-mode`.

"Routing turned on" means the user ran `/magic-mode` or `/using-magic` in this session, or turned routing on for every session.

## Subagents

A subagent never suggests and never stops to ask. It runs the skills its brief names. It lists anything else it would have suggested in its report.

## The table

Each skill's file is `../<name>/SKILL.md` from this file. A cell of `none` means the skill runs only when the user names it, or inside an unattended playbook or a standing grant.

| Skill | Suggest when | Runs unasked inside |
| --- | --- | --- |
| `/analyzing-with-abstract-interpretation` | Proving a whole program free of runtime errors | `/proof-driven-development`, the other proof technique skills, `/statechart` |
| `/architect` | Designing types and module structure before code that crosses modules | none |
| `/arena` | Several candidate implementations or designs are worth comparing | `/architect`, `/interrogate`, the eval playbook |
| `/auditing-proof-specifications` | Reviewing formal proofs or specifications, or before claiming verification passes | `/proof-driven-development`, the other proof technique skills, `/statechart` |
| `/automate-me` | Turning the user's working style into a personal mode skill | none |
| `/autopilot` | Driving a PR to merge-ready through conflicts, reviews, and CI | none |
| `/benchmark-checklist` | Running a benchmark or reporting a measured speedup or regression | `/magic-mode` perf issue and hillclimb, `principle-explain-the-number` |
| `/blast-radius` | Checking what a change could break beyond its diff | none |
| `/bro` | Restating the last message in plain language | `/ketchup` |
| `/clean-code` | Opening or updating a PR with code changes | any task that opens or updates a PR. It is model-visible. |
| `/correct` | Agents keep repeating the same mistake in this repo | `/writing-rules`, which reads it as background |
| `/create-formal-verification-skill` | A project needs a skill that formally verifies its riskiest code | `/setup-magic`, after the user accepts its offer |
| `/create-verification-skill` | A project has no scripted way to prove app behavior | `/setup-magic`, after the user accepts its offer |
| `/figure-it-out` | A large or unusual task that no narrower playbook fits | `/magic-mode` |
| `/help-me-decide` | Three or more decisions are the user's to make | none |
| `/how` | How code works, or where something should live | `/magic-mode`, `/teach`, `/architect`, `/no-comments` |
| `/in-your-own-words` | Checking that the agent understood the user's goal | `/interrogate` |
| `/interrogate` | Adversarial, multi-model review of a diff or design | `/architect` |
| `/ketchup` | Catching the user up on what changed and what waits | `/ketchup-video`, the autopilot-full and autopilot-stack playbooks |
| `/ketchup-video` | The same catch-up as a short subtitled video | none |
| `/magic-help` | Unsure which skill, playbook, or principle fits | routing turned on |
| `/magic-mode` | A bug, feature, or refactor run through playbooks with verification | routing turned on |
| `/maintain-formal-verification-skill` | Verified code changed and its formal verification may have drifted | none |
| `/maintain-verification-skill` | Auditing a project's verification skill against the app | none |
| `/make-bot-ui` | Building a UI that wakes a bot over a webhook | none |
| `/make-pr-easy-to-review` | Opening or updating a PR for review | any task that opens or updates a PR. It is model-visible. |
| `/manim-teaching-video` | Turning a topic, lesson, or script into a narrated teaching video with ManimCE animation | none |
| `/model-checking-protocols-and-code` | Checking a protocol for races or deadlocks, or code for panics | `/proof-driven-development`, the other proof technique skills, `/statechart` |
| `/no-comments` | Removing needless comments from a diff before review | `/magic-mode` when a PR opens |
| `/optimize-agent-docs` | Measuring or reducing what agents read in docs, or A/B testing agent instructions | routing turned on |
| `/proof-driven-development` | Deciding how to formally verify code or a design | routing turned on, the five proof technique skills |
| `/proving-with-dependent-types` | Proving theorems or equivalence in an interactive proof assistant | `/proof-driven-development`, the other proof technique skills, `/statechart` |
| `/proving-with-hoare-logic` | Proving functions correct with contracts and an SMT solver | `/proof-driven-development`, the other proof technique skills, `/statechart` |
| `/recall` | Rebuilding recent working context from chat history and records | none |
| `/reflect` | Turning what a finished task taught into skill edits | none |
| `/research` | A question across files, the web, or tools | routing turned on, `/research-summary` |
| `/research-summary` | A brief, cited summary of the current topic | routing turned on |
| `/setup-magic` | Choosing the models and reasoning budget magic uses | none |
| `/sharpen` | Making a task prompt deeper before work starts | none |
| `/show-me-your-work` | Long or unattended work that needs a decision trail | `/magic-mode` long or unattended work, `/figure-it-out` |
| `/simple-english` | Text that a lay reader must understand | `/research-summary` |
| `/statechart` | Checking a state model and drawing it as a statechart | `/proof-driven-development`, the five proof technique skills |
| `/subagent-driven-development` | Executing a written plan with independent tasks | `/writing-plans`, after the user picks it |
| `/swarm` | The same check or task over many files in parallel | the autopilot-full and autopilot-stack playbooks |
| `/tdd` | The user asks for TDD, a failing test, or a regression test | `/magic-mode` bug fix |
| `/teach` | Explaining a body of work so a person understands it | none |
| `/technical-writing` | Writing or reviewing docs, RFCs, readmes, PR descriptions, or commit messages | `/magic-mode` |
| `/thermo-nuclear-code-quality-review` | A very strict maintainability review of code | none |
| `/unslop` | Prose that reads as machine-written | any magic skill that writes prose |
| `/using-magic` | The user wants every task routed to its entry skill | routing turned on |
| `/why` | Why code works this way, design rationale, or a regression's cause | `/magic-mode`, `/teach`, `/architect`, `/no-comments`, `/recall`, `/blast-radius` |
| `/writing-plans` | A multi-step task with a spec, before code | none |
| `/writing-rules` | Creating or editing agent rules | none |
| `/writing-skills` | Creating or editing skills | `/magic-mode` when authoring skills in this kit, `/writing-rules` for background |
| The 25 `principle-*` skills | Never suggested one by one. Each applies when its situation comes up. | anywhere. They are model-visible. |

The five proof technique skills are `/analyzing-with-abstract-interpretation`, `/auditing-proof-specifications`, `/model-checking-protocols-and-code`, `/proving-with-dependent-types`, and `/proving-with-hoare-logic`.
