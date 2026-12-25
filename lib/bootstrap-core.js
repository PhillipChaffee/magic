import fs from "node:fs";
import path from "node:path";

export const BOOTSTRAP_MARKER = "<magic-routing>";
export const RULES_MARKER = "<magic-rules>";

const ROUTING_NOTICE = "The user turned on magic routing for every session with MAGIC_ROUTING=always.";

const DEFAULT_PREAMBLE =
	"The using-magic skill follows and is already loaded. Loading it again with the skill tool would be redundant.";

export function routingEnabled(env = process.env) {
	return env.MAGIC_ROUTING === "always";
}

const _bootstrapCache = new Map();
const _rulesCache = new Map();

// The rules are always on. No harness but Cursor lets a plugin ship a rule it
// loads itself, so each adapter injects this block. hooks/session-start builds
// the same text in bash, and a test holds the two together.
export function loadRulesContent(pluginRoot) {
	if (_rulesCache.has(pluginRoot)) return _rulesCache.get(pluginRoot);

	const rulesDir = path.join(pluginRoot, "rules");
	const names = fs.existsSync(rulesDir)
		? fs
				.readdirSync(rulesDir)
				.filter((name) => name.endsWith(".md"))
				.sort()
		: [];
	const bodies = names
		.map((name) => extractAndStripFrontmatter(fs.readFileSync(path.join(rulesDir, name), "utf8")).content.trim())
		.filter(Boolean);
	const block = bodies.length
		? `${RULES_MARKER}\nThese rules apply in every session.\n\n${bodies.join("\n\n")}\n</magic-rules>`
		: null;
	_rulesCache.set(pluginRoot, block);
	return block;
}

export function joinSessionContext(rules, routing) {
	return [rules, routing].filter(Boolean).join("\n\n") || null;
}

export function isInjectedContext(text) {
	return typeof text === "string" && (text.startsWith(RULES_MARKER) || text.startsWith(BOOTSTRAP_MARKER));
}

export function extractAndStripFrontmatter(content) {
	const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
	if (!match) return { frontmatter: {}, content };

	const frontmatterStr = match[1];
	const body = match[2];
	const frontmatter = {};
	let lastKey = null;

	for (const rawLine of frontmatterStr.split("\n")) {
		const line = rawLine.replace(/\r$/, "");
		const colonIdx = line.indexOf(":");
		if (colonIdx > 0 && !/^\s/.test(line)) {
			const key = line.slice(0, colonIdx).trim();
			const value = line.slice(colonIdx + 1).trim();
			frontmatter[key] = /^(>[+-]?|\|[+-]?)$/.test(value) ? "" : value;
			lastKey = key;
		} else if (lastKey !== null && line.trim() !== "") {
			frontmatter[lastKey] = `${frontmatter[lastKey]} ${line.trim()}`.trim();
		}
	}

	for (const key of Object.keys(frontmatter)) {
		frontmatter[key] = frontmatter[key].replace(/^(["'])([\s\S]*)\1$/, "$2");
	}

	return { frontmatter, content: body };
}

export function loadBootstrapContent(skillsDir, toolMapping, preamble = DEFAULT_PREAMBLE) {
	const cacheKey = `${skillsDir}\0${toolMapping}\0${preamble}`;
	if (_bootstrapCache.has(cacheKey)) return _bootstrapCache.get(cacheKey);

	const skillPath = path.join(skillsDir, "using-magic", "SKILL.md");
	if (!fs.existsSync(skillPath)) {
		_bootstrapCache.set(cacheKey, null);
		return null;
	}

	const fullContent = fs.readFileSync(skillPath, "utf8");
	const { content } = extractAndStripFrontmatter(fullContent);
	const skillsNotice = `Magic's skills are in ${skillsDir}. Most load only when the user asks, so to run one, read ${skillsDir}/<name>/SKILL.md and follow it.`;
	const formatted = `${BOOTSTRAP_MARKER}\n${ROUTING_NOTICE} ${skillsNotice}\n\n${preamble}\n\n${content.trim()}\n\n${toolMapping}\n</magic-routing>`;
	_bootstrapCache.set(cacheKey, formatted);
	return formatted;
}
