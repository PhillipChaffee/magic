import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { pathToFileURL } from "node:url";

const repoDir = path.resolve(import.meta.dirname, "..");
const skillsDir = path.join(repoDir, "skills");
const pluginPath = path.join(repoDir, ".opencode/plugins/magic.js");
const indexPath = path.join(repoDir, "index.js");
const corePath = path.join(repoDir, "lib/bootstrap-core.js");
const piExtensionPath = path.join(repoDir, ".pi/extensions/magic.ts");
const packageJsonPath = path.join(repoDir, "package.json");

const expectedMarker = "<magic-routing>";
const rulesMarker = "<magic-rules>";
process.env.MAGIC_ROUTING = "always";
let importCounter = 0;

const rulesDir = path.join(repoDir, "rules");
const ruleBodies = fs
	.readdirSync(rulesDir)
	.filter((name) => name.endsWith(".md"))
	.sort()
	.map((name) =>
		fs
			.readFileSync(path.join(rulesDir, name), "utf8")
			.replace(/^---\n[\s\S]*?\n---\n/, "")
			.trim(),
	);
const rulesBlock = `${rulesMarker}\nThese rules apply in every session.\n\n${ruleBodies.join("\n\n")}\n</magic-rules>`;

async function importFresh(filePath) {
	const url = pathToFileURL(filePath).href;
	return import(`${url}?t=${++importCounter}`);
}

test("lib/bootstrap-core.js parses frontmatter variants and loads cached using-magic bootstrap", async () => {
	const core = await importFresh(corePath);
	assert.equal(core.BOOTSTRAP_MARKER, expectedMarker);

	const parsed = core.extractAndStripFrontmatter(
		'---\r\ndescription: "Multi-line\r\n  quoted description"\r\nname: sample\r\nsummary: >\r\n  Folded line one\r\n  line two\r\n---\r\n# Heading\r\n\r\nBody text.\n',
	);
	assert.equal(parsed.frontmatter.description, "Multi-line quoted description");
	assert.equal(parsed.frontmatter.name, "sample");
	assert.equal(parsed.frontmatter.summary, "Folded line one line two");
	assert.equal(parsed.content, "# Heading\r\n\r\nBody text.\n");

	const noFm = core.extractAndStripFrontmatter("# Plain markdown\n");
	assert.deepEqual(noFm.frontmatter, {});
	assert.equal(noFm.content, "# Plain markdown\n");

	const missing = core.loadBootstrapContent(path.join(repoDir, "nonexistent-skills"), "TOOLS");
	assert.equal(missing, null);

	const bootstrap = core.loadBootstrapContent(skillsDir, "CUSTOM_TOOL_MAPPING");
	assert.ok(bootstrap?.startsWith(expectedMarker));
	assert.match(bootstrap, /# Using Magic/);
	assert.match(bootstrap, /CUSTOM_TOOL_MAPPING/);
	assert.ok(bootstrap.includes(skillsDir), "routing text must name the skills directory");
});

test("lib/bootstrap-core.js builds the rules block from rules/*.md and joins it with the routing text", async (t) => {
	const core = await importFresh(corePath);
	assert.equal(core.RULES_MARKER, rulesMarker);
	assert.equal(core.loadRulesContent(repoDir), rulesBlock);
	assert.equal(core.loadRulesContent(path.join(repoDir, "nonexistent-root")), null);

	const emptyRoot = fs.mkdtempSync(path.join(os.tmpdir(), "magic-rules-"));
	t.after(() => fs.rmSync(emptyRoot, { recursive: true, force: true }));
	fs.mkdirSync(path.join(emptyRoot, "rules"));
	assert.equal(core.loadRulesContent(emptyRoot), null, "a rules folder with no rule file yields no block");

	assert.equal(core.joinSessionContext(rulesBlock, "ROUTING"), `${rulesBlock}\n\nROUTING`);
	assert.equal(core.joinSessionContext(rulesBlock, null), rulesBlock);
	assert.equal(core.joinSessionContext(null, "ROUTING"), "ROUTING");
	assert.equal(core.joinSessionContext(null, null), null);

	assert.equal(core.isInjectedContext(rulesBlock), true);
	assert.equal(core.isInjectedContext(`${expectedMarker}\nrouting`), true);
	assert.equal(core.isInjectedContext("Tell me about <magic-rules> and <magic-routing>"), false);
});

test("OpenCode V1: MagicPlugin registers skills path, injects the rules and V1 bootstrap idempotently, and gives child sessions the rules alone", async () => {
	const canonicalMod = await import(pathToFileURL(pluginPath).href);
	const indexMod = await import(pathToFileURL(indexPath).href);
	assert.equal(indexMod.default, canonicalMod.default);

	const mod = await importFresh(pluginPath);
	assert.equal(mod.default.id, "magic");
	assert.equal(mod.default.server, mod.MagicPlugin);
	assert.equal(typeof mod.V1_MAPPING, "string");
	assert.equal(typeof mod.V2_MAPPING, "string");

	const lookups = [];
	const sessions = new Map([
		["sess-root", { data: { id: "sess-root" } }],
		["sess-child", { data: { id: "sess-child", parentID: "parent-1" } }],
	]);
	const client = {
		session: {
			get: async ({ path: { id } }) => {
				lookups.push(id);
				if (id === "sess-flaky" && lookups.filter((x) => x === "sess-flaky").length === 1) {
					return { error: { message: "503" }, response: { ok: false } };
				}
				return sessions.get(id) ?? { data: { id, parentID: "parent-1" } };
			},
		},
	};

	const plugin = await mod.DotAgentsPlugin({ client, directory: repoDir });

	const v1Config = {};
	await plugin.config(v1Config);
	await plugin.config(v1Config);
	assert.deepEqual(v1Config.skills.paths, [skillsDir]);

	const v2Config = { skills: ["existing"] };
	await plugin.config(v2Config);
	assert.deepEqual(v2Config.skills, ["existing"]);

	const transform = plugin["experimental.chat.messages.transform"];
	const rootOutput = {
		messages: [
			{
				info: { role: "user", sessionID: "sess-root" },
				parts: [{ type: "text", text: "Help me refactor this module and mention <magic-routing>" }],
			},
		],
	};

	await transform({}, rootOutput);
	assert.equal(rootOutput.messages[0].parts.length, 2);
	assert.ok(rootOutput.messages[0].parts[0].text.startsWith(`${rulesBlock}\n\n${expectedMarker}`));
	assert.ok(rootOutput.messages[0].parts[0].text.includes(mod.V1_MAPPING));
	assert.match(rootOutput.messages[0].parts[0].text, /# Using Magic/);

	await transform({}, rootOutput);
	assert.equal(rootOutput.messages[0].parts.length, 2, "repeat call on same message must be idempotent");

	const secondRootOutput = {
		messages: [
			{
				info: { role: "user", sessionID: "sess-root" },
				parts: [{ type: "text", text: "Next step" }],
			},
		],
	};
	await transform({}, secondRootOutput);
	assert.equal(secondRootOutput.messages[0].parts.length, 2);
	assert.deepEqual(
		lookups.filter((id) => id === "sess-root"),
		["sess-root"],
		"root session classification should be cached",
	);

	const childOutput = {
		messages: [
			{
				info: { role: "user", sessionID: "sess-child" },
				parts: [{ type: "text", text: "Execute leaf subtask" }],
			},
		],
	};
	await transform({}, childOutput);
	assert.equal(childOutput.messages[0].parts.length, 2);
	assert.equal(childOutput.messages[0].parts[0].text, rulesBlock, "child session must get the rules and no routing text");
	await transform({}, childOutput);
	assert.equal(childOutput.messages[0].parts.length, 2, "repeat call on a child message must be idempotent");

	const flakyFirst = {
		messages: [{ info: { role: "user", sessionID: "sess-flaky" }, parts: [{ type: "text", text: "Step 1" }] }],
	};
	await transform({}, flakyFirst);
	assert.equal(flakyFirst.messages[0].parts.length, 2);
	assert.ok(flakyFirst.messages[0].parts[0].text.includes(expectedMarker), "failed session lookup should fail open");

	const flakySecond = {
		messages: [{ info: { role: "user", sessionID: "sess-flaky" }, parts: [{ type: "text", text: "Step 2" }] }],
	};
	await transform({}, flakySecond);
	assert.equal(
		flakySecond.messages[0].parts[0].text,
		rulesBlock,
		"subsequent lookup should recover and keep the routing text out of the child session",
	);
});

test("OpenCode V2: default.setup registers all 79 skills, survives hostile draft.add, registers context/compaction/generate, and gives child sessions the rules alone", async () => {
	const mod = await importFresh(pluginPath);

	await mod.default.setup({});

	const expectedSkillDirs = fs
		.readdirSync(skillsDir, { withFileTypes: true })
		.filter((e) => e.isDirectory() && !e.name.startsWith(".") && fs.existsSync(path.join(skillsDir, e.name, "SKILL.md")))
		.map((e) => e.name)
		.sort();
	assert.equal(expectedSkillDirs.length, 79, "expected 79 skills in skills/*/SKILL.md");

	const addedSkills = [];
	const hooks = new Map();
	const sessionRecords = new Map([
		["v2-root", { id: "v2-root" }],
		["v2-child", { id: "v2-child", parentID: "parent-1" }],
		["v2-compacted", { id: "v2-compacted" }],
	]);

	await mod.default.setup({
		skill: {
			transform: async (fn) => {
				await fn({ add: (s) => addedSkills.push(s) });
			},
		},
		session: {
			get: async ({ sessionID }) => sessionRecords.get(sessionID) ?? { id: sessionID },
			hook: async (name, cb) => {
				hooks.set(name, cb);
			},
		},
	});

	assert.equal(addedSkills.length, 79);
	assert.deepEqual(
		addedSkills.map((s) => s.id).sort(),
		expectedSkillDirs,
	);
	for (const skill of addedSkills) {
		assert.equal(typeof skill.id, "string");
		assert.equal(typeof skill.name, "string");
		assert.equal(typeof skill.description, "string");
		assert.equal(skill.path, path.join(skillsDir, skill.id, "SKILL.md"));
		assert.equal(typeof skill.content, "string");
		assert.ok(!skill.content.startsWith("---"), `skill ${skill.id} content must strip frontmatter`);
		assert.ok(!("location" in skill));
	}
	const registered = new Map(addedSkills.map((s) => [s.id, s]));
	assert.equal(registered.get("tdd").autoinvoke, false, "a user-invoked skill must register with autoinvoke off");
	assert.ok(!("autoinvoke" in registered.get("clean-code")), "a model-visible skill must keep the host default");

	assert.deepEqual([...hooks.keys()].sort(), ["compaction", "context", "generate"]);
	assert.equal(hooks.get("compaction"), hooks.get("context"));
	assert.equal(hooks.get("generate"), hooks.get("context"));

	for (const hookName of ["context", "compaction", "generate"]) {
		const handler = hooks.get(hookName);
		const rootEv = {
			sessionID: "v2-root",
			messages: [{ role: "user", content: [{ type: "text", text: "Run task" }] }],
		};
		await handler(rootEv);
		assert.equal(rootEv.messages[0].content.length, 2);
		assert.ok(rootEv.messages[0].content[0].text.startsWith(`${rulesBlock}\n\n${expectedMarker}`));
		assert.ok(rootEv.messages[0].content[0].text.includes(mod.V2_MAPPING));

		await handler(rootEv);
		assert.equal(rootEv.messages[0].content.length, 2, `${hookName} handler must be idempotent`);

		const childEv = {
			sessionID: "v2-child",
			messages: [{ role: "user", content: [{ type: "text", text: "Leaf task" }] }],
		};
		await handler(childEv);
		assert.equal(childEv.messages[0].content.length, 2);
		assert.equal(
			childEv.messages[0].content[0].text,
			rulesBlock,
			`${hookName} handler must give a child session the rules and no routing text`,
		);
	}

	const compactedEv = {
		sessionID: "v2-compacted",
		messages: [{ role: "assistant", content: [{ type: "compaction", encrypted: "checkpoint" }] }],
	};
	await hooks.get("compaction")(compactedEv);
	assert.equal(compactedEv.messages.length, 2);
	assert.equal(compactedEv.messages[1].role, "user");
	assert.ok(compactedEv.messages[1].content[0].text.startsWith(`${rulesBlock}\n\n${expectedMarker}`));

	const survived = [];
	const survivingHooks = new Map();
	const rejectedId = expectedSkillDirs[10];
	const origError = console.error;
	console.error = () => {};
	try {
		await mod.default.setup({
			skill: {
				transform: async (fn) => {
					await fn({
						add: (s) => {
							if (s.id === rejectedId) throw new Error("Schema rejection");
							survived.push(s.id);
						},
					});
				},
			},
			session: {
				get: async ({ sessionID }) => ({ id: sessionID }),
				hook: async (name, cb) => {
					survivingHooks.set(name, cb);
				},
			},
		});
	} finally {
		console.error = origError;
	}
	assert.equal(survived.length, 78);
	assert.ok(!survived.includes(rejectedId));
	assert.equal(survivingHooks.size, 3);
});

test("Pi Extension & package.json: manifest contract, lifecycle hooks, multi-prompt injection, and compactionSummary ordering", async () => {
	const pkg = JSON.parse(fs.readFileSync(packageJsonPath, "utf8"));
	assert.equal(pkg.name, "magic");
	assert.equal(pkg.version, "0.2.0");
	assert.equal(pkg.type, "module");
	assert.equal(pkg.main, ".opencode/plugins/magic.js");
	assert.ok(Array.isArray(pkg.keywords) && pkg.keywords.includes("pi-package"));
	assert.deepEqual(pkg.pi, {
		extensions: ["./.pi/extensions/magic.ts"],
		skills: ["./skills"],
	});
	assert.equal(pkg.dependencies, undefined);
	assert.deepEqual(Object.keys(pkg.devDependencies), ["skill-evals"]);

	const handlers = new Map();
	const pi = {
		on(event, handler) {
			if (!handlers.has(event)) handlers.set(event, []);
			handlers.get(event).push(handler);
		},
	};
	const extMod = await importFresh(piExtensionPath);
	extMod.default(pi);

	assert.equal((handlers.get("resources_discover") ?? []).length, 0);
	assert.equal((handlers.get("session_before_compact") ?? []).length, 0);
	for (const event of ["session_start", "session_compact", "context"]) {
		assert.equal((handlers.get(event) ?? []).length, 1, `expected one ${event} handler`);
	}

	const emit = async (event, payload = {}) => {
		for (const handler of handlers.get(event) ?? []) {
			await handler({ type: event, ...payload }, {});
		}
	};
	const contextHandler = handlers.get("context")[0];
	const textOf = (msg) =>
		typeof msg.content === "string"
			? msg.content
			: msg.content
					.filter((p) => p.type === "text")
					.map((p) => p.text)
					.join("\n");

	await emit("session_start", { reason: "startup" });

	const history = [];
	const prompts = [
		{ text: "first prompt", providerRequests: 1 },
		{ text: "second prompt with tool loop", providerRequests: 2 },
		{ text: "third prompt", providerRequests: 1 },
	];
	for (const [promptIdx, prompt] of prompts.entries()) {
		history.push({ role: "user", content: [{ type: "text", text: prompt.text }], timestamp: promptIdx });
		for (let req = 1; req <= prompt.providerRequests; req += 1) {
			const res = await contextHandler({ type: "context", messages: structuredClone(history) }, {});
			assert.ok(res, `prompt ${promptIdx + 1} req ${req} must return injected messages`);
			assert.equal(res.messages.length, history.length + 1);
			assert.equal(res.messages[0].role, "user");
			assert.ok(textOf(res.messages[0]).startsWith(`${rulesBlock}\n\n${expectedMarker}`));
			assert.match(textOf(res.messages[0]), /MAGIC_ROUTING=always/);
			assert.match(textOf(res.messages[0]), /# Using Magic/);
			assert.match(textOf(res.messages[0]), /## Pi tool mapping/);

			const duplicateCheck = await contextHandler({ type: "context", messages: res.messages }, {});
			assert.equal(duplicateCheck, undefined, "must not duplicate when bootstrap is already present");

			history.push({ role: "assistant", content: [{ type: "text", text: "ok" }], timestamp: promptIdx });
		}
	}

	await emit("session_compact", { compactionEntry: {}, fromExtension: false });
	const summary1 = { role: "compactionSummary", summary: "Summary 1", tokensBefore: 100, timestamp: 1 };
	const summary2 = { role: "compactionSummary", summary: "Summary 2", tokensBefore: 200, timestamp: 2 };
	const nextUser = { role: "user", content: [{ type: "text", text: "Continue" }], timestamp: 3 };
	const compactedRes = await contextHandler({ type: "context", messages: [summary1, summary2, nextUser] }, {});
	assert.equal(compactedRes.messages.length, 4);
	assert.equal(compactedRes.messages[0], summary1);
	assert.equal(compactedRes.messages[1], summary2);
	assert.equal(compactedRes.messages[2].role, "user");
	assert.match(textOf(compactedRes.messages[2]), /MAGIC_ROUTING=always/);
	assert.equal(compactedRes.messages[3], nextUser);
});

test("OpenCode and Pi inject the rules alone unless MAGIC_ROUTING=always", async (t) => {
	const saved = process.env.MAGIC_ROUTING;
	t.after(() => {
		process.env.MAGIC_ROUTING = saved;
	});

	const core = await importFresh(corePath);
	assert.equal(core.routingEnabled({ MAGIC_ROUTING: "always" }), true);
	for (const env of [{}, { MAGIC_ROUTING: "" }, { MAGIC_ROUTING: "off" }, { MAGIC_ROUTING: "ALWAYS" }]) {
		assert.equal(core.routingEnabled(env), false, `routing must be off for ${JSON.stringify(env)}`);
	}

	delete process.env.MAGIC_ROUTING;

	const mod = await importFresh(pluginPath);
	const plugin = await mod.MagicPlugin({ client: undefined, directory: repoDir });
	const v1Config = {};
	await plugin.config(v1Config);
	assert.deepEqual(v1Config.skills.paths, [skillsDir], "skills stay registered with routing off");
	const v1Output = {
		messages: [{ info: { role: "user", sessionID: "off-root" }, parts: [{ type: "text", text: "Run task" }] }],
	};
	await plugin["experimental.chat.messages.transform"]({}, v1Output);
	assert.equal(v1Output.messages[0].parts.length, 2);
	assert.equal(v1Output.messages[0].parts[0].text, rulesBlock);
	await plugin["experimental.chat.messages.transform"]({}, v1Output);
	assert.equal(v1Output.messages[0].parts.length, 2, "the rules must be added once");

	const addedSkills = [];
	const hooks = new Map();
	await mod.default.setup({
		skill: { transform: async (fn) => fn({ add: (s) => addedSkills.push(s) }) },
		session: { hook: async (name, cb) => hooks.set(name, cb) },
	});
	assert.equal(addedSkills.length, 79, "skills stay registered with routing off");
	const v2Event = { sessionID: "off-root", messages: [{ role: "user", content: [{ type: "text", text: "Run task" }] }] };
	await hooks.get("context")(v2Event);
	assert.equal(v2Event.messages[0].content.length, 2);
	assert.equal(v2Event.messages[0].content[0].text, rulesBlock);
	await hooks.get("context")(v2Event);
	assert.equal(v2Event.messages[0].content.length, 2, "the rules must be added once");

	const handlers = new Map();
	const extMod = await importFresh(piExtensionPath);
	extMod.default({ on: (event, handler) => handlers.set(event, handler) });
	await handlers.get("session_start")({ type: "session_start" }, {});
	const piRes = await handlers.get("context")(
		{ type: "context", messages: [{ role: "user", content: [{ type: "text", text: "Run task" }] }] },
		{},
	);
	assert.equal(piRes.messages.length, 2);
	assert.deepEqual(piRes.messages[0].content, [{ type: "text", text: rulesBlock }]);
	assert.equal(
		await handlers.get("context")({ type: "context", messages: piRes.messages }, {}),
		undefined,
		"the rules must be added once",
	);
});
