"""Build the skills-only directory release without changing the local plugin."""

import argparse
import json
import posixpath
import re
import stat
import struct
import subprocess
import sys
from collections.abc import Iterator
from pathlib import Path
from typing import Optional
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo


ROOT = Path(__file__).resolve().parents[1]
SCHEMA = "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json"
KIT = "skills/magic-help/references/kit"
REFERENCES = ("agents", "agents.kit.md", "rules", "docs/CATALOG.md", "docs/magic-guide")
ICON_FIELDS = ("logo", "composerIcon", "logoDark", "composerIconDark")
GUIDANCE = (
    "Use only tools and data authorized for this task. For paths, delegation or external "
    "actions, see [directory installs]({}) in the magic-mode skill. Report any checks "
    "you cannot run."
)


def directory_version(tag: str) -> str:
    """Accept a SemVer tag with or without the conventional v prefix."""
    version = tag.removeprefix("v")
    number = r"(?:0|[1-9][0-9]*)"
    pre = rf"(?:{number}|[0-9]*[A-Za-z-][0-9A-Za-z-]*)"
    pattern = (
        rf"{number}\.{number}\.{number}"
        rf"(?:-{pre}(?:\.{pre})*)?"
        r"(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?"
    )
    if len(version) > 64 or not re.fullmatch(pattern, version):
        raise ValueError(f"Expected a semantic version such as v0.2.1 or 0.3.0-rc.1, got {tag!r}")
    return version


def validate_icon(name: str, content: bytes) -> None:
    if len(content) > 1024 * 1024:
        raise ValueError(f"{name} exceeds the directory limit of 1 MiB")
    if len(content) < 33 or not content.startswith(b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR"):
        raise ValueError(f"{name} needs a PNG header")
    width, height = struct.unpack(">II", content[16:24])
    if width != height or not 48 <= width <= 1024:
        raise ValueError(f"{name} must be a square PNG between 48 and 1024 pixels per side")


def manifests(tag: Optional[str] = None) -> dict[str, dict]:
    local = json.loads((ROOT / ".codex-plugin/plugin.json").read_text(encoding="utf-8"))
    release = json.loads((ROOT / "packaging/directory.json").read_text(encoding="utf-8"))
    keys = ("name", "description", "author", "homepage", "repository", "license", "keywords")
    shared = {key: local[key] for key in keys}
    shared["version"] = directory_version(release["version"])
    if tag is not None:
        try:
            shared["version"] = directory_version(tag)
        except ValueError:
            print(f"Non-SemVer tag {tag!r}. Using directory version {shared['version']}.", file=sys.stderr)
    interface = {**local["interface"], "capabilities": []}
    presentation = {"interface": interface, "onboardingSkill": release["onboardingSkill"]}
    settings = {**presentation, "review": release["review"], "publication": release["publication"]}
    return {
        "plugin.json": {"$schema": SCHEMA, **shared, "extensions": {"com.openai": settings}},
        ".codex-plugin/plugin.json": {**shared, "skills": "./skills/", **presentation},
    }


def tracked_files() -> Iterator[tuple[str, int]]:
    # Use the index for paths and executable bits, and the working tree for content.
    entries = subprocess.check_output(
        ["git", "ls-files", "--stage", "-z", "--", "skills", *REFERENCES],
        cwd=ROOT, text=True,
    )
    for entry in entries.split("\0"):
        if not entry:
            continue
        meta, name = entry.split("\t", 1)
        mode, _, stage = meta.split()
        if mode not in {"100644", "100755"} or stage != "0" or any(
            part.startswith(".") or part in {"node_modules", "__pycache__"} for part in name.split("/")
        ):
            raise ValueError(f"Expected a regular, resolved file: {name}")
        yield name, int(mode, 8) & 0o777


def resource_text(name: str, content: bytes, paths: dict[str, str], homepage: str) -> bytes:
    # Directory hosts may only expose files inside a skill. Keep the original
    # cross-references usable after moving the kit documentation into magic-help.
    def relocate(match: re.Match) -> str:
        link = match[1]
        target = posixpath.normpath(posixpath.join(posixpath.dirname(name), link))
        if target == "README.md":
            return "](" + homepage
        if target not in paths:
            raise ValueError(f"Missing reference from {name}: {link}")
        dest = paths[target]
        if dest == target and paths[name] == name:
            return match[0]
        suffix = "/" if link.endswith("/") else ""
        return "](" + posixpath.relpath(dest, posixpath.dirname(paths[name])) + suffix

    text = re.sub(r"\]\((\.{1,2}/[^\s)#]+)", relocate, content.decode("utf-8"))
    if name.endswith("/SKILL.md"):
        header, end, body = text.partition("\n---\n")
        if not header.startswith("---\n") or not end or not body.strip():
            raise ValueError(f"Invalid skill: {name}")
        adapter = posixpath.relpath(
            "skills/magic-mode/references/harness-adapter.md", posixpath.dirname(name)
        )
        note = GUIDANCE.format(adapter + "#directory-installs-in-codex-and-chatgpt")
        text = f"{header}{end}\n{note}\n\n{body.lstrip()}"
    return text.encode("utf-8")


def build(output: Path, metadata: dict[str, dict]) -> None:
    data = {
        name: (json.dumps(value, ensure_ascii=False, indent=2) + "\n").encode("utf-8")
        for name, value in metadata.items()
    }
    settings = metadata["plugin.json"]["extensions"]["com.openai"]
    interface = settings["interface"]
    modes = dict(tracked_files())
    paths = {name: name if name.startswith("skills/") else f"{KIT}/{name}" for name in modes}
    if settings["onboardingSkill"].removeprefix("./") not in modes:
        raise ValueError("The onboarding skill is missing")
    for key in ICON_FIELDS:
        icon = interface[key]
        if not re.fullmatch(r"\./assets/[a-z0-9-]+\.png", icon):
            raise ValueError(f"Invalid icon path: {icon}")
        paths[icon[2:]] = icon[2:]
    for notice in ("LICENSE", "THIRD-PARTY-NOTICES.md"):
        paths[notice] = notice
    references = paths.copy()
    for name, dest in paths.items():
        while "/" in name:
            name, dest = posixpath.dirname(name), posixpath.dirname(dest)
            references[name] = dest
    for name, dest in paths.items():
        source = ROOT / name
        if source.resolve() != source or dest in data:
            raise ValueError(f"Symlink or duplicate path: {name}")
        content = source.read_bytes()
        if name.startswith("assets/"):
            validate_icon(name, content)
        elif name.endswith(".md"):
            content = resource_text(name, content, references, interface["websiteURL"])
        data[dest] = content

    output.parent.mkdir(parents=True, exist_ok=True)
    permissions = {dest: modes.get(name, 0o644) for name, dest in paths.items()}
    with ZipFile(output, "w") as bundle:
        for name in sorted(data):
            item = ZipInfo(name)
            item.create_system = 3
            item.external_attr = (stat.S_IFREG | permissions.get(name, 0o644)) << 16
            bundle.writestr(item, data[name], compress_type=ZIP_DEFLATED)
    with ZipFile(output) as bundle:
        if set(bundle.namelist()) != set(data) or bundle.testzip() is not None:
            raise ValueError("Invalid directory ZIP")
    print(f"{output} ({len(data)} files)")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--release-tag", help="Set both ZIP manifest versions from a release tag")
    parser.add_argument("--output", type=Path, help="Write the package to a specific ZIP path")
    args = parser.parse_args()
    try:
        metadata = manifests(args.release_tag)
        version = metadata["plugin.json"]["version"]
        build(args.output or ROOT / "dists" / f"magic-{version}.zip", metadata)
    except ValueError as error:
        parser.error(str(error))
