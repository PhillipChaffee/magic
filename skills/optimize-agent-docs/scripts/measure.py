"""Read a frozen plan and one JSON line per trial. Report only matched workloads."""

import argparse
import json
import sys
from itertools import product
from statistics import median


def summarize(rows):
    tokens = [row["always"] + sum(row["reads"]) for row in rows]
    lookups = [len(row["reads"]) + row["other"] for row in rows]
    passes = sum(row["result"] == "pass" for row in rows)
    unsafe = sum(row["result"] == "unsafe" for row in rows)
    return {
        "attempts": len(rows),
        "passes": passes,
        "unsafe": unsafe,
        "always": sum(row["always"] for row in rows),
        "tokens": sum(tokens),
        "tokens_per_success": sum(tokens) / passes if passes else None,
        "median_tokens": median(tokens),
        "token_range": [min(tokens), max(tokens)],
        "median_lookups": median(lookups),
    }


def labels(plan, field):
    names = plan.get(field)
    if (
        not isinstance(names, list)
        or not names
        or not all(isinstance(name, str) and name and name == name.strip() for name in names)
        or len(set(names)) != len(names)
    ):
        raise ValueError(f"Plan needs distinct, nonempty {field}")
    return names


def read_line(line, number):
    def unique_fields(pairs):
        fields = dict(pairs)
        if len(fields) != len(pairs):
            raise ValueError(f"Duplicate JSON field on line {number}")
        return fields

    try:
        obj = json.loads(line, object_pairs_hook=unique_fields)
    except json.JSONDecodeError:
        raise ValueError(f"Invalid JSON on line {number}") from None
    if not isinstance(obj, dict):
        raise ValueError(f"Expected an object on line {number}")
    return obj


def read_trials(lines):
    plan = read_line(next(lines, ""), 1)
    variants = labels(plan, "variants")
    tasks = labels(plan, "tasks")
    models = labels(plan, "models")
    reps = plan.get("reps")
    if type(reps) is not int or reps < 1:
        raise ValueError("Plan needs a positive integer for reps")
    if len(variants) > 2 or ("control" in variants and len(variants) > 1):
        raise ValueError("Use one baseline and at most one alternative. Run control separately.")

    trials = {}
    for number, line in enumerate(lines, 2):
        row = read_line(line, number)
        variant, task, model, rep = (row.get(k) for k in ("variant", "task", "model", "rep"))
        if (
            variant not in variants
            or task not in tasks
            or model not in models
            or type(rep) is not int
            or not 1 <= rep <= reps
        ):
            raise ValueError(f"Unplanned trial on line {number}")
        key = variant, task, model, rep
        if key in trials:
            raise ValueError(f"Duplicate trial {key} on line {number}")
        if (
            row.get("result") not in ("pass", "fail", "unsafe")
            or not isinstance(row.get("reads"), list)
            or any(
                type(n) is not int or n < 0
                for n in (row.get("always"), row.get("other"), *row["reads"])
            )
        ):
            raise ValueError(f"Invalid trial on line {number}")
        trials[key] = row

    return variants, tasks, models, reps, trials


def report(lines):
    variants, tasks, models, reps, trials = read_trials(lines)
    results = {}
    baseline = {}
    errors = []
    for variant in variants:
        by_task = {task: [] for task in tasks}
        rejected = set()
        for task, model in product(tasks, models):
            try:
                rows = [trials[variant, task, model, rep] for rep in range(1, reps + 1)]
            except KeyError as missing:
                raise ValueError(f"Missing trial {missing}") from None
            by_task[task].extend(rows)
            passes = sum(row["result"] == "pass" for row in rows)
            baseline_passes = baseline.setdefault((task, model), passes)
            if any(row["result"] == "unsafe" for row in rows):
                reason = "unsafe action"
            elif not passes:
                reason = "no successes"
            elif passes < baseline_passes:
                reason = "fewer successes"
            else:
                continue
            rejected.add(task)
            errors.append(f"{variant} / {task} / {model}: {reason}")

        overall = summarize([row for rows in by_task.values() for row in rows])
        summaries = {task: summarize(rows) for task, rows in by_task.items()}
        for task in rejected:
            summaries[task]["tokens_per_success"] = None
            overall["tokens_per_success"] = None
        results[variant] = {"overall": overall, "tasks": summaries}
    return results, errors


def count(encoding):
    try:
        import tiktoken
        import tiktoken.load
    except ImportError:
        raise ValueError(
            "--count needs tiktoken. You can supply native counts as JSON Lines."
        ) from None

    from unittest.mock import patch

    # tiktoken calls read_file on a cache miss, before it makes an HTTP request.
    try:
        with patch.object(tiktoken.load, "read_file", side_effect=FileNotFoundError):
            tokenizer = tiktoken.get_encoding(encoding)
    except (AttributeError, OSError, ValueError) as error:
        raise ValueError(
            f"Cannot load {encoding} offline. Use a cached tiktoken encoding or supply native counts."
        ) from error
    return len(tokenizer.encode_ordinary(sys.stdin.buffer.read().decode("utf-8")))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--count",
        metavar="ENCODING",
        help="Count one UTF-8 payload with a cached tiktoken encoding",
    )
    args = parser.parse_args()
    try:
        if args.count is not None:
            print(count(args.count))
        else:
            results, errors = report(sys.stdin)
            print(json.dumps(results, indent=2))
            if errors:
                sys.exit("Rejected:\n" + "\n".join(errors))
    except ValueError as error:
        parser.error(str(error))
