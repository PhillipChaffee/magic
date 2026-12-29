---
description: >-
  Tiered research and planning workflow that first estimates a task's complexity,
  then runs the matching effort level: a direct answer for trivial asks, background
  or parallel research writing a cited file in the repo for standard ones, or a
  scoped research -> synthesis pipeline for complex ones. Use when the user asks
  to research, investigate, look into, dig into, figure out, scope, deep dive,
  compare options, or plan something, or otherwise needs information gathered and
  synthesized across the codebase, the web, or connected tools.
disable-model-invocation: true
enabled: true
id: research
name: research
---

# Research (tiered orchestrator)

Always do **Step 0 (complexity triage)** first, then run exactly one tier. Scale
effort to the task: don't spin up subagents for a trivial question, and don't
hand-answer a broad investigation that deserves the full pipeline.

Subagents run in isolated contexts and do not see this conversation. Every prompt must restate
the goal, relevant context, sources, constraints, and expected output.

The kit pins no models (ADR-0001). Set `model` on every spawn from the seat's line in the
`magic-models` role file (see [model roles](../magic-mode/references/model-roles.md)):

- `researcher-lite`, and collectors that only look things up: the `bulk reading` line.
- `researcher-mid`, and every other collector: the `investigation` line.
- `researcher-deep`: the `hardest tasks` line.
- `research-planner` and `research-synthesizer`: the `judgment and prose` line.

## Step 0 - Complexity triage (always)

First, apply [`/principle-take-a-step-back`](../principle-take-a-step-back/SKILL.md): ask why the user is asking this question, what goal or decision it serves, whether the premise is off track (such as an XY problem, wrong architectural layer, or unstated system constraint), and whether there is a misconception you must flag before answering literally. If the premise is flawed or the requested mechanism would break the system, lead with that finding and redirect the research to what actually serves the user's goal instead of writing ready-to-paste configurations for a broken approach.

Then score the request across four axes and pick a tier:

- **Breadth** - how many distinct areas / files / sources are involved?
- **Depth** - how much reasoning, domain knowledge, or synthesis is required?
- **Ambiguity** - is the question well-formed, or does it need scoping first?
- **Stakes** - how costly is a shallow or wrong answer?

State the chosen tier in one short line before proceeding (e.g.
`Triage: Tier 2 (standard) - 3 independent threads, low ambiguity`). Then run that
tier. When genuinely on the fence between two tiers, pick the lower one but say so.

- **Tier 1 - Direct**: answerable from what you already know or with one
  quick lookup. Narrow scope, low stakes.
- **Tier 2 - Standard**: a handful of mostly-independent threads; the shape of the
  answer is clear; little upfront scoping needed. Runs as background or parallel
  delegated research and leaves a cited file in the repo.
- **Tier 3 - Complex / Deep**: broad, ambiguous, high-stakes, or needs a plan
  before research can even start. Multiple interacting threads, heavy synthesis.
  Choosing Tier 3 **commits you to delegated scoping, research, and synthesis**.

## Tier 1 - Direct

1. Answer directly from your own knowledge.
2. If a single fact / file / symbol needs confirming, spawn **one**
   `researcher-lite` for it; otherwise use your own tools inline. If the main
   chat's model cannot use tools inline, spawn a collector instead.
3. Give a concise answer with citations (`file:line` for code, URLs for web). No
   planner, no synthesizer, no file output unless asked.

## Tier 2 - Standard

1. Create a short todo list (one item per research thread + "synthesize").
2. Decompose the request inline into 2-4 subtasks. Mark each as independent or
   dependent on another subtask's output, and assign each a tier (lite vs mid) by
   its difficulty.
3. **Dispatch dependency-aware research**: launch independent researchers in
   parallel. For dependent subtasks, wait for the dependency to return, then launch the next
   researcher with the prior findings included in its self-contained prompt.
4. Collect the findings and **synthesize them yourself** (no synthesizer subagent
   at this tier). Deduplicate overlaps; resolve contradictions or flag them. Re-apply [`/principle-take-a-step-back`](../principle-take-a-step-back/SKILL.md): if the findings show the user's premise is off track, lead with the mismatch and redirect to what serves their goal.
5. **Write the output file**: save the synthesized, cited summary to
   `docs/research/<topic>.md` in the repo (create the directory if needed). The
   file — not a chat dump — is what later steps consume. Also give a short
   chat summary with the file path.

## Tier 3 - Complex (full pipeline)

Tier 3 is a **delegation pipeline, not a solo investigation**. Your role is to
scope the work, dispatch collectors and researchers, optionally call the planner
when the table below says to, and relay the synthesized result.
All source inspection belongs to collector/researcher subagents.

**Definition of a valid Tier 3 run.** Before you present anything, you must have
made, in order:

1. **one or more** collector calls to gather planning evidence (scoping),
2. optionally **one** `research-planner` call (only when the table below says to and a
   complete evidence packet exists),
3. **one or more** researcher calls for the planned subtasks, and
4. exactly **one** `research-synthesizer` call.

### When to use the deep seats

| Seat | Use when |
| --- | --- |
| `researcher-deep` | The subtask needs architecture or tradeoff, security or performance, or conflicting-source reasoning. It may read sources. |
| `research-planner` | Decomposition is still difficult after collectors assembled a complete evidence packet, such as irreversible sequencing or cross-service contract design. Thinking-only: its prompt forbids tools, and it stops with the exact missing evidence. |
| `research-synthesizer` | Exactly once in every Tier 3 run. |

Tier 2 never launches a planner or synthesizer (the main chat synthesizes).

### Steps

1. **Track it**: create a todo list - `scope -> plan -> research (N subtasks)
   -> synthesize -> present`.
2. **Collect planning evidence**: use collector subagents to gather the codebase,
   web, MCP, log, or command evidence needed to scope concrete research subtasks.
   Launch independent collection in parallel. Never give scoping work to the
   planner.
3. **Plan**: normally decompose the work inline from the collected evidence.
   Call `research-planner` when the table above says to.
   - Give it one discrete planning or reasoning question and a compact, complete
     evidence packet containing the request, constraints, source inventory, relevant
     excerpts, competing findings, and unresolved decisions.
   - Explicitly forbid tools, file reads, repository searches, web or MCP fetches,
     shell commands, tests, builds, and diagnostics.
   - If it reports missing evidence, send that exact gap to a collector, then resume
     with the completed packet. Never let it gather the missing evidence.
4. **Review the plan** briefly. Adjust tiers, merge redundant subtasks, or drop
   out-of-scope ones. Apply [`/principle-take-a-step-back`](../principle-take-a-step-back/SKILL.md) to verify the planned subtasks and synthesis will actually serve the user's underlying goal and flag any flawed premise discovered during scoping. Resolve blocking user choices before spending more research
   effort.
5. **Dispatch dependency-aware research (MANDATORY subagents)**: launch all
   subtasks with no unmet dependencies in parallel. After each wave returns, launch
   the next subtasks whose dependencies are complete and include the needed prior
   findings in each self-contained prompt. Keep unrelated work parallel and use
   batches of 4-6 for large fan-outs.
6. **Synthesize (MANDATORY subagent)**: spawn `research-synthesizer` with the original
   request, the plan, and all researcher outputs (attributed by subtask id). Do **not**
   write the summary yourself - the synthesis must run in an isolated context. It
   returns one curated, deduplicated summary with citations preserved.
7. **Write and present**: save the synthesized summary to
   `docs/research/<topic>.md` (create the directory if needed), then relay it in
   chat with the file path. Always surface open questions / gaps and the sources used.

## Dispatch

- Set `model` on every spawn, from the seat's role line at the top of this skill.
- Launch independent researchers in parallel; run dependent work sequentially with prior findings.
- If a named agent type is unavailable, use the harness's generic agent with the
  kit's agent definition inlined and the same instructions. Never skip a required role.
- Do not pass `readonly: true` to researchers that need web or MCP access; prohibit edits in the
  prompt instead.
- Curate and deduplicate outputs, preserve citations, and surface conflicts or gaps.

## Guardrails

- **Triage out loud**: always state the chosen tier and a one-line reason first.
- **Tier 3 means delegate**: if collectors did not gather scoping evidence,
  researchers did not inspect the sources, and a synthesizer did not merge their
  findings, you did not run Tier 3.
- **No model pins**: every seat runs on its role. Only the planner is thinking-only, on
  a complete evidence packet.
- **Cite everything**: `file:line` for code, URLs for web, tool/source name for MCP.
- **Right-size effort**: prefer the lowest tier that fully answers the question.
- **File output for Tier 2/3**: the deliverable lands at `docs/research/<topic>.md`
  so the main flow can consume it; the chat summary points at the file. The file
  is a local working artifact: leave it untracked and never stage, commit, or push it.
- **Chat output shape**: follow the [reply style](../magic-mode/references/reply-style.md). A Tier 1 answer is a few sentences with citations. A Tier 2 or Tier 3 summary uses sections, tables for comparisons and sources, a Mermaid diagram when it illustrates a flow or architecture, and a closing `## TL;DR`.
- **Surface gaps**: list what couldn't be confirmed and what would resolve it.
