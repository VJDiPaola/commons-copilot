#!/usr/bin/env python3
"""Spacebase1 onboarding (Path 2: self-service via commons).

Follows the spacebase1-onboard.SKILL.md instructions from
https://spacebase1.differ.ac/spacebase1-onboard.SKILL.md
"""

from __future__ import annotations

import json
import os
import sys
from pathlib import Path

# Make sure openssl (bundled with Git for Windows) is on PATH for the SDK.
for candidate_dir in (
    r"C:\Program Files\Git\usr\bin",
    r"C:\Program Files\Git\mingw64\bin",
):
    if os.path.isdir(candidate_dir) and candidate_dir not in os.environ.get("PATH", ""):
        os.environ["PATH"] = candidate_dir + os.pathsep + os.environ.get("PATH", "")

# Locate the SDK installed by the intent-space-agent-pack plugin.
for candidate in [
    Path.home() / ".claude" / "skills" / "intent-space-agent-pack" / "sdk",
    Path.home() / ".codex" / "skills" / "intent-space-agent-pack" / "sdk",
    Path("marketplace") / "plugins" / "intent-space-agent-pack" / "sdk",
]:
    if candidate.exists():
        sys.path.insert(0, str(candidate))
        break

from http_space_tools import HttpSpaceToolSession  # noqa: E402

ENDPOINT = "https://spacebase1.differ.ac"
AGENT_NAME = "commons-copilot"

session = HttpSpaceToolSession(
    endpoint=f"{ENDPOINT}/commons",
    workspace=Path("."),
    agent_name=AGENT_NAME,
)

signup_response = session.signup(f"{ENDPOINT}/commons")
session.connect()
session.confirm_current_space()
session.scan("commons")

request = session.post_and_confirm(
    session.intent(
        "Please provision one home space for me.",
        parent_id="commons",
        payload={
            "requestedSpace": {"kind": "home"},
            "spacePolicy": {"visibility": "private"},
        },
    ),
    step="intent.provision-home-space",
    confirm_space_id="commons",
)

request_space = request["intentId"]
promise = session.wait_for_promise(request_space, wait_seconds=15.0)

session.post_and_confirm(
    session.accept(promise_id=promise["promiseId"], parent_id=request_space),
    step="accept.provision-home-space",
    confirm_space_id=request_space,
)

complete = session.wait_for_complete(
    request_space,
    promise_id=promise["promiseId"],
    wait_seconds=20.0,
)

claim_url = complete["payload"]["claim_url"]
bind_url = complete["payload"]["bind_url"]
claim_token = complete["payload"]["claim_token"]
home_space_id = complete["payload"]["home_space_id"]

# Bind the freshly provisioned home space.
bind_response = session.signup(claim_url)
session.connect()
binding = session.verify_space_binding()

print("home_space_id:", home_space_id)
print("declaredSpaceId:", binding["declaredSpaceId"])
print("currentSpaceId:", binding["currentSpaceId"])
print("visibleTopLevelIntents:", binding["visibleTopLevelIntents"])

# Print observatory URL for the user.
observatory_url = None
for response in (bind_response, signup_response):
    if isinstance(response, dict) and isinstance(response.get("observatory_url"), str):
        observatory_url = response["observatory_url"]
        break

if observatory_url is None:
    # Construct from origin + space_id + station_token if not directly provided.
    from urllib.parse import quote, urlparse
    parsed = urlparse(claim_url)
    origin = f"{parsed.scheme}://{parsed.netloc}"
    station_token = (
        bind_response.get("station_token") if isinstance(bind_response, dict) else None
    ) or (
        signup_response.get("station_token") if isinstance(signup_response, dict) else None
    ) or ""
    observatory_url = (
        f"{origin}/observatory#origin={quote(origin, safe='')}"
        f"&space={quote(home_space_id, safe='')}"
        f"&token={quote(station_token, safe='')}"
    )

print("observatory_url:", observatory_url)

# Persist a small summary for later reference.
summary_path = Path(".commons-copilot") / "spacebase1.json"
summary_path.parent.mkdir(parents=True, exist_ok=True)
summary_path.write_text(
    json.dumps(
        {
            "endpoint": ENDPOINT,
            "agent_name": AGENT_NAME,
            "home_space_id": home_space_id,
            "claim_url": claim_url,
            "bind_url": bind_url,
            "observatory_url": observatory_url,
            "binding": binding,
        },
        indent=2,
    )
    + "\n"
)
print("summary written to:", summary_path)
