"""Cases of bin/deploy_guard.py: the pure judge of the deploy (incident of 2026-11-02, buzon#30 ·6590360027).
Preceptor contract: study/05-contracts.md · PS: propose-only + seal."""
import importlib.util
import pathlib
import unittest
from unittest.mock import patch
from types import SimpleNamespace

RUTA = pathlib.Path(__file__).resolve().parent.parent / "bin" / "deploy_guard.py"
spec = importlib.util.spec_from_file_location("deploy_guard", RUTA)
G = importlib.util.module_from_spec(spec)
spec.loader.exec_module(G)
A, B = "a" * 40, "b" * 40


class Juez(unittest.TestCase):
    def test_main_igual_a_origin_y_limpio_pasa(self):
        self.assertTrue(G.juzga({}, "main", A, A, [])[0])

    def test_el_incidente_de_esta_noche_se_corta(self):
        ok, motivo = G.juzga({}, "mistral/interior-army-20261020", A, B, [])
        self.assertFalse(ok)
        self.assertIn("no main", motivo)

    def test_main_atrasado_se_corta(self):
        ok, motivo = G.juzga({}, "main", A, B, [])
        self.assertFalse(ok)
        self.assertIn("pull --ff-only", motivo)

    def test_head_suelto_o_sin_red_se_corta(self):
        self.assertFalse(G.juzga({}, "", A, A, [])[0])
        self.assertFalse(G.juzga({}, "main", "", A, [])[0])
        self.assertFalse(G.juzga({}, "main", A, "", [])[0])

    def test_cambios_en_lo_servido_se_cortan(self):
        ok, motivo = G.juzga({}, "main", A, A, ["public/sw.js"])
        self.assertFalse(ok)
        self.assertIn("public/sw.js", motivo)

    def test_ci_solo_desde_main(self):
        self.assertTrue(G.juzga({"GITHUB_ACTIONS": "true", "GITHUB_REF": "refs/heads/main"}, "", "", "", [])[0])
        self.assertFalse(G.juzga({"GITHUB_ACTIONS": "true", "GITHUB_REF": "refs/heads/otra"}, "", "", "", [])[0])

    def test_la_excepcion_pasa_pero_se_dice(self):
        ok, motivo = G.juzga({"PRECEPTOROS_DEPLOY_EXCEPCION": "rollback a dq"}, "x", A, B, ["public/a"])
        self.assertTrue(ok)
        self.assertIn("EXCEPCIÓN DECLARADA: rollback a dq", motivo)
        self.assertFalse(G.juzga({"PRECEPTOROS_DEPLOY_EXCEPCION": "   "}, "x", A, B, [])[0])

    def test_wrangler_la_corre_antes_de_cada_deploy(self):
        conf = (RUTA.parent.parent / "wrangler.jsonc").read_text(encoding="utf-8")
        self.assertIn('"build": { "command": "python3 bin/deploy_guard.py" }', conf)

class LocalObservation(unittest.TestCase):
    def execute(self, fetch_status=0, status_status=0, fetched_head=A, status_stdout=""):
        calls = []
        def run(args, **kwargs):
            calls.append(args)
            if args[1] == "fetch":
                return SimpleNamespace(returncode=fetch_status, stdout=b"")
            if args[1] == "status":
                return SimpleNamespace(returncode=status_status, stdout=status_stdout)
            raise AssertionError(args)
        def git(*args):
            return {("branch", "--show-current"): "main",
                    ("rev-parse", "HEAD"): A,
                    ("rev-parse", "origin/main"): A,
                    ("rev-parse", "FETCH_HEAD"): fetched_head}[args]
        with patch.dict(G.os.environ, {}, clear=True), patch.object(G, "git", side_effect=git) as read, patch.object(G.subprocess, "run", side_effect=run):
            result = G.main()
        return result, calls, read

    def test_failed_fetch_cannot_reuse_cached_origin(self):
        result, calls, read = self.execute(fetch_status=1)
        self.assertEqual(result, 1)
        self.assertNotIn(unittest.mock.call("rev-parse", "origin/main"), read.call_args_list)
        self.assertEqual(len(calls), 1)

    def test_successful_fetch_with_different_remote_head_rejects(self):
        self.assertEqual(self.execute(fetched_head=B)[0], 1)

    def test_failed_status_is_not_a_clean_tree(self):
        self.assertEqual(self.execute(status_status=1)[0], 1)

    def test_fresh_equal_head_and_clean_status_pass(self):
        self.assertEqual(self.execute()[0], 0)

    def test_dirty_served_tree_rejects(self):
        self.assertEqual(self.execute(status_stdout=" M public/sw.js\\n")[0], 1)

    def test_fetch_timeout_fails_closed(self):
        with patch.dict(G.os.environ, {}, clear=True), patch.object(G, "git", return_value="main"), patch.object(G.subprocess, "run", side_effect=G.subprocess.TimeoutExpired("git", 30)):
            self.assertEqual(G.main(), 1)


if __name__ == "__main__":
    unittest.main()
