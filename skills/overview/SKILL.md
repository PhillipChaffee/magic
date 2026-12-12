---
description: >-
  Use when the user asks for an overview, summary, recap, rundown, or write-up of
  material that already exists (a branch, diff, PR or MR, commits, research
  notes, a plan or design doc), plain or from a perspective or for an audience:
  engineering, product, UX, architecture, security, performance, a manager or
  other stakeholder, or customers as release notes.
enabled: true
id: overview
name: overview
---

# Overview

An overview tells one reader what existing material means for them. The lens is that reader's perspective. It decides which facts lead and which picture shows them. Every fact comes from the sources, and the reply says what was not checked.

## Gather by reading

Read the material itself. For code, read the diff and the code around it, not only the commit messages. For notes, plans, and docs, read the whole text, not only the headings. Measuring, testing, and running the app are separate tasks. If the reader needs a number nobody measured or a check nobody ran, say so in the reply and offer to run it.

## The reply is the deliverable

Answer in chat, in Markdown. If the user names a file or a place to save it, write it there as well.

## Pick the lens

If the user names a perspective or an audience, use that lens. If the user names none, use Engineering for code and Product for anything else, and write "(default)" after the lens name.

| Lens | First sentence says | Required in the reply |
|---|---|---|
| Engineering | What the change does and what could break | The smallest code excerpt or diff hunk that shows the key change or risk, with `path:line` |
| Product | Who it is for and what changes for them | What is in and out of scope, the tradeoffs, and each open decision with who makes it |
| User experience | What a person now sees and does differently | A before and after Mermaid flow of the steps a person takes, titled "drawn from the code" unless you saw the screens. A screenshot you captured, or the line "No screenshot" with the route or command that shows it |
| Architecture | How the parts fit and where data goes | A Mermaid diagram of the parts and how data moves between them, and the open design questions |
| Security and risk | What is exposed and how bad it is | For each risk: how it happens, who it hurts, whether it can be undone, and the line of code or config behind it |
| Performance | The before and after numbers that matter | A table of each number with its source and conditions (where, what load, warm or cold), then what was not measured |
| Stakeholder | What it means for them and what they need to do | Plain words a non-engineer uses, the decision or ask, and the cost, risk, and timing |
| Customer-facing | What customers can now do or will notice | Customer text ready to paste, then a separate note for the user |

**Customer-facing.** The customer text covers only what a customer can use today, in the words a customer uses. Internal test numbers, code that nothing calls yet, and known risks go in the note for the user, each with why it was left out.

## Shape of the reply

1. **The lens and the point.** Bold the lens name, then the one or two things this reader most needs to know.
2. **The body.** One section or table row per change in behavior or per finding, with the lens's required parts.
3. **Risks.** A security or data-loss risk you found gets at least one line, whatever the lens.
4. **Not checked.** One line on what you did not run, measure, or see.

## Combining lenses

When the user names two or more lenses, give each its own section, headed with the lens name, in the order the user named them. Put a fact both need in the first section and point back to it from the second.

Stakeholder and Customer-facing are audiences. Combined with another lens, they set the words and the ask, the other lens sets the content, and the reply is one section.

When three or more decisions are waiting on the user, end with one line that offers [`/help-me-decide`](../help-me-decide/SKILL.md).
