import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";

const repoDir = path.resolve(import.meta.dirname, "..");
const POLICY = "policy:\n  allow_implicit_invocation: false\n";

function skill(name, { flag = false, description = "description: A fixture skill." } = {}) {
	const flagLine = flag === false ? [] : [`disable-model-invocation: ${flag === true ? "true" : flag}`];
	const lines = [description, ...flagLine, `id: ${name}`, `name: ${name}`];
	return `---\n${lines.join("\n")}\n---\n\n# Fixture\n`;
}

// Returns the FAIL lines that name the given skill. Other checks also run on
// a bare fixture kit, so a case reads only the lines about its own skill.
// The script must reach its last check, so a case cannot pass on a crash.
function failuresFor(name, files) {
	const dir = fs.mkdtempSync(path.join(os.tmpdir(), "magic-validate-"));
	try {
		fs.mkdirSync(path.join(dir, "scripts"));
		fs.copyFileSync(path.join(repoDir, "scripts", "validate.sh"), path.join(dir, "scripts", "validate.sh"));
		for (const [rel, content] of Object.entries(files)) {
			fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
			fs.writeFileSync(path.join(dir, rel), content);
		}
		const result = spawnSync("bash", [path.join(dir, "scripts", "validate.sh")], { cwd: dir, encoding: "utf8" });
		assert.match(result.stdout, /^checked \d+ skills/m, result.stdout + result.stderr);
		return result.stdout.split("\n").filter((line) => line.startsWith(`FAIL skills/${name}/`));
	} finally {
		fs.rmSync(dir, { recursive: true, force: true });
	}
}

test("validate.sh fails a skill that can load on its own", () => {
	const failures = failuresFor("sample", { "skills/sample/SKILL.md": skill("sample") });
	assert.deepEqual(failures, [
		"FAIL skills/sample/SKILL.md: must set disable-model-invocation: true (only magic-suggest, clean-code, make-pr-easy-to-review, and principle-* load on their own)",
		"FAIL skills/sample/agents/openai.yaml: missing, or does not set allow_implicit_invocation: false",
	]);
});

test("validate.sh fails a flagged skill with no Codex policy file", () => {
	const failures = failuresFor("sample", { "skills/sample/SKILL.md": skill("sample", { flag: true }) });
	assert.deepEqual(failures, [
		"FAIL skills/sample/agents/openai.yaml: missing, or does not set allow_implicit_invocation: false",
	]);
});

test("validate.sh accepts a flagged skill with a folded description", () => {
	const failures = failuresFor("sample", {
		"skills/sample/SKILL.md": skill("sample", { flag: true, description: "description: >-\n  A fixture skill\n  on two lines." }),
		"skills/sample/agents/openai.yaml": POLICY,
	});
	assert.deepEqual(failures, []);
});

test("validate.sh fails a visible skill that sets the flag", () => {
	const failures = failuresFor("clean-code", { "skills/clean-code/SKILL.md": skill("clean-code", { flag: true }) });
	assert.deepEqual(failures, ["FAIL skills/clean-code/SKILL.md: is model-visible, so it must not set disable-model-invocation"]);
});

test("validate.sh accepts an unflagged principle skill", () => {
	const failures = failuresFor("principle-sample", { "skills/principle-sample/SKILL.md": skill("principle-sample") });
	assert.deepEqual(failures, []);
});

test("validate.sh fails a skill whose flag is not true", () => {
	const failures = failuresFor("sample", {
		"skills/sample/SKILL.md": skill("sample", { flag: "false" }),
		"skills/sample/agents/openai.yaml": POLICY,
	});
	assert.deepEqual(failures, [
		"FAIL skills/sample/SKILL.md: must set disable-model-invocation: true (only magic-suggest, clean-code, make-pr-easy-to-review, and principle-* load on their own)",
	]);
});

for (const [title, policy] of [
	["sets the key outside the policy block", "policy:\n\nallow_implicit_invocation: false\n"],
	["turns implicit invocation back on in a second key", `${POLICY}  allow_implicit_invocation: true\n`],
	["allows implicit invocation", "policy:\n  allow_implicit_invocation: true\n"],
]) {
	test(`validate.sh fails a Codex policy file that ${title}`, () => {
		const failures = failuresFor("sample", {
			"skills/sample/SKILL.md": skill("sample", { flag: true }),
			"skills/sample/agents/openai.yaml": policy,
		});
		assert.deepEqual(failures, [
			"FAIL skills/sample/agents/openai.yaml: missing, or does not set allow_implicit_invocation: false",
		]);
	});
}

test("validate.sh fails a visible skill that Codex would not load on its own", () => {
	const failures = failuresFor("principle-sample", {
		"skills/principle-sample/SKILL.md": skill("principle-sample"),
		"skills/principle-sample/agents/openai.yaml": POLICY,
	});
	assert.deepEqual(failures, [
		"FAIL skills/principle-sample/agents/openai.yaml: the skill is model-visible, so it must not turn implicit invocation off",
	]);
});

test("validate.sh fails a suggest table that is out of step with the skills", () => {
	const table = "| Skill | Suggest when | Runs unasked inside |\n| --- | --- | --- |\n| `/gone` | Never | none |\n";
	const failures = failuresFor("magic-suggest", {
		"skills/magic-suggest/SKILL.md": `${skill("magic-suggest")}\n${table}`,
		"skills/sample/SKILL.md": skill("sample", { flag: true }),
		"skills/sample/agents/openai.yaml": POLICY,
	});
	// The unknown-skill check also reports /gone, so read only the table's lines.
	assert.deepEqual(
		failures.filter((line) => line.includes("table row")),
		[
			"FAIL skills/magic-suggest/SKILL.md: no table row for /sample",
			"FAIL skills/magic-suggest/SKILL.md: table row /gone matches no skill",
		],
	);
});
