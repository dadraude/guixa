"""Guixa-specific workflow checks. Run with python3 -m unittest discover -s this-directory."""

from pathlib import Path
import os
import re
import shutil
import subprocess
import unittest


ROOT = Path(__file__).resolve().parents[2]
WORKFLOW = ROOT / "skills/agent-workflow"
PHP_RUNTIME = os.environ.get("GUIXA_WORKFLOW_PHP")


def local_links(path):
    for target in re.findall(r"\]\(([^)]+)\)", path.read_text()):
        if "://" not in target and not target.startswith("#"):
            yield (path.parent / target.split("#", 1)[0]).resolve()


class ProjectWorkflowTest(unittest.TestCase):
    def test_guixa_is_explicit_and_discoverable(self):
        skill = ROOT / ".agents/skills/guixa"
        entry = skill / "SKILL.md"
        policy = skill / "agents/openai.yaml"
        self.assertTrue(entry.is_file())
        metadata = entry.read_text().split("---")[1]
        self.assertRegex(metadata, r"(?m)^name: guixa$")
        self.assertRegex(metadata, r"(?m)^description: .+")
        self.assertRegex(policy.read_text(), r"policy:\s+allow_implicit_invocation: false")
        for name in ("README.md", "AGENTS.md"):
            self.assertIn(entry, set(local_links(ROOT / name)))
        ignored = subprocess.run(
            ["git", "check-ignore", "--no-index", "--", str(entry), str(policy),
             str(skill / "private.txt"), str(skill / "agents/private.yaml")],
            cwd=ROOT, capture_output=True, text=True, check=True,
        )
        self.assertEqual(ignored.stdout.splitlines(),
                         [str(skill / "private.txt"), str(skill / "agents/private.yaml")])

    def test_guixa_routes_use_the_existing_workflows(self):
        entry = ROOT / ".agents/skills/guixa/SKILL.md"
        links = set(local_links(entry))
        for path in links:
            self.assertTrue(path.is_file(), path)
        for path in [
            ROOT / "AGENTS.md", ROOT / "specs/README.md",
            ROOT / ".agent-workflow/profile.md", ROOT / ".agent-workflow/references/guixa.md",
            WORKFLOW / "adapters/codex.md", WORKFLOW / "core/effort.md",
        ]:
            self.assertIn(path, links)
        for route in ("spec-flow", "spec-gaps", "spec-readiness", "to-tickets",
                      "implement-task", "implement-session"):
            with self.subTest(route=route):
                self.assertIn(ROOT / f".agents/skills/agent-workflow-{route}/SKILL.md", links)

    def test_claude_guixa_mirrors_the_codex_routes(self):
        entry = ROOT / ".claude/skills/guixa/SKILL.md"
        text = entry.read_text()
        metadata = text.split("---")[1]
        self.assertRegex(metadata, r"(?m)^name: guixa$")
        self.assertRegex(metadata, r"(?m)^disable-model-invocation: true$")
        for name in ("README.md", "AGENTS.md"):
            self.assertIn(entry, set(local_links(ROOT / name)))
        ignored = subprocess.run(
            ["git", "check-ignore", "--no-index", "--", str(entry),
             str(entry.parent / "private.txt")],
            cwd=ROOT, capture_output=True, text=True, check=True,
        )
        self.assertEqual(ignored.stdout.splitlines(), [str(entry.parent / "private.txt")])
        links = set(local_links(entry))
        for path in links:
            self.assertTrue(path.is_file(), path)
        self.assertIn(WORKFLOW / "adapters/claude-code.md", links)
        self.assertNotIn(WORKFLOW / "adapters/codex.md", links)
        codex = ROOT / ".agents/skills/guixa/SKILL.md"
        for route in ("spec-flow", "spec-gaps", "spec-readiness", "to-tickets",
                      "implement-task", "implement-session"):
            with self.subTest(route=route):
                self.assertIn(ROOT / f".claude/skills/{route}/SKILL.md", links)
        shared = {p for p in local_links(codex)
                  if ".agents/skills" not in str(p) and p.name != "codex.md"}
        self.assertLessEqual(shared, links)

    def test_legacy_briefs_are_forwarders(self):
        aliases = {"implement-session/scheduling.md": "scheduling",
                   "implement-task/implementer.md": "implementer",
                   "implement-task/reviewer.md": "reviewer"}
        for old, new in aliases.items():
            path = ROOT / ".claude/skills" / old
            self.assertIn(WORKFLOW / "core" / f"{new}.md", set(local_links(path)))
            self.assertLess(len(path.read_text().splitlines()), 12)

    def test_spec_entrypoints_share_project_references(self):
        for stem in ("spec-flow", "spec-gaps"):
            reference = ROOT / ".agent-workflow/references" / f"{stem}.md"
            self.assertTrue(reference.is_file())
            for entry in (
                ROOT / ".claude/skills" / stem / "SKILL.md",
                ROOT / ".agents/skills" / f"agent-workflow-{stem}" / "SKILL.md",
            ):
                with self.subTest(entry=entry):
                    self.assertIn(reference, set(local_links(entry)))
                    self.assertLess(len(entry.read_text().splitlines()), 15)
                    self.assertNotIn("disable-model-invocation: true", entry.read_text())
            self.assertGreater(len(reference.read_text().splitlines()), 15)

    def test_workflow_document_links_resolve(self):
        paths = [
            ROOT / ".agent-workflow/references/spec-flow.md",
            ROOT / ".agent-workflow/references/spec-gaps.md",
            ROOT / ".agent-workflow/references/feature-acceptance.md",
            ROOT / ".agent-workflow/profile.md",
            ROOT / "specs/README.md",
        ]
        for path in paths:
            for target in local_links(path):
                with self.subTest(source=path, target=target):
                    self.assertTrue(target.exists())

    def test_codex_agents_pin_the_profile_models(self):
        section = (ROOT / ".agent-workflow/profile.md").read_text().split("## Model routing", 1)[1]
        for tier, model in re.findall(r"^\| (Light|Standard|Strong) .*\| `([\w.-]+)` *\|$", section, re.MULTILINE):
            with self.subTest(tier=tier):
                agent = (ROOT / f".codex/agents/agent-workflow-{tier.lower()}.toml").read_text()
                self.assertIn(f'name = "agent-workflow-{tier.lower()}"', agent)
                self.assertIn(f'model = "{model}"', agent)
                self.assertRegex(agent, r'model_reasoning_effort = "\w+"')

    def test_cleanup_keeps_a_single_implementation(self):
        shared = ROOT / ".agent-workflow/scripts/drop-test-databases.php"
        self.assertTrue(shared.is_file())
        self.assertIn("__DIR__.'/../../.env'", shared.read_text())
        legacy = ROOT / ".claude/skills/implement-task/drop-test-databases.php"
        self.assertIn("require", legacy.read_text())
        self.assertNotIn("DROP DATABASE", legacy.read_text())

    @unittest.skipUnless(PHP_RUNTIME or shutil.which("herd") or shutil.which("php"), "PHP runtime unavailable")
    def test_cleanup_rejects_invalid_ticket_through_both_entrypoints(self):
        if PHP_RUNTIME:
            self.assertTrue(Path(PHP_RUNTIME).is_absolute() and Path(PHP_RUNTIME).is_file())
            runner = [PHP_RUNTIME]
        else:
            runner = ["herd", "php"] if shutil.which("herd") else ["php"]
        paths = [ROOT / ".agent-workflow/scripts/drop-test-databases.php",
                 ROOT / ".claude/skills/implement-task/drop-test-databases.php"]
        for path in paths:
            with self.subTest(entrypoint=path):
                result = subprocess.run([*runner, str(path), "invalid-ticket"], cwd=ROOT,
                                        capture_output=True, text=True, timeout=15)
                self.assertEqual(result.returncode, 1)
                self.assertEqual(result.stdout, "")
                self.assertEqual(result.stderr,
                                 "Usage: php drop-test-databases.php <ticket number> [--dry-run]\n")


if __name__ == "__main__":
    unittest.main()
