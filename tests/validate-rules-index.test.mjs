import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";

const repoDir = path.resolve(import.meta.dirname, "..");
const RULE = "---\nalwaysApply: true\ndescription: A fixture rule.\n---\n\n# Fixture\n\nDo the thing.\n";

function runValidate(files) {
	const dir = fs.mkdtempSync(path.join(os.tmpdir(), "magic-validate-"));
	try {
		fs.mkdirSync(path.join(dir, "scripts"));
		fs.copyFileSync(path.join(repoDir, "scripts", "validate.sh"), path.join(dir, "scripts", "validate.sh"));
		for (const [rel, content] of Object.entries(files)) {
			fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
			fs.writeFileSync(path.join(dir, rel), content);
		}
		const result = spawnSync("bash", [path.join(dir, "scripts", "validate.sh")], { encoding: "utf8" });
		return { status: result.status, failures: result.stdout.split("\n").filter((line) => line.startsWith("FAIL ")) };
	} finally {
		fs.rmSync(dir, { recursive: true, force: true });
	}
}

test("validate.sh fails a rule file that agents.kit.md does not link to", () => {
	const { status, failures } = runValidate({
		"rules/linked.md": RULE,
		"rules/extra.md": RULE,
		"agents.kit.md": "- Do the thing; see [linked.md](rules/linked.md).\n",
	});
	assert.equal(status, 1);
	assert.deepEqual(failures, ["FAIL rules/extra.md: no bullet in agents.kit.md links to it"]);
});

test("validate.sh accepts rule files that agents.kit.md links to", () => {
	const { status, failures } = runValidate({
		"rules/linked.md": RULE,
		"agents.kit.md": "- Do the thing; see [linked.md](rules/linked.md).\n",
	});
	assert.deepEqual(failures, []);
	assert.equal(status, 0);
});

test("validate.sh does not count a link outside a bullet", () => {
	const { failures } = runValidate({
		"rules/linked.md": RULE,
		"agents.kit.md": "See [linked.md](rules/linked.md).\n",
	});
	assert.deepEqual(failures, ["FAIL rules/linked.md: no bullet in agents.kit.md links to it"]);
});

test("validate.sh fails an agents.kit.md over 2,000 bytes", () => {
	const { status, failures } = runValidate({
		"rules/linked.md": RULE,
		"agents.kit.md": `- Do the thing; see [linked.md](rules/linked.md).\n- ${"x".repeat(2000)}\n`,
	});
	assert.equal(status, 1);
	assert.deepEqual(failures, ["FAIL agents.kit.md: 2053 bytes, the limit is 2000"]);
});
