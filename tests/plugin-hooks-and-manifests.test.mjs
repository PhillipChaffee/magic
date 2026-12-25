import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { pathToFileURL } from "node:url";

const repoDir = path.resolve(import.meta.dirname, "..");
const hooksDir = path.join(repoDir, "hooks");
const sessionStartHook = path.join(hooksDir, "session-start");
const runHookCmd = path.join(hooksDir, "run-hook.cmd");
const bashBin = spawnSync("bash", ["-c", 'printf "%s" "$BASH"'], { encoding: "utf8" }).stdout.trim() || "/bin/bash";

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
const expectedRulesBlock = `<magic-rules>\nThese rules apply in every session.\n\n${ruleBodies.join("\n\n")}\n</magic-rules>`;

function parseHookOutput(stdout, shape, { event = "SessionStart", rules = shape !== "cursor" } = {}) {
	const payload = JSON.parse(stdout);
	const keys = Object.keys(payload);
	let context;
	if (shape === "nested") {
		assert.deepEqual(keys, ["hookSpecificOutput"]);
		assert.equal(payload.hookSpecificOutput.hookEventName, event);
		assert.deepEqual(Object.keys(payload.hookSpecificOutput).sort(), ["additionalContext", "hookEventName"]);
		context = payload.hookSpecificOutput.additionalContext;
	} else if (shape === "cursor") {
		assert.deepEqual(keys, ["additional_context"]);
		context = payload.additional_context;
	} else if (shape === "sdk") {
		assert.deepEqual(keys, ["additionalContext"]);
		context = payload.additionalContext;
	} else {
		assert.fail(`unknown shape: ${shape}`);
	}
	const routingAt = context.indexOf("<magic-routing>\nThe user turned on magic routing for every session");
	if (rules) {
		assert.ok(context.startsWith(expectedRulesBlock), "context must start with the rules block built from rules/*.md");
		assert.equal(routingAt, expectedRulesBlock.length + 2, "the routing block must follow the rules block");
	} else {
		assert.equal(routingAt, 0, "context must start with the routing block");
		assert.doesNotMatch(context, /<magic-rules>/);
	}
	assert.match(context, /magic:using-magic/);
	assert.ok(context.includes(path.join(repoDir, "skills")), "routing text must name the skills directory");
	assert.match(context, /# Using Magic/);
	assert.doesNotMatch(context, /Error reading using-magic skill/);
	assert.ok(context.length < 10000, `hook context is ${context.length} characters; Claude Code drops it at 10,000`);
	return context;
}

test("hooks/hooks.json and hooks/hooks-cursor.json register cross-platform SessionStart commands", () => {
	const claudeHooks = JSON.parse(fs.readFileSync(path.join(hooksDir, "hooks.json"), "utf8"));
	const hookEntry = claudeHooks?.hooks?.SessionStart?.[0]?.hooks?.[0];
	assert.ok(hookEntry, "missing SessionStart[0].hooks[0] in hooks/hooks.json");
	assert.equal(hookEntry.type, "command");
	assert.equal(hookEntry.shell, "bash");
	assert.equal(hookEntry.async, false);
	assert.equal(hookEntry.command, '"${CLAUDE_PLUGIN_ROOT}/hooks/run-hook.cmd" session-start');
	assert.equal(hookEntry.powershell, '& "${CLAUDE_PLUGIN_ROOT}/hooks/run-hook.cmd" session-start');

	assert.equal(claudeHooks.hooks.SessionStart[0].matcher, "startup|resume|clear|compact");
	const subagentEntry = claudeHooks?.hooks?.SubagentStart?.[0];
	assert.ok(subagentEntry, "missing SubagentStart[0] in hooks/hooks.json");
	assert.equal(subagentEntry.matcher, undefined, "SubagentStart must run for every agent type");
	assert.equal(subagentEntry.hooks[0].command, '"${CLAUDE_PLUGIN_ROOT}/hooks/run-hook.cmd" session-start subagent-start');
	assert.equal(subagentEntry.hooks[0].powershell, '& "${CLAUDE_PLUGIN_ROOT}/hooks/run-hook.cmd" session-start subagent-start');

	const cursorHooks = JSON.parse(fs.readFileSync(path.join(hooksDir, "hooks-cursor.json"), "utf8"));
	assert.equal(cursorHooks.version, 1);
	assert.equal(cursorHooks?.hooks?.sessionStart?.[0]?.command, "./hooks/run-hook.cmd session-start");

	for (const script of [runHookCmd, sessionStartHook]) {
		fs.accessSync(script, fs.constants.X_OK);
	}
});

test("session-start and run-hook.cmd emit mutually exclusive harness JSON shapes and survive empty PATH, bare filenames, backslash paths, and early-closed stdout", (t) => {
	const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "dot-agents-hooks-"));
	t.after(() => fs.rmSync(tmpDir, { recursive: true, force: true }));

	const envCases = [
		{
			name: "Claude Code nested hookSpecificOutput",
			shape: "nested",
			env: { HOME: tmpDir, PATH: process.env.PATH ?? "", CLAUDE_PLUGIN_ROOT: repoDir, MAGIC_ROUTING: "always" },
		},
		{
			name: "Cursor additional_context precedence over CLAUDE_PLUGIN_ROOT",
			shape: "cursor",
			env: {
				HOME: tmpDir,
				PATH: process.env.PATH ?? "",
				CURSOR_PLUGIN_ROOT: repoDir,
				CLAUDE_PLUGIN_ROOT: repoDir,
				MAGIC_ROUTING: "always",
			},
		},
		{
			name: "Copilot CLI top-level additionalContext",
			shape: "sdk",
			env: {
				HOME: tmpDir,
				PATH: process.env.PATH ?? "",
				COPILOT_CLI: "1",
				CLAUDE_PLUGIN_ROOT: repoDir,
				MAGIC_ROUTING: "always",
			},
		},
		{
			name: "Empty PATH survival",
			shape: "nested",
			env: { HOME: tmpDir, PATH: "", CLAUDE_PLUGIN_ROOT: repoDir, MAGIC_ROUTING: "always" },
		},
	];

	for (const { name, shape, env } of envCases) {
		for (const args of [[sessionStartHook], [runHookCmd, "session-start"]]) {
			const res = spawnSync(bashBin, args, { env, encoding: "utf8" });
			assert.equal(res.status, 0, `${name} (${args.join(" ")}) failed: ${res.stderr}`);
			assert.equal(res.stderr, "");
			parseHookOutput(res.stdout, shape);
		}
	}

	for (const cmd of ["exec \"$1\" session-start", "exec \"$1\" run-hook.cmd session-start"]) {
		const res = spawnSync(bashBin, ["-c", cmd, "_", bashBin], {
			cwd: hooksDir,
			env: { HOME: tmpDir, PATH: "", CLAUDE_PLUGIN_ROOT: repoDir, MAGIC_ROUTING: "always" },
			encoding: "utf8",
		});
		assert.equal(res.status, 0, res.stderr);
		parseHookOutput(res.stdout, "nested");
	}

	const backslashRoot = path.join(tmpDir, "backslash-root");
	fs.mkdirSync(backslashRoot, { recursive: true });
	fs.symlinkSync(hooksDir, path.join(backslashRoot, "hooks"));
	fs.symlinkSync(path.join(repoDir, "skills"), path.join(backslashRoot, "skills"));
	fs.symlinkSync(rulesDir, path.join(backslashRoot, "rules"));
	fs.symlinkSync(sessionStartHook, path.join(backslashRoot, "hooks\\session-start"));
	const backslashRes = spawnSync(bashBin, ["hooks\\session-start"], {
		cwd: backslashRoot,
		env: { HOME: tmpDir, PATH: "", CLAUDE_PLUGIN_ROOT: repoDir, MAGIC_ROUTING: "always" },
		encoding: "utf8",
	});
	assert.equal(backslashRes.status, 0, backslashRes.stderr);
	parseHookOutput(backslashRes.stdout, "nested");

	for (const target of [
		`"${bashBin}" "${sessionStartHook}" | :`,
		`"${bashBin}" "${runHookCmd}" session-start | :`,
	]) {
		const closedRes = spawnSync(bashBin, ["-o", "pipefail", "-c", target], {
			env: { HOME: tmpDir, PATH: process.env.PATH ?? "", CLAUDE_PLUGIN_ROOT: repoDir, MAGIC_ROUTING: "always" },
			encoding: "utf8",
		});
		assert.equal(closedRes.status, 0, closedRes.stderr);
		assert.equal(closedRes.stderr, "");
	}

	const straceCheck = spawnSync("which", ["strace"], { encoding: "utf8" });
	if (process.platform === "linux" && straceCheck.status === 0) {
		for (const args of [[sessionStartHook], [runHookCmd, "session-start"]]) {
			const forkLog = path.join(tmpDir, "forks.log");
			const traceRes = spawnSync(
				straceCheck.stdout.trim(),
				["-f", "-qq", "-e", "trace=fork,vfork,clone,clone3", "-o", forkLog, bashBin, ...args],
				{
					env: { HOME: tmpDir, PATH: process.env.PATH ?? "", CLAUDE_PLUGIN_ROOT: repoDir, MAGIC_ROUTING: "always" },
					encoding: "utf8",
				},
			);
			assert.equal(traceRes.status, 0, traceRes.stderr);
			const logText = fs.readFileSync(forkLog, "utf8");
			assert.doesNotMatch(logText, /(?:fork|clone3?)\(/, `expected zero child forks for ${args.join(" ")}`);
		}
	}
});

test("session-start injects only the rules unless MAGIC_ROUTING=always, and nothing on Cursor", (t) => {
	const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "dot-agents-hooks-off-"));
	t.after(() => fs.rmSync(tmpDir, { recursive: true, force: true }));
	const base = { HOME: tmpDir, PATH: process.env.PATH ?? "" };

	for (const args of [[sessionStartHook], [runHookCmd, "session-start"]]) {
		for (const routing of [{}, { MAGIC_ROUTING: "" }, { MAGIC_ROUTING: "off" }, { MAGIC_ROUTING: "ALWAYS" }]) {
			const claude = spawnSync(bashBin, args, {
				env: { ...base, CLAUDE_PLUGIN_ROOT: repoDir, ...routing },
				encoding: "utf8",
			});
			assert.equal(claude.status, 0, claude.stderr);
			assert.equal(claude.stderr, "");
			const payload = JSON.parse(claude.stdout);
			assert.equal(payload.hookSpecificOutput.hookEventName, "SessionStart");
			assert.equal(
				payload.hookSpecificOutput.additionalContext,
				expectedRulesBlock,
				`Claude Code must get the rules alone for ${JSON.stringify(routing)}`,
			);

			const cursor = spawnSync(bashBin, args, {
				env: { ...base, CURSOR_PLUGIN_ROOT: repoDir, CLAUDE_PLUGIN_ROOT: repoDir, ...routing },
				encoding: "utf8",
			});
			assert.equal(cursor.status, 0, cursor.stderr);
			assert.equal(cursor.stderr, "");
			assert.deepEqual(JSON.parse(cursor.stdout), {}, `Cursor must get an empty object for ${JSON.stringify(routing)}`);
		}
	}
});

test("the subagent-start event gets the rules and never the routing text", (t) => {
	const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "dot-agents-hooks-sub-"));
	t.after(() => fs.rmSync(tmpDir, { recursive: true, force: true }));
	const base = { HOME: tmpDir, PATH: "", CLAUDE_PLUGIN_ROOT: repoDir };

	for (const args of [[sessionStartHook, "subagent-start"], [runHookCmd, "session-start", "subagent-start"]]) {
		for (const routing of [{}, { MAGIC_ROUTING: "always" }]) {
			const res = spawnSync(bashBin, args, { env: { ...base, ...routing }, encoding: "utf8" });
			assert.equal(res.status, 0, res.stderr);
			assert.equal(res.stderr, "");
			assert.deepEqual(JSON.parse(res.stdout), {
				hookSpecificOutput: { hookEventName: "SubagentStart", additionalContext: expectedRulesBlock },
			});
		}
	}
});

test("the bash hook and lib/bootstrap-core.js build the same rules block", async () => {
	const core = await import(pathToFileURL(path.join(repoDir, "lib/bootstrap-core.js")).href);
	const res = spawnSync(bashBin, [sessionStartHook], {
		env: { HOME: os.tmpdir(), PATH: "", CLAUDE_PLUGIN_ROOT: repoDir },
		encoding: "utf8",
	});
	assert.equal(res.status, 0, res.stderr);
	assert.equal(JSON.parse(res.stdout).hookSpecificOutput.additionalContext, core.loadRulesContent(repoDir));
});

test("the Codex plugin runs the session and subagent hooks from its own hook map", () => {
	const codexPlugin = JSON.parse(fs.readFileSync(path.join(repoDir, ".codex-plugin/plugin.json"), "utf8"));
	assert.equal(codexPlugin.hooks, "./hooks/hooks-codex.json");
	const codexHooks = JSON.parse(fs.readFileSync(path.join(repoDir, codexPlugin.hooks), "utf8"));
	assert.deepEqual(Object.keys(codexHooks.hooks).sort(), ["SessionStart", "SubagentStart"]);
	assert.equal(codexHooks.hooks.SessionStart[0].matcher, "startup|resume|clear|compact");
	assert.equal(codexHooks.hooks.SubagentStart[0].matcher, undefined);
	const commands = {
		SessionStart: '"${CLAUDE_PLUGIN_ROOT}/hooks/run-hook.cmd" session-start',
		SubagentStart: '"${CLAUDE_PLUGIN_ROOT}/hooks/run-hook.cmd" session-start subagent-start',
	};
	for (const [event, command] of Object.entries(commands)) {
		assert.deepEqual(codexHooks.hooks[event][0].hooks, [{ type: "command", command }]);
	}
});

test("Claude Code, Cursor, and Codex plugin and marketplace manifests satisfy schema contracts", () => {
	const claudePlugin = JSON.parse(
		fs.readFileSync(path.join(repoDir, ".claude-plugin/plugin.json"), "utf8"),
	);
	assert.equal(claudePlugin.name, "magic");
	assert.equal(claudePlugin.version, "0.2.0");
	assert.equal(claudePlugin.repository, "https://github.com/PhillipChaffee/magic");

	const claudeMarketplace = JSON.parse(
		fs.readFileSync(path.join(repoDir, ".claude-plugin/marketplace.json"), "utf8"),
	);
	assert.equal(claudeMarketplace.name, "magic-dev");
	assert.equal(claudeMarketplace.plugins?.[0]?.name, "magic");
	assert.equal(claudeMarketplace.plugins?.[0]?.version, "0.2.0");
	assert.equal(claudeMarketplace.plugins?.[0]?.source, "./");

	const cursorPlugin = JSON.parse(
		fs.readFileSync(path.join(repoDir, ".cursor-plugin/plugin.json"), "utf8"),
	);
	assert.equal(cursorPlugin.name, "magic");
	assert.equal(cursorPlugin.displayName, "magic");
	assert.equal(cursorPlugin.version, "0.2.0");
	assert.equal(cursorPlugin.skills, "./skills/");
	assert.equal(cursorPlugin.agents, "./agents/");
	assert.equal(cursorPlugin.rules, "./rules/");
	assert.equal(cursorPlugin.hooks, "./hooks/hooks-cursor.json");

	const cursorMarketplace = JSON.parse(
		fs.readFileSync(path.join(repoDir, ".cursor-plugin/marketplace.json"), "utf8"),
	);
	assert.equal(cursorMarketplace.name, "magic-dev");
	assert.equal(cursorMarketplace.plugins?.[0]?.name, "magic");
	assert.equal(cursorMarketplace.plugins?.[0]?.version, "0.2.0");
	assert.equal(cursorMarketplace.plugins?.[0]?.source, "./");

	const codexPlugin = JSON.parse(
		fs.readFileSync(path.join(repoDir, ".codex-plugin/plugin.json"), "utf8"),
	);
	assert.equal(codexPlugin.name, "magic");
	assert.equal(codexPlugin.version, "0.2.0");
	assert.equal(codexPlugin.skills, "./skills/");
	assert.equal(codexPlugin.hooks, "./hooks/hooks-codex.json");
	assert.ok(codexPlugin.interface && typeof codexPlugin.interface === "object");

	const codexMarketplace = JSON.parse(
		fs.readFileSync(path.join(repoDir, ".agents/plugins/marketplace.json"), "utf8"),
	);
	assert.equal(codexMarketplace.name, "magic-dev");
	assert.deepEqual(codexMarketplace.plugins, [
		{
			name: "magic",
			source: { source: "url", url: "./" },
			policy: { installation: "AVAILABLE", authentication: "ON_INSTALL" },
			category: "Developer Tools",
		},
	]);
});

test("session-start names an absolute skills directory when no harness sets the plugin root", (t) => {
	const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "dot-agents-hooks-root-"));
	t.after(() => fs.rmSync(tmpDir, { recursive: true, force: true }));

	const res = spawnSync(bashBin, ["./hooks/session-start"], {
		cwd: repoDir,
		env: { HOME: tmpDir, PATH: "", MAGIC_ROUTING: "always" },
		encoding: "utf8",
	});
	assert.equal(res.status, 0, res.stderr);
	assert.ok(res.stdout.includes(`Magic's skills are in ${path.join(repoDir, "skills")}.`), res.stdout.slice(0, 400));
});
