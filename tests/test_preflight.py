"""bin/preflight.py reads the CI battery FROM the workflows: it cannot drift from CI (X6, 2026-10-26)."""
import importlib.util
import pathlib
import re
import tempfile
import unittest
from unittest.mock import patch

RAIZ = pathlib.Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location("preflight", RAIZ / "bin" / "preflight.py")
P = importlib.util.module_from_spec(spec)
spec.loader.exec_module(P)


class Preflight(unittest.TestCase):
    def test_runs_required_web_gate_and_retained_checks(self):
        todos = "\n".join(s for _, s in P.plan(False))
        for orden in ("python test_web.py", "node sw_harness.mjs",
                      "node atlas/discovery_runner.mjs", "node atlas/version_sw_cases.mjs",
                      "node atlas/no_undefined.mjs", "node --test tests/citations.test.mjs",
                      "node atlas/vector_cases.mjs"):
            with self.subTest(orden=orden):
                self.assertIn(orden, todos)

    def test_frozen_map_rule_measures_the_pr_range(self):
        todos = "\n".join(s for _, s in P.plan(False))
        self.assertIn("node atlas/version_sw_gate.mjs --base origin/main", todos)
        self.assertNotRegex(todos, r"node atlas/version_sw_gate\.mjs\s*$")

    def test_installs_and_receipts_are_skipped(self):
        todos = "\n".join(s for _, s in P.plan(False))
        self.assertNotIn("pip install", todos)
        self.assertNotIn("GITHUB_STEP_SUMMARY", todos)

    def test_ci_runs_two_passes_rapido_one(self):
        # the frozen-map step, the full gates, and (2026-12-08) the Lanternsea walks in their own parallel job
        self.assertEqual(len(P.plan(False)), 3)
        todos = "\n".join(s for _, s in P.plan(False))
        self.assertEqual(len(re.findall(r"for pass in 1 2; do", todos)), 2, "both jobs run two complete passes")
        rapido = "\n".join(s for _, s in P.plan(True))
        self.assertNotRegex(rapido, r"for \w+ in 1 2; do")

    def test_only_required_workflow_is_loaded_and_missing_gate_fails_closed(self):
        with tempfile.TemporaryDirectory() as tmp, patch.object(P, "RAIZ", pathlib.Path(tmp)):
            workflows = P.RAIZ / ".github" / "workflows"
            workflows.mkdir(parents=True)
            side = workflows / "phase.yml"
            gate = workflows / "gate.yml"
            side.write_text("- run: echo legacy-phase\n", encoding="utf-8")
            gate.write_text("- run: echo required-gate\n", encoding="utf-8")
            self.assertEqual(P.plan(False), [("gate.yml · echo required-gate", "echo required-gate")])
            gate.unlink()
            with self.assertRaises(FileNotFoundError):
                P.plan(False)


if __name__ == "__main__":
    unittest.main()
