#!/usr/bin/env python3
"""Post `npx cap add ios` patcher for the Dot54 iOS project.

The native iOS project is generated on the CI runner (there is no Mac in the
loop), so everything Xcode would normally be clicked into has to be applied
to the generated project files. This script:

  1. writes ios/App/App/Dot54.entitlements with the APNs (push notifications)
     entitlement, and
  2. wires it into every build configuration of the App target in
     project.pbxproj (CODE_SIGN_ENTITLEMENTS).

It is idempotent: run it after `npx cap add ios` and again any time the
project is regenerated. Pass --no-push to strip the entitlement instead
(needed only if the provisioning profile was created without the Push
Notifications capability enabled for the App ID).
"""
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parent.parent
PBXPROJ = ROOT / "ios/App/App.xcodeproj/project.pbxproj"
ENTITLEMENTS = ROOT / "ios/App/App/Dot54.entitlements"

ENTITLEMENTS_PLIST = """\
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
\t<key>aps-environment</key>
\t<string>development</string>
</dict>
</plist>
"""

MARKER = "INFOPLIST_FILE = App/Info.plist;"
ENT_LINE = "CODE_SIGN_ENTITLEMENTS = App/Dot54.entitlements;"


def add_entitlements() -> None:
    ENTITLEMENTS.parent.mkdir(parents=True, exist_ok=True)
    ENTITLEMENTS.write_text(ENTITLEMENTS_PLIST)
    print(f"wrote {ENTITLEMENTS.relative_to(ROOT)} (aps-environment=development)")

    text = PBXPROJ.read_text()
    if ENT_LINE in text:
        print("project.pbxproj already wires the entitlements file — nothing to do")
        return
    if MARKER not in text:
        print("ERROR: could not find the App target's INFOPLIST_FILE lines; "
              "capacitor's project template may have changed")
        sys.exit(1)

    out: list[str] = []
    patched = 0
    for line in text.splitlines(keepends=True):
        out.append(line)
        if MARKER in line:
            indent = line[: len(line) - len(line.lstrip())]
            out.append(f"{indent}{ENT_LINE}\n")
            patched += 1
    PBXPROJ.write_text("".join(out))
    print(f"added CODE_SIGN_ENTITLEMENTS to {patched} build configuration(s)")


def remove_entitlements() -> None:
    ENTITLEMENTS.unlink(missing_ok=True)
    text = PBXPROJ.read_text()
    cleaned = "".join(
        line for line in text.splitlines(keepends=True) if "Dot54.entitlements" not in line
    )
    if cleaned != text:
        PBXPROJ.write_text(cleaned)
        print("removed the push entitlements wiring (--no-push)")
    else:
        print("no entitlements wiring present")


def main() -> int:
    if not PBXPROJ.exists():
        print("ERROR: iOS project not found — run `npx cap add ios` first")
        return 1
    if "--no-push" in sys.argv:
        remove_entitlements()
    else:
        add_entitlements()
    return 0


if __name__ == "__main__":
    sys.exit(main())
