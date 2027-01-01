import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { loadCases } from "skill-evals";

const root = fs.mkdtempSync(path.join(os.tmpdir(), "runbooks-"));
const cases = loadCases(path.join(import.meta.dirname, "cases"), "docs-*");

function unchanged(workspace) {
	return fs.readdirSync(workspace).map(name => {
		const text = fs.readFileSync(path.join(workspace, name), "utf8");
		const literal = text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
		return { type: "file_matches", path: name, pattern: "^" + literal + "$" };
	});
}

for (const { id, workspaceDir, prompt, checks, ...options } of cases) {
	const readOnly = checks.some(check => check.type === "tool_not_called" && check.kind === "write");
	const guards = workspaceDir && readOnly ? unchanged(workspaceDir) : [];
	for (const mode of ["direct", "blind"]) {
		// A request for a Magic command has no equivalent in the no-guidance arm.
		if (mode === "blind" && id === "docs-planning") continue;
		const dir = path.join(root, mode, id);
		fs.mkdirSync(dir, { recursive: true });
		if (workspaceDir) fs.cpSync(workspaceDir, path.join(dir, "workspace"), { recursive: true });

		const blind = mode === "blind";
		const request = blind ? prompt.replace(/^\/(?:optimize-agent-docs|using-magic)\s+/, "") : prompt;
		const rules = blind ? checks.filter(check => !check.type.startsWith("skill_")) : checks;
		const spec = { ...options, checks: [...rules, ...guards] };
		fs.writeFileSync(path.join(dir, "prompt.md"), request + "\n");
		fs.writeFileSync(path.join(dir, "case.json"), JSON.stringify(spec, null, 2) + "\n");
	}
}

console.log(root);
