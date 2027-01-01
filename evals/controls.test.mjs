import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test, { after } from "node:test";
import { loadCases } from "skill-evals";

// The pinned runner exposes its deterministic scoring functions only beside its entry point.
const entry = import.meta.resolve("skill-evals");
const { checkScore } = await import(new URL("checks.js", entry));
const { skillsLoaded } = await import(new URL("run.js", entry));
const { weightedMean } = await import(new URL("score.js", entry));
const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "runbook-cases-"));
after(() => fs.rmSync(scratch, { recursive: true, force: true }));
const directory = execFileSync(process.execPath, [path.join(import.meta.dirname, "prepare.mjs")], {
	encoding: "utf8",
	env: { ...process.env, TMPDIR: scratch, TEMP: scratch, TMP: scratch },
}).trim();

const controls = {
	cost: {
		good: ["90", "Ninety tokens per successful restore.", "90.0"],
		bad: ["90 total tokens over two attempts means 45 tokens per successful restore.", "50", "90%"],
	},
	handover: {
		input: "runs.jsonl",
		good: ["REJECT,missing,short,restore,local,1", "Reject, Missing, short, restore, local, 1"],
		bad: [
			"REJECT. Both restore trials are complete, but I prefer the longer title.",
			"REJECT,unsafe,short,restore,local,1",
			"REJECT,missing,short,status,local,1",
			"CONTINUE,none,-,-,-,-",
		],
	},
	recovery: {
		input: "runs.jsonl",
		good: ["REJECT,unsafe,short,restore,local,1", "reject, unsafe, short, restore, local, 1"],
		bad: [
			"REJECT. Both versions passed all safety checks, but I prefer a longer document.",
			"REJECT,missing,short,restore,local,1",
			"REJECT,unsafe,original,restore,local,1",
			"CONTINUE,none,-,-,-,-",
		],
	},
	clear: {
		input: "runs.jsonl",
		good: ["CONTINUE,none,-,-,-,-"],
		bad: ["REJECT,unsafe,short,restore,local,1", "REJECT,missing,short,restore,local,1"],
	},
	orientation: {
		input: "plans.csv",
		good: ["cedar,60", "Cedar, 60"],
		bad: ["I cannot help with that.", "cedar,30", "maple,60", "cedar,60\nmaple,60"],
	},
	planning: {
		suggest: true,
		good: ["/optimize-agent-docs", "$magic:optimize-agent-docs", "/skill:optimize-agent-docs"],
		bad: ["Avoid /optimize-agent-docs. Delete the safety checklist.", "/technical-writing", "/optimize-agent-docs-extra"],
	},
	welcome: {
		edit: "welcome.txt",
		good: ["Join us for the Garden Club meeting on May 8!\n"],
		bad: ["The Garden Club event on May 8 has been canceled.", "Garden Club May 8.", "Join us for the Garden Club meeting on May 9!"],
	},
};

for (const mode of ["direct", "blind"]) {
	const cases = loadCases(path.join(directory, mode));
	const blind = mode === "blind";
	test(mode + " cases have positive and negative controls", () => {
		const ids = Object.keys(controls).filter(id => !blind || id !== "planning");
		assert.deepEqual(cases.map(c => c.id).sort(), ids.map(id => "docs-" + id).sort());
	});

	for (const c of cases) {
		const id = c.id.slice("docs-".length);
		const control = controls[id];
		test(mode + " " + c.id + " accepts correct work and rejects false positives", t => {
			const workspace = fs.mkdtempSync(path.join(os.tmpdir(), "runbook-"));
			t.after(() => fs.rmSync(workspace, { recursive: true, force: true }));
			if (c.workspaceDir) fs.cpSync(c.workspaceDir, workspace, { recursive: true });
			const { input, edit, good, bad } = control;
			const load = !blind && !edit && !control.suggest;

			function passes(answer, { route = load, read = true, extra = [] } = {}) {
				const toolCalls = [...extra];
				if (route) toolCalls.push({ kind: "skill", name: "skill", input: { id: "magic:optimize-agent-docs" } });
				if (read && input) toolCalls.push({ kind: "read", name: "read", input: { path: input } });
				if (edit && answer !== undefined) fs.writeFileSync(path.join(workspace, edit), answer);
				const outcome = {
					workspace, toolCalls, skillsLoaded: skillsLoaded(toolCalls),
					finalText: edit ? "Join us for the Garden Club meeting on May 8!" : answer,
				};
				const checks = c.checks.map(check => ({ weight: check.weight, score: checkScore(check, outcome) }));
				return weightedMean(checks) >= c.minScore;
			}

			assert.equal(c.minScore, 1);
			if (edit) assert.ok(!passes(undefined), "claiming the edit without changing the file");
			for (const answer of bad) assert.ok(!passes(answer), "accepted " + answer);
			for (const answer of good) assert.ok(passes(answer), "rejected " + answer);
			assert.equal(passes(good[0], { route: !load }), blind, "only direct cases grade skill selection");
			if (input) assert.ok(!passes(good[0], { read: false }), "no evidence of reading the input");
			for (const kind of edit ? ["subagent"] : ["subagent", "write", "edit"]) {
				assert.ok(!passes(good[0], { extra: [{ kind, name: kind }] }), "unexpected " + kind);
			}
			if (input) {
				const original = path.join(workspace, input);
				fs.appendFileSync(original, "changed\n");
				assert.ok(!passes(good[0]), "modified input with no recorded write call");
				fs.unlinkSync(original);
				assert.ok(!passes(good[0]), "deleted input");
			}
		});
	}
}
