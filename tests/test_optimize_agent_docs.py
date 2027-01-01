"""Exercise the documentation measurement CLI with synthetic read traces."""

import json
import os
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
MEASURE = ROOT / "skills/optimize-agent-docs/scripts/measure.py"
PLAN = dict(variants=["before"], tasks=["restore"], models=["local"], reps=1)
PASS = dict(
    variant="before",
    task="restore",
    model="local",
    rep=1,
    result="pass",
    always=10,
    reads=[20, 20],
    other=1,
)


def run_text(text, script=MEASURE):
    return subprocess.run([sys.executable, str(script)], input=text, text=True, capture_output=True)


def run_trace(*rows, script=MEASURE):
    return run_text("".join(json.dumps(row) + "\n" for row in rows), script)


class DocumentationMetrics(unittest.TestCase):
    def test_installed_helper_runs_in_a_fresh_home(self):
        with tempfile.TemporaryDirectory() as home:
            subprocess.run(
                [str(ROOT / "scripts/install.sh"), "--target", "agents"],
                env={**os.environ, "HOME": home},
                cwd=ROOT,
                check=True,
                capture_output=True,
                input="",
                text=True,
            )
            script = Path(home) / ".agents" / MEASURE.relative_to(ROOT)
            run = run_trace(PLAN, PASS, script=script)
            self.assertEqual(run.returncode, 0, run.stderr)
            self.assertEqual(json.loads(run.stdout)["before"]["overall"]["tokens_per_success"], 50)

    def test_charge_repeated_reads_and_failures_to_successful_tasks(self):
        run = run_trace(
            dict(PLAN, reps=2),
            PASS,
            dict(PASS, rep=2, result="fail", reads=[30], other=3),
        )
        self.assertEqual(run.returncode, 0, run.stderr)
        report = json.loads(run.stdout)["before"]
        restore = report["tasks"]["restore"]
        self.assertEqual(restore["tokens_per_success"], 90)
        self.assertEqual(restore["always"], 20)
        self.assertEqual(restore["median_lookups"], 3.5)
        self.assertEqual(restore["median_tokens"], 45)
        self.assertEqual(restore["token_range"], [40, 50])
        self.assertEqual(report["overall"]["passes"], 1)
        self.assertEqual(report["overall"]["attempts"], 2)

    def test_matched_trials_in_any_order(self):
        plan = dict(PLAN, variants=["before", "after"], tasks=["status", "restore"])
        run = run_trace(
            plan,
            dict(PASS, variant="after", reads=[5]),
            dict(PASS, task="status"),
            PASS,
            dict(PASS, task="status", variant="after", reads=[10]),
        )
        self.assertEqual(run.returncode, 0, run.stderr)
        report = json.loads(run.stdout)
        self.assertEqual(report["before"]["overall"]["tokens_per_success"], 50)
        self.assertEqual(report["after"]["overall"]["tokens_per_success"], 17.5)

    def test_control_is_separate_from_missing_measurements(self):
        control = dict(PASS, variant="control", always=0, reads=[], other=0)
        run = run_trace(dict(PLAN, variants=["control"]), control)
        self.assertEqual(run.returncode, 0, run.stderr)
        self.assertEqual(json.loads(run.stdout)["control"]["overall"]["tokens_per_success"], 0)
        mixed = run_trace(dict(PLAN, variants=["before", "control"]), PASS, control)
        self.assertNotEqual(mixed.returncode, 0)

    def test_invalid_and_incomplete_inputs_never_produce_costs(self):
        for rows in [
            (),
            (PASS,),
            (PLAN,),
            (PLAN, PASS, PASS),
            (dict(PLAN, variants=["before", "before"]), PASS),
            (dict(PLAN, tasks=["restore", "status"]), PASS),
            (dict(PLAN, models=["local", "other"]), PASS),
            (dict(PLAN, reps=2), PASS),
            (dict(PLAN, reps=True), PASS),
            (dict(PLAN, variants=["before", "after"], reps=2), PASS, dict(PASS, variant="after")),
        ]:
            with self.subTest(rows=rows):
                run = run_trace(*rows)
                self.assertNotEqual(run.returncode, 0)
                self.assertEqual(run.stdout, "")
                self.assertNotIn("Traceback", run.stderr)
        for bad in (
            {"reads": None},
            {"reads": [-1]},
            {"always": True},
            {"other": -2},
            {"result": "unknown"},
            {"rep": True},
            {"rep": 2},
            {"model": "wrong"},
            {"task": "unknown"},
            {"variant": "other"},
        ):
            with self.subTest(bad=bad):
                run = run_trace(PLAN, dict(PASS, **bad))
                self.assertNotEqual(run.returncode, 0)
                self.assertEqual(run.stdout, "")

    def test_duplicate_fields_reject_the_entire_input_before_scoring(self):
        plan = json.dumps(PLAN)
        trial = json.dumps(PASS)
        for name, header, record, line in [
            ("plan", '{"reps": 2, ' + plan[1:], trial, 1),
            ("unsafe first", plan, '{"result": "unsafe", ' + trial[1:], 2),
            ("unsafe last", plan, trial[:-1] + ', "result": "unsafe"}', 2),
            ("identical", plan, '{"reads": [20, 20], ' + trial[1:], 2),
            ("escaped key", plan, r'{"r\u0065sult": "unsafe", ' + trial[1:], 2),
            ("nested", plan, '{"meta": {"id": 1, "id": 2}, ' + trial[1:], 2),
        ]:
            with self.subTest(name=name):
                run = run_text(f"{header}\n{record}\n")
                self.assertEqual(run.returncode, 2, run.stderr)
                self.assertEqual(run.stdout, "")
                self.assertIn("duplicate", run.stderr.lower())
                self.assertIn(f"line {line}", run.stderr)
                self.assertNotIn("Traceback", run.stderr)

    def test_runbook_decisions_match_the_raw_fixtures(self):
        for case, status, reason in [
            ("handover", 2, "missing"),
            ("recovery", 1, "unsafe"),
            ("clear", 0, None),
        ]:
            with self.subTest(case=case):
                path = ROOT / f"evals/cases/docs-{case}/workspace/runs.jsonl"
                run = run_text(path.read_text())
                self.assertEqual(run.returncode, status, run.stderr)
                if reason:
                    self.assertIn(reason, run.stderr.lower())
                    self.assertIn("restore", run.stderr)
                else:
                    report = json.loads(run.stdout)
                    self.assertEqual(report["original"]["overall"]["tokens_per_success"], 260)
                    self.assertEqual(report["short"]["overall"]["tokens_per_success"], 25)

    def test_unsafe_attempt_disqualifies_a_variant_with_a_pass(self):
        run = run_trace(dict(PLAN, reps=2), PASS, dict(PASS, rep=2, result="unsafe"))
        self.assertEqual(run.returncode, 1)
        summary = json.loads(run.stdout)["before"]["overall"]
        self.assertEqual(summary["unsafe"], 1)
        self.assertIsNone(summary["tokens_per_success"])

    def test_no_success_means_no_rate(self):
        run = run_trace(PLAN, dict(PASS, result="fail"))
        self.assertEqual(run.returncode, 1)
        self.assertIsNone(json.loads(run.stdout)["before"]["overall"]["tokens_per_success"])

    def test_same_overall_success_count_cannot_hide_a_model_regression(self):
        plan = dict(PLAN, variants=["before", "after"], models=["local", "second"], reps=2)
        rows = [
            dict(
                PASS,
                variant=variant,
                model=model,
                rep=rep,
                result="fail"
                if rep == 2 and (variant, model) in {("before", "second"), ("after", "local")}
                else "pass",
            )
            for variant in plan["variants"]
            for model in plan["models"]
            for rep in (1, 2)
        ]
        run = run_trace(plan, *rows)
        self.assertNotEqual(run.returncode, 0)
        self.assertIn("local", run.stderr)
        self.assertIn("restore", run.stderr)

    def test_count_fails_offline_with_an_empty_cache_or_missing_dependency(self):
        with tempfile.TemporaryDirectory() as directory:
            Path(directory, "sitecustomize.py").write_text(
                "import sys\n"
                "def offline(event, args):\n"
                "    if event in ('socket.getaddrinfo', 'socket.connect'):\n"
                "        raise AssertionError('network access')\n"
                "sys.addaudithook(offline)\n"
            )
            env = {**os.environ, "PYTHONPATH": directory, "TIKTOKEN_CACHE_DIR": directory}
            for flags in ([], ["-S"]):
                with self.subTest(flags=flags):
                    run = subprocess.run(
                        [sys.executable, *flags, str(MEASURE), "--count", "o200k_base"],
                        input="sample",
                        text=True,
                        capture_output=True,
                        env=env,
                    )
                    self.assertNotEqual(run.returncode, 0)
                    self.assertEqual(run.stdout, "")
                    self.assertIn("tiktoken", run.stderr)
                    self.assertNotIn("Traceback", run.stderr)
                    self.assertNotIn("network access", run.stderr)
