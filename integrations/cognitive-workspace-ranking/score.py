"""Execute exact pure recovered Cognitive Workspace lexical scorer, nothing else."""
import ast
import hashlib
import json
from pathlib import Path
import sys

PIN = "6740fc3b69a842ccc49663ac6c371600d0d9fc2e"
SHA = "2c4562a8424dd4fe93bea870a9bbbb2799eaad78441b74f9166d03eb12a51a40"
SOURCE = Path(__file__).resolve().parents[1] / "soul-upstream/cognitive-workspace/cognitive_workspace_poc.py"
raw = SOURCE.read_bytes()
if hashlib.sha256(raw).hexdigest() != SHA:
    raise RuntimeError("COGNITIVE_WORKSPACE_SOURCE_DIGEST_MISMATCH")
tree = ast.parse(raw, filename=str(SOURCE))
cls = next(node for node in tree.body if isinstance(node, ast.ClassDef) and node.name == "CognitiveWorkspace")
method = next(node for node in cls.body if isinstance(node, ast.FunctionDef) and node.name == "_assess_relevance")
if method.decorator_list:
    raise ValueError("unexpected scorer decorator")
# Compile verified upstream function body verbatim without package imports,
# constructor, MOCK backend, embeddings, API keys, or other POC logic.
scope = {"__builtins__": {"sum":sum, "len":len, "min":min, "str":str, "float":float}}
exec(compile(ast.Module(body=[method], type_ignores=[]), str(SOURCE), "exec"), scope)
data = sys.stdin.buffer.read(262145)
if len(data) > 262144:
    raise ValueError("ranking input bound exceeded")
payload = json.loads(data)
if not isinstance(payload, dict) or set(payload) != {"query", "candidates"}:
    raise ValueError("ranking shape invalid")
query = payload["query"]
candidates = payload["candidates"]
if not isinstance(query, str) or not query.strip() or len(query.encode()) > 2048 or not isinstance(candidates, list) or not 1 <= len(candidates) <= 64:
    raise ValueError("ranking query/candidate invalid")
if any(not isinstance(content, str) or len(content.encode()) > 8192 for content in candidates):
    raise ValueError("candidate bound exceeded")
scores = [{"index": i, "score": scope["_assess_relevance"](None, value, query)}
          for i, value in enumerate(candidates)]
print(json.dumps({"source_pin": PIN, "source_sha256": SHA, "scores": scores}, ensure_ascii=False, allow_nan=False))
