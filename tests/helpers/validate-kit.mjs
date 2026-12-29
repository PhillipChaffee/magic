import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const repoDir = path.resolve(import.meta.dirname, "../..");

// Runs validate.sh on a fixture kit that holds only the given files.
export function runValidate(files) {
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
