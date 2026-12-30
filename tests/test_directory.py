"""Exercise the public build through the same command a maintainer uses."""

import json
import runpy
import stat
import struct
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from zipfile import ZipFile


ROOT = Path(__file__).resolve().parents[1]


class DirectoryBuildTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        temp = tempfile.TemporaryDirectory()
        cls.addClassCleanup(temp.cleanup)
        cls.output = Path(temp.name) / "release.zip"
        cls.command = [sys.executable, str(ROOT / "packaging/build.py"), "--output", str(cls.output)]
        subprocess.run(cls.command, cwd=temp.name, check=True, capture_output=True)

    def test_reproducible_build(self):
        first = self.output.read_bytes()
        with ZipFile(self.output) as bundle:
            version = json.loads(bundle.read("plugin.json"))["version"]
        subprocess.run([*self.command, "--release-tag", f"v{version}"],
                       cwd=self.output.parent, check=True, capture_output=True)
        self.assertEqual(first, self.output.read_bytes())

    def test_release_versions(self):
        default = json.loads((ROOT / "packaging/directory.json").read_text())["version"]
        for tag, expected in (("v1.2.3", "1.2.3"), ("2.0.1-rc.1", "2.0.1-rc.1"),
                              ("build/nightly", default)):
            with self.subTest(tag=tag):
                path = self.output.parent / "tagged.zip"
                subprocess.run([sys.executable, str(ROOT / "packaging/build.py"),
                                "--release-tag", tag, "--output", str(path)], check=True, capture_output=True)
                with ZipFile(path) as bundle:
                    for manifest in ("plugin.json", ".codex-plugin/plugin.json"):
                        self.assertEqual(json.loads(bundle.read(manifest))["version"], expected)

    def test_icon_limits(self):
        check = runpy.run_path(str(ROOT / "packaging/build.py"))["validate_icon"]
        icon = (ROOT / "assets/magic.png").read_bytes()
        for w, h in ((1024, 1024), (1025, 1025), (128, 256), (47, 47)):
            with self.subTest(width=w, height=h):
                data = icon[:16] + struct.pack(">II", w, h) + icon[24:]
                if w == h == 1024:
                    check("logo.png", data.ljust(1024 * 1024, b"\0"))
                else:
                    with self.assertRaises(ValueError):
                        check("logo.png", data)
        for data in (b"invalid", icon.ljust(1024 * 1024 + 1, b"\0")):
            with self.assertRaises(ValueError):
                check("logo.png", data)

    def test_skills_only(self):
        with ZipFile(self.output) as bundle:
            names = set(bundle.namelist())
            self.assertEqual(len(names), len(bundle.infolist()))
            self.assertTrue(all(stat.S_ISREG(item.external_attr >> 16) for item in bundle.infolist()))
            self.assertEqual({name.split("/")[0] for name in names}, {
                "plugin.json", ".codex-plugin", "assets", "skills", "LICENSE", "THIRD-PARTY-NOTICES.md",
            })
            manifest = json.loads(bundle.read("plugin.json"))
            legacy = json.loads(bundle.read(".codex-plugin/plugin.json"))
            settings = manifest["extensions"]["com.openai"]
            for obj in (manifest, legacy, settings):
                self.assertFalse({"apps", "hooks", "mcpServers"} & obj.keys())
            self.assertEqual(legacy["name"], manifest["name"])
            self.assertEqual(legacy["version"], manifest["version"])
            self.assertEqual(legacy["interface"], settings["interface"])
            self.assertEqual(legacy["onboardingSkill"], settings["onboardingSkill"])
            self.assertIn(settings["onboardingSkill"].removeprefix("./"), names)
            self.assertLessEqual(len(settings["interface"]["shortDescription"]), 30)
            for key in ("logo", "composerIcon", "logoDark", "composerIconDark"):
                icon = bundle.read(settings["interface"][key].removeprefix("./"))
                self.assertTrue(icon.startswith(b"\x89PNG\r\n\x1a\n"))
                width, height = struct.unpack(">II", icon[16:24])
                self.assertEqual(width, height)
                self.assertTrue(48 <= width <= 1024)
                self.assertLessEqual(len(icon), 1024 * 1024)

    def test_inventory_and_execution(self):
        with ZipFile(self.output) as bundle:
            names = set(bundle.namelist())
            expected = {p.relative_to(ROOT).as_posix() for p in ROOT.glob("skills/*/SKILL.md")}
            self.assertEqual({n for n in names if n.endswith("/SKILL.md")}, expected)
            for policy in ROOT.glob("skills/*/agents/openai.yaml"):
                self.assertEqual(bundle.read(policy.relative_to(ROOT).as_posix()), policy.read_bytes())
            for src in ("agents/*/agent.md", "rules/*.md", "docs/magic-guide/*.md"):
                for path in ROOT.glob(src):
                    dest = "skills/magic-help/references/kit/" + path.relative_to(ROOT).as_posix()
                    self.assertIn(dest, names)
            script = "skills/show-me-your-work/scripts/log.sh"
            self.assertTrue((bundle.getinfo(script).external_attr >> 16) & stat.S_IXUSR)
            self.assertEqual(bundle.read(script), (ROOT / script).read_bytes())
            with tempfile.TemporaryDirectory() as working:
                subprocess.run(
                    ["bash", bundle.extract(script, working), "run.tsv", "test", "a", "b", "c", "d"],
                    cwd=working, check=True,
                )
                fields = (Path(working) / "run.tsv").read_text().splitlines()[1].split("\t")
                self.assertEqual(fields[1:], ["test", "a", "b", "c", "d"])
