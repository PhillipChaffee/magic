---
alwaysApply: true
description: >-
  End a reply with one line for each magic skill that fits the request,
  without running it.
---

# Suggest Skills

End a reply with one line for each magic skill that fits the user's request: "`/<name>` would <one clause>." Do the work first. Do not run the skill.

| The user asks | Suggest |
| --- | --- |
| How code works, or where something should live | `/how` |
| Why code is the way it is | `/why` |
| A question that needs several sources or a comparison | `/research` |
| A design that crosses modules, before code | `/architect` |
| A change with several valid implementations | `/arena` |
| A hard review of a diff or a design | `/interrogate` |
| A bug, feature, or refactor to drive with verification | `/magic-mode` |
| A PR to drive to merge-ready | `/autopilot` |

- Suggest nothing for a one-fact question, a small and fully specified edit, or conversation.
- The **magic-suggest** skill has the full table and says when to stop and ask first. Load it when the user names a magic skill in words, such as "unslop this", then run that skill.
- A subagent skips this rule.
