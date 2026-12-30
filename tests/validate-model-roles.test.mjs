import assert from "node:assert/strict";
import test from "node:test";
import { runValidate } from "./helpers/validate-kit.mjs";

const TABLE = "skills/magic-mode/references/model-roles.md";
const SETUP = "skills/setup-magic/SKILL.md";
const table = (rows) => `| Role | Who uses it | Default tier |\n| --- | --- | --- |\n${rows.map(([r, t]) => `| \`${r}\` | x | \`${t}\` |\n`).join("")}`;
const template = (rows) => `\`\`\`text\n# magic model configuration.\nfast: a\nmain: b\ndeep: c\n${rows.map(([r, t]) => `${r}: ${t}\n`).join("")}\`\`\`\n`;
const ROLES = [["how explorer", "main"], ["feature, refactoring", "main"], ["arena runners", "deep, main"]];
// A bare fixture kit fails other checks too, so read only the role lines.
const roleFailures = (files) => runValidate(files).failures.filter((line) => /model (role|tier)/.test(line));
const kit = (extra = {}) => ({ [TABLE]: table(ROLES), [SETUP]: template(ROLES), ...extra });

test("validate.sh accepts matching role lists and known references", () => {
	const body = "Run it on the `feature, refactoring` role.\nUse the `arena runners` line, then the `fast` line in the `magic-models` role file.\n";
	assert.deepEqual(roleFailures(kit({ "skills/sample/SKILL.md": body })), []);
});

test("validate.sh fails role lists that disagree", () => {
	const files = kit({ [SETUP]: template([["how explorer", "deep"], ["arena runners", "deep, main"], ["gone", "main"]]) });
	assert.deepEqual(roleFailures(files), [
		`FAIL ${SETUP}: template has no line for model role 'feature, refactoring'`,
		`FAIL ${SETUP}: template line names unknown model role 'gone'`,
		`FAIL ${SETUP}: model role 'how explorer' defaults to 'deep', model-roles.md says 'main'`,
	]);
});

for (const [title, rel, body] of [
	["in a skill", "skills/sample/SKILL.md", "Use the `how explorr` line.\n"],
	["wrapped inside its backticks", "skills/sample/SKILL.md", "Run it on the `how\nexplorr` role.\n"],
	["wrapped across a line", "skills/sample/references/x.md", "Run it on the\n`how explorr` role.\n"],
	["in a skill the other checks skip", "skills/subagent-driven-development/SKILL.md", "Run it on the `how explorr` role.\n"],
	["in an agent", "agents/sample/agent.md", "Run it on the `how explorr` role.\n"],
	["in a table cell", "skills/sample/SKILL.md", "| Reader | `how explorr` | `main` |\n"],
	["after a code fence", "skills/sample/SKILL.md", "```bash\necho `date`\n```\n\nIt reads `how explorr`.\n"],
]) {
	test(`validate.sh fails an unknown role named ${title}`, () => {
		assert.deepEqual(roleFailures(kit({ [rel]: body })), [`FAIL ${rel}: names unknown model role 'how explorr'`]);
	});
}

test("validate.sh fails a role that no list defines", () => {
	const body = "Set `model` from the `translator` line in the\n`magic-models` role file.\n";
	assert.deepEqual(roleFailures(kit({ "skills/sample/SKILL.md": body })), ["FAIL skills/sample/SKILL.md: names unknown model role 'translator'"]);
});

test("validate.sh fails an unknown role in the kind-of-work table", () => {
	const work = "\n| Kind of work | Role |\n| --- | --- |\n| Translation | `translator` |\n";
	assert.deepEqual(roleFailures(kit({ [TABLE]: table(ROLES) + work })), [`FAIL ${TABLE}: names unknown model role 'translator'`]);
});

test("validate.sh accepts prose that names some other line or role", () => {
	const body = "Edit the `description` line. Sign in on the `admin` role. A task with a `complete` line is done.\n";
	assert.deepEqual(roleFailures(kit({ "skills/sample/SKILL.md": body })), []);
});

test("validate.sh fails a setup template with no line for a tier", () => {
	const files = kit({ [SETUP]: template(ROLES).replace("deep: c\n", "") });
	assert.deepEqual(roleFailures(files), [`FAIL ${SETUP}: template has no line for model tier 'deep'`]);
});

test("validate.sh fails a default that is not a tier", () => {
	const rows = [["how explorer", "quick"]];
	const files = kit({ [TABLE]: table(rows), [SETUP]: template(rows) });
	assert.deepEqual(roleFailures(files), [`FAIL ${TABLE}: model role 'how explorer' has default 'quick', which is not a tier`]);
});
