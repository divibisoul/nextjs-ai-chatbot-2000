"""Verified original Ravana count/lesson aggregation; no LLM or prototype execution."""
import ast
import asyncio
import hashlib
import json
from enum import Enum
from pathlib import Path
import sys
from typing import Any, Dict, List

PIN = "c5d5095b2f918657b9261a6b958e2f4f013305cb"
SHA = "9506191fa458d386cae7b908ed4a618ab47f44b1bfd639fd8e155214edcc297a"
SOURCE = Path(__file__).resolve().parents[1] / "soul-upstream/ravana/modules/failure_learning_system.py"
with SOURCE.open("rb") as source_file:
    raw = source_file.read(131073)
if len(raw) > 131072:
    raise RuntimeError("RAVANA_SOURCE_BOUND")
if hashlib.sha256(raw).hexdigest() != SHA:
    raise RuntimeError("RAVANA_SOURCE_DIGEST_MISMATCH")
tree = ast.parse(raw, filename=str(SOURCE))
categories = next(n for n in tree.body if isinstance(n, ast.ClassDef) and n.name == "FailureCategory")
original = next(n for n in tree.body if isinstance(n, ast.ClassDef) and n.name == "FailureLearningSystem")
methods = [n for n in original.body if isinstance(n, ast.AsyncFunctionDef)
           and n.name in {"get_failure_insights", "_get_improvement_trends"}]
if len(methods) != 2 or any(m.decorator_list for m in methods):
    raise RuntimeError("RAVANA_SOURCE_CONTRACT_MISMATCH")
# The exact original trend guard is the only safe reachable statement with
# empty prototype history. Do not compile the remaining upstream LLM branch.
trend = next(m for m in methods if m.name == "_get_improvement_trends")
guard = trend.body[1]  # original docstring, then `if len(...) < 2: return []`
expected = ast.parse("if len(self.prototype_history) < 2:\n    return []").body[0]
if ast.dump(guard, include_attributes=False) != ast.dump(expected, include_attributes=False):
    raise RuntimeError("RAVANA_EMPTY_HISTORY_GUARD_CHANGED")
trend.body = [trend.body[0], guard]
# Retain the exact original aggregation method and enum plus guard only.
# No original __init__, LLM, prototype, publishing, tools, module imports.
shell = ast.ClassDef(name="FailureLearningSystem", bases=[], keywords=[], body=methods,
                     decorator_list=[], type_params=[])
program = ast.fix_missing_locations(ast.Module(body=[categories, shell], type_ignores=[]))
ns = {"__name__": "verified_ravana_failure_insights", "Enum": Enum, "Any": Any, "Dict": Dict, "List": List}
exec(compile(program, str(SOURCE), "exec"), ns)

payload = sys.stdin.buffer.read(16385)
if len(payload) > 16384:
    raise ValueError("RAVANA_METADATA_BOUND_EXCEEDED")
def reject_duplicates(items):
    result = {}
    for key, value in items:
        if key in result:
            raise ValueError("RAVANA_DUPLICATE_KEY")
        result[key] = value
    return result
records = json.loads(payload, object_pairs_hook=reject_duplicates)
if not isinstance(records, list) or len(records) > 16:
    raise ValueError("RAVANA_RECORD_BOUND_EXCEEDED")
allowed = {c.value for c in ns["FailureCategory"]} | {"unknown"}
for row in records:
    if set(row) != {"analysis"} or set(row["analysis"]) != {"failure_category", "lessons_learned"}:
        raise ValueError("RAVANA_METADATA_SHAPE")
    if row["analysis"]["failure_category"] not in allowed:
        raise ValueError("RAVANA_CATEGORY_UNKNOWN")
    lessons = row["analysis"]["lessons_learned"]
    if not isinstance(lessons, list) or len(lessons) > 1 or any(not isinstance(v, str) or len(v) > 100 for v in lessons):
        raise ValueError("RAVANA_LESSON_BOUND")
obj = ns["FailureLearningSystem"]()
obj.failure_memory = records
# No prototypes have been observed in this scope. The original trend method
# returns [] for <2 prototypes; no LLM is connected or invoked.
obj.prototype_history = []
proof = asyncio.run(obj.get_failure_insights())
print(json.dumps({"source_pin": PIN, "source_sha256": SHA, "scope": "SOURCE_DERIVED_AGGREGATION_EMPTY_HISTORY_GUARD_ONLY", "result": proof}, ensure_ascii=False))
