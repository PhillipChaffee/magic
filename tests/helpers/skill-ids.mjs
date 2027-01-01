import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "../../skills");
export const skillIds = fs
	.readdirSync(root, { withFileTypes: true })
	.filter((entry) => entry.isDirectory() && !entry.name.startsWith(".") && fs.existsSync(path.join(root, entry.name, "SKILL.md")))
	.map((entry) => entry.name)
	.sort();
