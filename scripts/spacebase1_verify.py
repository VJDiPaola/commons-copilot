#!/usr/bin/env python3
"""Re-verify the Spacebase1 agent binding using existing local state."""

from __future__ import annotations

import json
import os
import sys
from pathlib import Path

for candidate_dir in (
    r"C:\Program Files\Git\usr\bin",
    r"C:\Program Files\Git\mingw64\bin",
):
    if os.path.isdir(candidate_dir) and candidate_dir not in os.environ.get("PATH", ""):
        os.environ["PATH"] = candidate_dir + os.pathsep + os.environ.get("PATH", "")

for candidate in [
    Path.home() / ".claude" / "skills" / "intent-space-agent-pack" / "sdk",
    Path.home() / ".codex" / "skills" / "intent-space-agent-pack" / "sdk",
    Path("marketplace") / "plugins" / "intent-space-agent-pack" / "sdk",
]:
    if candidate.exists():
        sys.path.insert(0, str(candidate))
        break

from http_space_tools import HttpSpaceToolSession  # noqa: E402

summary = json.loads(Path(".commons-copilot/spacebase1.json").read_text())
home_space_id = summary["home_space_id"]
agent_name = summary["agent_name"]

session = HttpSpaceToolSession(
    endpoint=summary["endpoint"],
    workspace=Path("."),
    agent_name=agent_name,
)

session.connect()
binding = session.verify_space_binding()

ok = (
    binding["declaredSpaceId"] == home_space_id
    and binding["currentSpaceId"] == home_space_id
)

print("expected_home_space_id:", home_space_id)
print("declaredSpaceId:       ", binding["declaredSpaceId"])
print("currentSpaceId:        ", binding["currentSpaceId"])
print("match:                 ", ok)
print()
print("visibleTopLevelIntents:")
for intent in binding["visibleTopLevelIntents"]:
    print(f"  - {intent.get('intentId')}")
    content = intent.get("content")
    if content:
        print(f"      {content}")

if not ok:
    sys.exit(1)
