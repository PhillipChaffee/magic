#!/usr/bin/env bash
# Validate kit structure: frontmatter contracts, cross-reference resolution,
# stale-path detection, and install-script sanity. Exit 1 on any FAIL.
set -euo pipefail
cd "$(dirname "$0")/.."

if command -v python3 >/dev/null 2>&1; then
	python3 - <<'PY'
import difflib
import re
import sys
from pathlib import Path

fails = []
warns = []


def fail(msg):
    fails.append(msg)


def warn(msg):
    warns.append(msg)


def split_fm(text, rel):
    if not text.startswith("---\n"):
        return None, None
    end = text.find("\n---", 4)
    if end == -1:
        return None, None
    return text[4:end], text[end + 4:]


def top_keys(fm):
    keys = {}
    order = []
    cur = None
    for line in fm.split("\n"):
        m = re.match(r"^([A-Za-z][A-Za-z0-9-]*):", line)
        if m:
            cur = m.group(1)
            keys[cur] = line
            order.append(cur)
    return keys, order


skills = sorted(d for d in Path("skills").iterdir() if (d / "SKILL.md").exists()) if Path("skills").is_dir() else []
skill_ids = {d.name for d in skills}
agents_dir = Path("agents")
agents = sorted(d for d in agents_dir.iterdir() if (d / "agent.md").exists()) if agents_dir.is_dir() else []
agent_ids = {d.name for d in agents}
rules_dir = Path("rules")
rule_files = sorted(rules_dir.glob("*.md")) if rules_dir.is_dir() else []
rule_ids = {p.stem for p in rule_files}

# 1. Skill entry-point casing & frontmatter contract
if Path("skills").is_dir():
    for d in sorted(p for p in Path("skills").iterdir() if p.is_dir()):
        if not (d / "SKILL.md").exists():
            fail(f"skills/{d.name}: missing uppercase SKILL.md entry point")
        for f in d.iterdir():
            if f.name == "skill.md":
                fail(f"skills/{d.name}/skill.md: source skill entry point must be uppercase SKILL.md")
for d in skills:
    rel = f"skills/{d.name}/SKILL.md"
    fm, _ = split_fm(d.joinpath("SKILL.md").read_text(), rel)
    if fm is None:
        fail(f"{rel}: missing or malformed frontmatter")
        continue
    keys, order = top_keys(fm)
    for k in ("description", "name"):
        if k not in keys:
            fail(f"{rel}: missing frontmatter key '{k}'")
    if "id" in keys and keys["id"].split("id:", 1)[-1].strip() != d.name:
        fail(f"{rel}: id does not match directory name")
    if order != sorted(order):
        warn(f"{rel}: frontmatter keys not sorted")

# 1b. Only the visible set loads on its own. Every other skill is
# user-invoked on each harness: the frontmatter flag covers Cursor, Claude
# Code, OpenCode, and Pi, and agents/openai.yaml covers Codex.
VISIBLE_SKILLS = {"magic-suggest", "clean-code", "make-pr-easy-to-review"}
VISIBLE_PREFIX = "principle-"
CODEX_POLICY = re.compile(r"^policy:\n[ \t]+allow_implicit_invocation:[ \t]*false[ \t]*$", re.M)
CODEX_OFF = re.compile(r"allow_implicit_invocation:[ \t]*false")
for d in skills:
    rel = f"skills/{d.name}/SKILL.md"
    fm, _ = split_fm(d.joinpath("SKILL.md").read_text(), rel)
    if fm is None:
        continue
    keys, _ = top_keys(fm)
    flag = keys.get("disable-model-invocation")
    if d.name in VISIBLE_SKILLS or d.name.startswith(VISIBLE_PREFIX):
        if flag is not None:
            fail(f"{rel}: is model-visible, so it must not set disable-model-invocation")
        policy = d / "agents" / "openai.yaml"
        if policy.exists() and CODEX_OFF.search(policy.read_text()):
            fail(f"skills/{d.name}/agents/openai.yaml: the skill is model-visible, so it must not turn implicit invocation off")
        continue
    if flag is None or flag.split(":", 1)[1].strip() != "true":
        fail(f"{rel}: must set disable-model-invocation: true (only magic-suggest, clean-code, make-pr-easy-to-review, and principle-* load on their own)")
    policy = d / "agents" / "openai.yaml"
    text = policy.read_text() if policy.exists() else ""
    if not CODEX_POLICY.search(text) or text.count("allow_implicit_invocation") != 1:
        fail(f"skills/{d.name}/agents/openai.yaml: missing, or does not set allow_implicit_invocation: false")

# 1c. The magic-suggest table has one row for each skill outside the
# principles, so a new skill cannot ship without a line that says when to
# suggest it.
suggest = Path("skills/magic-suggest/SKILL.md")
if suggest.exists():
    rows = set(re.findall(r"^\| `/([a-z0-9-]+)` \|", suggest.read_text(), re.M))
    expected = {d.name for d in skills if d.name != "magic-suggest" and not d.name.startswith(VISIBLE_PREFIX)}
    for name in sorted(expected - rows):
        fail(f"skills/magic-suggest/SKILL.md: no table row for /{name}")
    for name in sorted(rows - expected):
        fail(f"skills/magic-suggest/SKILL.md: table row /{name} matches no skill")

# 1d. The role table in model-roles.md and the template that /setup-magic
# writes list the same model roles and defaults, and every role a skill or
# agent names is in the table. A name counts as a role when it is a line in
# the `magic-models` file, a row of the kind-of-work table, or a near miss of
# a known role; any other code span is prose. A role in the table but not in
# the template counts as retired, so a setup rerun would delete the user's
# line for it.
TIERS = {"fast", "main", "deep"}
ROLE_ROW = re.compile(r"^\| `([^`]+)` \|.*\| `([^`]+)` \|$", re.M)
ROLE_TEMPLATE = re.compile(r"```text\n(# magic model configuration.*?)```", re.S)
WORK_ROW = re.compile(r"^\| [^`|]+ \| `([^`]+)` \|$", re.M)
ROLE_REF = re.compile(r"`([^`]+)`\s+line\s+in\s+the\s+`magic-models`")
CODE_SPAN = re.compile(r"`([^`]+)`")
CODE_FENCE = re.compile(r"^\s*```.*?^\s*```", re.M | re.S)
role_doc = Path("skills/magic-mode/references/model-roles.md")
if role_doc.exists():
    role_table = dict(ROLE_ROW.findall(role_doc.read_text()))
    for role, default in sorted(role_table.items()):
        if not set(default.split(", ")) <= TIERS:
            fail(f"{role_doc}: model role '{role}' has default '{default}', which is not a tier")
    setup = Path("skills/setup-magic/SKILL.md")
    if setup.exists():
        block = ROLE_TEMPLATE.search(setup.read_text())
        lines = [line for line in (block[1] if block else "").splitlines() if ": " in line and not line.startswith("#")]
        template = dict(line.split(": ", 1) for line in lines)
        for tier in sorted(TIERS - template.keys()):
            fail(f"{setup}: template has no line for model tier '{tier}'")
        template = {role: value for role, value in template.items() if role not in TIERS}
        for role in sorted(role_table.keys() - template.keys()):
            fail(f"{setup}: template has no line for model role '{role}'")
        for role in sorted(template.keys() - role_table.keys()):
            fail(f"{setup}: template line names unknown model role '{role}'")
        for role in sorted(role_table.keys() & template.keys()):
            if template[role] != role_table[role]:
                fail(f"{setup}: model role '{role}' defaults to '{template[role]}', model-roles.md says '{role_table[role]}'")
    role_files = sorted(Path("skills").rglob("*.md"))
    role_files += sorted(agents_dir.glob("*/agent.md")) if agents_dir.is_dir() else []
    for md in role_files:
        text = CODE_FENCE.sub("", md.read_text())
        named = {" ".join(ref.split()) for ref in ROLE_REF.findall(text)}
        if md == role_doc:
            named |= set(WORK_ROW.findall(text))
        for span in {" ".join(span.split()) for span in CODE_SPAN.findall(text)}:
            if difflib.get_close_matches(span, role_table, 1, 0.85):
                named.add(span)
        for role in sorted(named - role_table.keys() - TIERS):
            fail(f"{md}: names unknown model role '{role}'")

# 2. Agent frontmatter contract
for d in agents:
    rel = f"agents/{d.name}/agent.md"
    fm, _ = split_fm(d.joinpath("agent.md").read_text(), rel)
    if fm is None:
        fail(f"{rel}: missing or malformed frontmatter")
        continue
    keys, order = top_keys(fm)
    for k in ("connection-type", "description", "enabled", "id", "name", "role"):
        if k not in keys:
            fail(f"{rel}: missing frontmatter key '{k}'")
    if keys.get("id", "").split("id:", 1)[-1].strip() != d.name:
        fail(f"{rel}: id does not match directory name")
    if order != sorted(order):
        warn(f"{rel}: frontmatter keys not sorted")

# 2b. Rule frontmatter contract
for p in rule_files:
    rel = f"rules/{p.name}"
    fm, _ = split_fm(p.read_text(), rel)
    if fm is None:
        fail(f"{rel}: missing or malformed frontmatter")
        continue
    keys, order = top_keys(fm)
    for k in ("alwaysApply", "description"):
        if k not in keys:
            fail(f"{rel}: missing frontmatter key '{k}'")
    if order != sorted(order):
        warn(f"{rel}: frontmatter keys not sorted")

# 2c. agents.kit.md indexes every rule with one bullet, and stays small:
# it is the home instruction file of a bare install.
KIT_LIMIT = 2000
kit_file = Path("agents.kit.md")
if kit_file.exists():
    kit_text = kit_file.read_text()
    for p in rule_files:
        if not re.search(r"^- .*\]\(rules/" + re.escape(p.name) + r"\)", kit_text, re.M):
            fail(f"rules/{p.name}: no bullet in agents.kit.md links to it")
    kit_size = len(kit_text.encode())
    if kit_size > KIT_LIMIT:
        fail(f"agents.kit.md: {kit_size} bytes, the limit is {KIT_LIMIT}")

if not agents:
    warn("agents/ tree absent — agent-reference checks skipped")

AGENT_REF = re.compile(
    r"\b((?:cr)-[a-z][a-z-]*|researcher-(?:lite|mid|deep)|"
    r"research-(?:planner|synthesizer)|magic-agent|comment-sicko)\b"
)
SKILL_CMD = re.compile(r"`/([a-z][a-z0-9-]*)`")
# A /name followed by "/" or "<" is a path or a placeholder such as
# /verify-<app>, not a skill; "=" or "$" before it is a shell assignment.
SLASH_REF = re.compile(r"(?<![`\w:./>~=$-])/([a-z](?:[a-z0-9-]*[a-z0-9])?)(?![a-z0-9/<-])")
SKILL_PATH = re.compile(r"skills/([a-z][a-z0-9-]*)/SKILL\.md")
RULE_REF = re.compile(r"rules/([a-z][a-z0-9-]*)\.md")
EXTERNAL_SKILL_IDS = {
    "add-language",
    "canvas", "create-rule", "create-skill",
    "diagnosing-bugs", "domain-modeling", "grill-me", "grill-with-docs",
    "grilling", "handoff", "implement", "improve-codebase-architecture",
    "setup-matt-pocock-skills", "tdd", "to-spec", "to-tickets", "triage",
    "wayfinder",
    "loop",
}
# Consumer-local rules the magic skills read but the kit never ships:
# the installer-era models.json has a role-file sibling written by
# /setup-magic into the consumer's rules directory.
CONSUMER_RULES = {"magic-models"}
# The three magic mapping references translate upstream names (Cursor
# paths, vendor model slugs, forge commands) into the kit's neutral terms,
# so they name those terms by design.
MAPPING_DOCS = {
    "skills/magic-mode/references/harness-adapter.md",
    "skills/magic-mode/references/model-roles.md",
    "skills/magic-mode/references/forge-operations.md",
}
# Neutrality guard: no vendor model slug, Cursor subagent
# field, or forge CLI in kit skills and agents.
BANNED = re.compile(
    r"\b(?:grok|composer|gpt|gemini)-[0-9]|\bclaude-[a-z]+-[0-9]|"
    r"subagent_type: generalPurpose|environment: \"(?:cloud|local)\"|"
    r"cloud_base_branch|\bAskQuestion\b|cursor-team-kit|\bBugbot\b|"
    r"~/\.cursor|magic-models\.mdc|\borigin pr\b|\bgh (?:pr|api|issue)\b|"
    r"\bgt (?:submit|stack|sync)\b"
)

md_files = sorted(Path("skills").rglob("*.md")) if Path("skills").is_dir() else []
md_files += sorted(agents_dir.glob("*/agent.md")) if agents_dir.is_dir() else []
md_files += rule_files
if Path("agents.kit.md").exists():
    md_files.append(Path("agents.kit.md"))
for md in md_files:
    text = md.read_text()
    rel = str(md)
    if rel.startswith(("skills/writing-skills/", "skills/writing-plans/", "skills/subagent-driven-development/")):
        continue
    # 3. Agent references resolve
    for ref in set(AGENT_REF.findall(text)):
        if agents and ref not in agent_ids:
            fail(f"{rel}: references unknown agent '{ref}'")
    # 4. Skill references resolve
    for ref in set(SKILL_CMD.findall(text)):
        if ref in EXTERNAL_SKILL_IDS:
            continue
        if skill_ids and ref not in skill_ids:
            fail(f"{rel}: references unknown skill '/{ref}'")
    for ref in set(SLASH_REF.findall(text)):
        if ref in EXTERNAL_SKILL_IDS:
            continue
        if skill_ids and ref not in skill_ids:
            fail(f"{rel}: references unknown skill '/{ref}'")
    for ref in set(SKILL_PATH.findall(text)):
        if ref in EXTERNAL_SKILL_IDS:
            continue
        if skill_ids and ref not in skill_ids:
            fail(f"{rel}: references unknown skill path 'skills/{ref}/SKILL.md'")
    # 5. Rule references resolve; no stale Cursor-era paths in skills
    for ref in set(RULE_REF.findall(text)):
        if rules_dir.is_dir() and ref not in rule_ids and ref not in CONSUMER_RULES:
            fail(f"{rel}: references unknown rule 'rules/{ref}.md'")
    # ~/.cursor/<x> mentions document an installed-kit location and are
    # legitimate; repo-relative .cursor/ paths are stale migration leftovers.
    if rel not in MAPPING_DOCS and (
        re.search(r"(?<!~/)\.cursor/(?:rules|skills|agents|plans)", text) or "RULE.mdc" in text
    ):
        fail(f"{rel}: stale Cursor-era rule path")
    # 6. No vendor model, Cursor field, or forge CLI in kit content
    if rel not in MAPPING_DOCS:
        for hit in sorted(set(BANNED.findall(text))):
            fail(f"{rel}: harness-, model-, or forge-specific term {hit!r}")

for w in warns:
    print(f"WARN {w}")
for f in fails:
    print(f"FAIL {f}")
print(f"checked {len(skills)} skills, {len(agents)} agents, {len(rule_ids)} rules, {len(md_files)} skill markdown files")
sys.exit(1 if fails else 0)
PY
else
	echo "FAIL python3 is required for validation" >&2
	exit 1
fi

# 6. Install script sanity (when present)
if [ -f scripts/install.sh ]; then
	bash -n scripts/install.sh || {
		echo "FAIL scripts/install.sh: syntax error"
		exit 1
	}
	echo "PASS scripts/install.sh syntax"
fi

echo "OK validation passed"
