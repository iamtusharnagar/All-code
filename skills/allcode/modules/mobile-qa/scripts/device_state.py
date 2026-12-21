"""What an Android device showed and did around a test or replay run, without leaking app text.

Adapted for Allcode from pierridotite/mobile-agent-testers (MIT, Copyright (c) 2026 Pierre Raffalli).
Reads dumpsys window, logcat, /proc, and uiautomator XML strictly locally and returns only
predefined public status words and numeric timings. Includes standalone strict XML parsing
(refuses DOCTYPE, ENTITY, NUL bytes, and payloads over 5 MB) so no external trace module is needed.
"""
import os
import re
import xml.etree.ElementTree as ET

FOCUS = re.compile(r"mCurrentFocus=Window\{\S+ \S+ ([^}\n]*)\}")
DISPLAYED = re.compile(r"Displayed ([\w.]+)/\S*?(?: for user \d+)?: \+(?:(\d+)s)?(\d+)ms")
NOT_RESPONDING = re.compile(r"ANR in ([\w.:]+)")
CRASHED = re.compile(r"Process: ([\w.:]+), PID: \d+")
STOPPED = re.compile(r"Force stopping ([\w.]+) appid=\d+ user=-?\d+: ([^\n]*)")
LAUNCHED = re.compile(r"START u\d+ \{[^}\n]*cmp=([\w.]+)/")
APP_ID = re.compile(r"[A-Za-z0-9._]{1,200}")
TREE = "/data/local/tmp/allcode-ui-state.xml"
DRIVERS = ("dev.mobile.maestro", "dev.mobile.maestro.test")
NEAR = 24
MAX_XML = 5_000_000


def parse_xml_bytes(data):
    """Parse raw screen-tree XML bytes, refusing DOCTYPE/ENTITY, NUL bytes, and oversized input."""
    if not data or len(data) > MAX_XML or b"\x00" in data:
        return None
    upper = data.upper()
    if b"<!DOCTYPE" in upper or b"<!ENTITY" in upper:
        return None
    try:
        return ET.fromstring(data)
    except ET.ParseError:
        return None


def read_tree(root):
    """Flatten a uiautomator <hierarchy> iteratively (avoids deep recursion)."""
    nodes = []
    todo = [(child, None) for child in reversed(list(root))]
    while todo:
        element, parent = todo.pop()
        here = parent
        bounds = re.findall(r"-?\d+", element.get("bounds", ""))
        if element.tag == "node" and len(bounds) == 4:
            names = [
                value.replace("\r\n", "\n").replace("\n", " ")
                for value in (element.get(key) or "" for key in ("text", "content-desc", "hint"))
                if value.strip()
            ]
            nodes.append({
                "label": names[0] if names else "",
                "names": names,
                "id": (element.get("resource-id") or "").strip(),
                "bounds": [int(b) for b in bounds],
                "parent": parent,
                "package": (element.get("package") or "").strip(),
            })
            here = len(nodes) - 1
        todo.extend((child, here) for child in reversed(list(element)))
    return nodes


def found_by(nodes, key, name):
    """Deepest matching node indices sorted top-to-bottom, then left-to-right."""
    if key == "text":
        found = [i for i, node in enumerate(nodes) if name in node["names"]]
    else:
        found = [i for i, node in enumerate(nodes) if node["id"] == name or node["id"].rsplit("/", 1)[-1] == name]
    above = set()
    for i in found:
        parent = nodes[i]["parent"]
        while parent is not None and parent not in above:
            above.add(parent)
            parent = nodes[parent]["parent"]
    return sorted((i for i in found if i not in above), key=lambda i: (nodes[i]["bounds"][1], nodes[i]["bounds"][0]))


def fresh_start(run, env, app_id):
    """Force-stop and clear app data before a fresh test run. Returns True if adb reports Success."""
    if not app_id or not APP_ID.fullmatch(app_id):
        return False
    run(["adb", "shell", "am", "force-stop", app_id], None, env, 30)
    code, out = run(["adb", "shell", "pm", "clear", app_id], None, env, 60)
    return code == 0 and "Success" in (out or "")


def phone_time(run, env):
    """Epoch seconds on the device for logcat -T, or None if unavailable."""
    code, out = run(["adb", "shell", "date", "+%s"], None, env, 20)
    found = re.search(r"\b\d{9,11}\b", out or "") if code == 0 else None
    return found.group(0) if found else None


def app_starts(log, app_id):
    """Cold/warm start durations (seconds) reported by ActivityTaskManager Displayed lines."""
    return [
        round(int(m.group(2) or 0) + int(m.group(3)) / 1000, 1)
        for m in DISPLAYED.finditer(log or "")
        if m.group(1) == app_id
    ]


def in_front(windows, app_id):
    """Classify the focused window without copying its title."""
    found = FOCUS.search(windows or "")
    title = found.group(1).strip() if found else ""
    if title in ("", "null"):
        return "no window"
    if "Not Responding" in title:
        return "a window that does not respond, of the app" if app_id in title else "a window that does not respond, of the system"
    if app_id in title:
        return "the app"
    if "launcher" in title.lower():
        return "the home screen"
    if "InputMethod" in title:
        return "the keyboard"
    return "another window of the system"


def load(run, env):
    """Return (device_load_1m, host_load_1m), using None where unreadable."""
    code, out = run(["adb", "shell", "cat", "/proc/loadavg"], None, env, 20)
    phone = re.match(r"\s*(\d+(?:\.\d+)?)\s", out or "") if code == 0 else None
    try:
        runner = round(os.getloadavg()[0], 1)
    except (OSError, AttributeError):
        runner = None
    return (round(float(phone.group(1)), 1) if phone else None), runner


def process_age(run, env, pid):
    """Seconds since PID started on the device, or None."""
    if not re.fullmatch(r"\d{1,7}", pid or ""):
        return None
    code, out = run(["adb", "shell", "cat", "/proc/uptime", f"/proc/{pid}/stat"], None, env, 20)
    lines = (out or "").splitlines() if code == 0 else []
    try:
        uptime = float(lines[0].split()[0])
        started = int(lines[1].rsplit(")", 1)[1].split()[19]) / 100
    except (IndexError, ValueError):
        return None
    return max(0, round(uptime - started))


def keyboard_shown(run, env):
    """Return True if soft keyboard is shown, False if hidden, None if unknown."""
    code, out = run(["adb", "shell", "dumpsys", "input_method"], None, env, 20)
    found = re.search(r"mInputShown=(true|false)", out or "") if code == 0 else None
    return found.group(1) == "true" if found else None


def screen_tree(run, env):
    """Dump the current screen tree into /data/local/tmp (never shared storage) and parse safely."""
    for attempt in (1, 2):
        run(["adb", "shell", f"rm -f {TREE}; uiautomator dump {TREE}"], None, env, 30)
        code, xml = run(["adb", "exec-out", "cat", TREE], None, env, 20)
        if code == 0 and (xml or "").lstrip().startswith("<?xml"):
            root = parse_xml_bytes(xml.encode("utf-8"))
            if root is not None:
                return read_tree(root)
        if attempt == 1:
            for package in DRIVERS:
                run(["adb", "shell", "am", "force-stop", package], None, env, 20)
    return None


def looked_for(step, divergence):
    """Return (target_selector, evidence) for a failed step or checkpoint, or (None, None)."""
    if not isinstance(step, dict):
        return None, None
    if (divergence or {}).get("oracleId"):
        check = next(
            (c.get("check") for c in step.get("checkpoints") or [] if isinstance(c, dict) and c.get("id") == divergence["oracleId"]),
            None,
        )
        target = check.get("target") if isinstance(check, dict) else None
        return (target, None) if isinstance(target, dict) else (None, None)
    action = step.get("action") if isinstance(step.get("action"), dict) else {}
    target = action.get("target")
    return (target, step.get("evidence")) if isinstance(target, dict) else (None, None)


def squeezed(text):
    return re.sub(r"\s+", "", text).casefold()


def _is_int(value):
    return isinstance(value, int) and not isinstance(value, bool)


def where_is(nodes, target, evidence, values):
    """Describe missing element drift using fixed public phrases only (never copies app text)."""
    facts, name = {}, ""
    idx = target.get("index")
    if "text" in target:
        raw_name = target["text"]
        name = str((values or {}).get(str(raw_name.get("param")), "")) if isinstance(raw_name, dict) else str(raw_name)
        names = [n for node in nodes for n in node["names"]]
        if name in names and _is_int(idx) and idx >= 0 and len(found_by(nodes, "text", name)) <= idx:
            facts["name"] = "on the screen fewer times than the trace counts"
        elif name:
            facts["name"] = (
                "on the screen" if name in names
                else "on the screen, written differently" if squeezed(name) in {squeezed(n) for n in names}
                else "its name is part of a longer name on the screen" if any(name in n for n in names)
                else "not on the screen"
            )
    elif "id" in target:
        ident = str(target["id"])
        matches = found_by(nodes, "id", ident)
        if matches and _is_int(idx) and idx >= 0 and len(matches) <= idx:
            facts["name"] = "on the screen fewer times than the trace counts"
        else:
            facts["name"] = "on the screen" if matches else "not on the screen"
    box = (evidence or {}).get("bounds")
    if isinstance(box, list) and len(box) == 4 and all(_is_int(b) for b in box):
        x, y = (box[0] + box[2]) // 2, (box[1] + box[3]) // 2
        under = [
            node for node in nodes
            if node["bounds"][0] <= x <= node["bounds"][2] and node["bounds"][1] <= y <= node["bounds"][3]
        ]
        same = [node for node in under if all(abs(a - b) < NEAR for a, b in zip(node["bounds"], box))]
        if same:
            if name and any(name in node["names"] for node in same):
                facts["place"] = "an element of the same size with the same name"
            elif any(node["label"] for node in same):
                facts["place"] = "an element of the same size with another name"
            else:
                facts["place"] = "an element of the same size with no name"
        else:
            facts["place"] = "a smaller or larger element" if len(under) > 1 else "nothing"
    return facts


def after_replay(run, env, since, app_id, look, step=None, divergence=None, values=None):
    """Collect privacy-safe diagnostics after a run starting at `since` (epoch seconds)."""
    if not since or not app_id or not APP_ID.fullmatch(app_id):
        return {}
    code, log = run(["adb", "logcat", "-d", "-T", f"{since}.000"], None, env, 60)
    log = log if code == 0 else ""
    stops = [why for name, why in STOPPED.findall(log) if name == app_id]
    facts = {
        "appStartSeconds": app_starts(log, app_id),
        "appCleared": sum(1 for why in stops if "clear data" in why),
        "appStopped": sum(1 for why in stops if "clear data" not in why),
        "appLaunched": sum(1 for name in LAUNCHED.findall(log) if name == app_id),
    }
    if not look:
        return facts
    target, evidence = looked_for(step, divergence)
    if target is not None and "point" not in target:
        nodes = screen_tree(run, env)
        facts["target"] = where_is(nodes, target, evidence, values) if nodes else {"tree": "not read"}
    keyboard = keyboard_shown(run, env)
    if keyboard is not None:
        facts["keyboard"] = keyboard
    code, windows = run(["adb", "shell", "dumpsys", "window"], None, env, 30)
    running, pid = run(["adb", "shell", "pidof", app_id], None, env, 20)
    phone, runner = load(run, env)
    age = process_age(run, env, (pid or "").split()[0] if running == 0 and (pid or "").split() else "")
    if age is not None:
        facts["appProcessSeconds"] = age
    facts.update(
        inFront=in_front(windows if code == 0 else "", app_id),
        appRunning=running == 0,
        notResponding=sorted({
            "the app" if name.split(":")[0] == app_id else "the system"
            for name in NOT_RESPONDING.findall(log)
        }),
        appCrashes=sum(1 for name in CRASHED.findall(log) if name.split(":")[0] == app_id),
        load={"phone": phone, "runner": runner},
    )
    return facts


def words(facts):
    """Render `after_replay` facts as plain public summary text without app copy."""
    if not facts:
        return "the phone did not answer"
    starts = facts.get("appStartSeconds") or []
    said = []
    if "inFront" in facts:
        age = f", started {facts['appProcessSeconds']} s before" if "appProcessSeconds" in facts else ""
        said.append(f"on screen: {facts['inFront']}, the app {'running' + age if facts.get('appRunning') else 'not running'}")
    if "keyboard" in facts:
        said.append(f"keyboard {'open' if facts['keyboard'] else 'closed'}")
    target = facts.get("target") or {}
    if target.get("tree"):
        said.append("the screen tree could not be read")
    elif target:
        parts = (
            ([target["name"]] if "name" in target else [])
            + ([f"where it was when explored, {target['place']}"] if "place" in target else [])
        )
        said.append("the element the step looked for: " + ", and ".join(parts))
    said.append(f"app start {', '.join(f'{s:g} s' for s in starts)}" if starts else "no start of the app in the log")
    if "appCleared" in facts:
        said.append(
            f"in the log the app was cleared {facts['appCleared']}, stopped {facts['appStopped']} "
            f"and launched {facts['appLaunched']} times"
        )
    if "notResponding" in facts:
        said.append(
            f"not responding: {' and '.join(facts['notResponding'])}"
            if facts["notResponding"] else "nothing stopped responding"
        )
        crashes = facts.get("appCrashes", 0)
        said.append(f"{crashes} crash{'es' if crashes > 1 else ''} of the app" if crashes else "no crash")
    busy = facts.get("load") or {}
    if busy.get("phone") is not None or busy.get("runner") is not None:
        said.append("load " + ", ".join(f"{value:g} on the {where}" for where, value in busy.items() if value is not None))
    return "; ".join(said)
