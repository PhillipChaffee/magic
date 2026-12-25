import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
	isInjectedContext,
	joinSessionContext,
	loadBootstrapContent,
	loadRulesContent,
	routingEnabled,
} from "../../lib/bootstrap-core.js";

type ExtensionAPI = {
	on(event: string, handler: (event: any, ctx?: any) => unknown): void;
};

const PI_PREAMBLE =
	"The using-magic skill follows and is already loaded for this Pi session. Loading it again would be redundant.";

const extensionDir = dirname(fileURLToPath(import.meta.url));
const pluginRoot = resolve(extensionDir, "../..");
const skillsDir = resolve(pluginRoot, "skills");

export default function magicPiExtension(pi: ExtensionAPI) {
	let injectBootstrap = true;

	pi.on("session_start", async () => {
		injectBootstrap = true;
	});

	pi.on("session_compact", async () => {
		injectBootstrap = true;
	});

	pi.on("context", async (event) => {
		if (!injectBootstrap) return;
		if (event.messages.some(messageIsInjectedContext)) return;

		// Every session gets the rules. The routing text follows only when the
		// user turned routing on.
		const bootstrap = routingEnabled() ? loadBootstrapContent(skillsDir, piToolMapping(), PI_PREAMBLE) : null;
		const text = joinSessionContext(loadRulesContent(pluginRoot), bootstrap);
		if (!text) return;

		const bootstrapMessage = {
			role: "user" as const,
			content: [{ type: "text" as const, text }],
			timestamp: Date.now(),
		};

		const insertAt = firstNonCompactionSummaryIndex(event.messages);
		return {
			messages: [
				...event.messages.slice(0, insertAt),
				bootstrapMessage,
				...event.messages.slice(insertAt),
			],
		};
	});
}

function piToolMapping(): string {
	return `## Pi tool mapping

Pi has native skills but does not expose Claude Code's \`Skill\` tool. When a magic instruction says to invoke a skill, use Pi's native skill system instead: load the relevant \`SKILL.md\` with \`read\` when the skill applies, or let a human invoke \`/skill:name\` explicitly.

Pi's built-in coding tools are lowercase: \`read\`, \`write\`, \`edit\`, \`bash\`, plus optional \`grep\`, \`find\`, and \`ls\`. Use those for the corresponding actions: read a file, create or edit files, run shell commands, search file contents, find files by name, and list directories.

Pi does not ship a standard subagent tool. If a subagent tool such as \`subagent\` from \`pi-subagents\` is available, use it for magic subagent workflows. If no subagent tool is available, do the work in this session or explain the missing capability instead of inventing \`Task\` calls.

Pi does not ship a standard task-list tool. If an installed todo/task tool is available, use it. Otherwise track work in plan files or a repo-local \`TODO.md\` when task tracking is needed. Treat older \`TodoWrite\` references as this task-tracking action.`;
}

function messageIsInjectedContext(message: unknown): boolean {
	const content = (message as { content?: unknown }).content;
	if (typeof content === "string") return isInjectedContext(content);
	if (!Array.isArray(content)) return false;
	return content.some((part) => {
		return (
			part &&
			typeof part === "object" &&
			(part as { type?: unknown }).type === "text" &&
			isInjectedContext((part as { text?: unknown }).text)
		);
	});
}

function firstNonCompactionSummaryIndex(messages: unknown[]): number {
	let index = 0;
	while ((messages[index] as { role?: unknown } | undefined)?.role === "compactionSummary") {
		index += 1;
	}
	return index;
}
