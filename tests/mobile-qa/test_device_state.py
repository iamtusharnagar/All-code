"""Unit tests for skills/allcode/modules/mobile-qa/scripts/device_state.py.

Adapted from pierridotite/mobile-agent-testers (MIT, Copyright (c) 2026 Pierre Raffalli).
"""
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "skills" / "allcode" / "modules" / "mobile-qa" / "scripts"))
import device_state  # noqa: E402

SAMPLE_XML = """<?xml version="1.0" encoding="UTF-8"?>
<hierarchy rotation="0">
  <node text="Save" resource-id="com.example.todo:id/save" bounds="[100,200][300,320]" package="com.example.todo">
    <node text="Save" bounds="[120,220][280,300]" package="com.example.todo" />
  </node>
  <node text="Buy milk tomorrow" bounds="[100,400][600,480]" package="com.example.todo" />
  <node text="Send\nTab 2 of 3" bounds="[100,600][300,720]" package="com.example.todo" />
</hierarchy>"""


class FakeRunner:
    def __init__(self, log="", windows="", pid="4321", keyboard="mInputShown=true", xml=SAMPLE_XML):
        self.log = log
        self.windows = windows
        self.pid = pid
        self.keyboard = keyboard
        self.xml = xml
        self.commands = []

    def __call__(self, args, cwd, env, timeout):
        self.commands.append(args)
        cmd = " ".join(args)
        if "logcat -d -T" in cmd:
            return 0, self.log
        if "uiautomator dump" in cmd:
            return 0, ""
        if "exec-out cat" in cmd:
            return 0, self.xml
        if "dumpsys input_method" in cmd:
            return 0, self.keyboard
        if "dumpsys window" in cmd:
            return 0, self.windows
        if "pidof" in cmd:
            return (0, self.pid) if self.pid else (1, "")
        if "/proc/loadavg" in cmd:
            return 0, "0.75 0.50 0.25 1/100 1234\n"
        if "/proc/uptime" in cmd:
            return 0, "120.0 80.0\n4321 (app) S " + " ".join(["0"] * 18) + " 10000 0\n"
        if "pm clear" in cmd:
            return 0, "Success\n"
        return 0, ""


class XmlSafety(unittest.TestCase):
    def test_refuses_doctype_entity_nul_and_oversized_xml(self):
        self.assertIsNone(device_state.parse_xml_bytes(b"<!DOCTYPE foo><hierarchy/>"))
        self.assertIsNone(device_state.parse_xml_bytes(b"<!ENTITY x 'y'><hierarchy/>"))
        self.assertIsNone(device_state.parse_xml_bytes(b"<hierarchy/>\x00"))
        self.assertIsNone(device_state.parse_xml_bytes(b"x" * (device_state.MAX_XML + 1)))
        self.assertIsNone(device_state.parse_xml_bytes(b""))

    def test_read_tree_normalizes_multiline_and_found_by_picks_deepest(self):
        root = device_state.parse_xml_bytes(SAMPLE_XML.encode("utf-8"))
        nodes = device_state.read_tree(root)
        self.assertEqual(len(nodes), 4)
        self.assertEqual(nodes[3]["label"], "Send Tab 2 of 3")
        # Both outer and inner node carry "Save"; deepest node (index 1) wins.
        self.assertEqual(device_state.found_by(nodes, "text", "Save"), [1])
        self.assertEqual(device_state.found_by(nodes, "id", "save"), [0])


class DeviceDiagnostics(unittest.TestCase):
    def test_in_front_never_leaks_window_title(self):
        self.assertEqual(
            device_state.in_front("mCurrentFocus=Window{abc u0 com.example.todo/SecretActivity}", "com.example.todo"),
            "the app",
        )
        self.assertEqual(
            device_state.in_front("mCurrentFocus=Window{abc u0 Application Not Responding: com.example.todo}", "com.example.todo"),
            "a window that does not respond, of the app",
        )
        self.assertEqual(
            device_state.in_front("mCurrentFocus=Window{abc u0 com.android.launcher3/Launcher}", "com.example.todo"),
            "the home screen",
        )
        self.assertEqual(
            device_state.in_front("mCurrentFocus=Window{abc u0 InputMethod}", "com.example.todo"),
            "the keyboard",
        )

    def test_where_is_reports_fixed_phrases_only(self):
        nodes = device_state.read_tree(device_state.parse_xml_bytes(SAMPLE_XML.encode("utf-8")))
        self.assertEqual(device_state.where_is(nodes, {"text": "save"}, None, None), {"name": "on the screen, written differently"})
        self.assertEqual(device_state.where_is(nodes, {"text": "Buy milk"}, None, None), {"name": "its name is part of a longer name on the screen"})
        drift = device_state.where_is(nodes, {"text": "Renamed"}, {"bounds": [100, 200, 300, 320]}, None)
        self.assertEqual(drift, {"name": "not on the screen", "place": "an element of the same size with another name"})
        self.assertNotIn("Save", str(drift))

    def test_after_replay_and_words_omit_app_text_and_isolate_dumps(self):
        log = "\n".join([
            "Displayed com.example.todo/.MainActivity: +1s250ms",
            "Force stopping com.example.todo appid=10100 user=0: clear data",
            "START u0 {cmp=com.example.todo/.MainActivity}",
            "ANR in com.example.todo",
            "ANR in system",
            "Process: com.example.todo, PID: 4321",
        ])
        runner = FakeRunner(
            log=log,
            windows="mCurrentFocus=Window{1 u0 com.example.todo/.MainActivity}",
        )
        step = {"action": {"target": {"text": "Secret Label"}}, "evidence": {"bounds": [100, 200, 300, 320]}}
        facts = device_state.after_replay(runner, {}, "1764100800", "com.example.todo", True, step=step)
        summary = device_state.words(facts)
        self.assertIn("on screen: the app, the app running, started 20 s before", summary)
        self.assertIn("keyboard open", summary)
        self.assertIn("app start 1.2 s", summary)
        self.assertIn("not responding: the app and the system; 1 crash of the app", summary)
        self.assertNotIn("Secret", summary)
        self.assertNotIn("Save", summary)
        # Ensure screen dump uses /data/local/tmp, never shared storage.
        self.assertTrue(any("/data/local/tmp/" in " ".join(c) for c in runner.commands))
        self.assertFalse(any("/sdcard" in " ".join(c) for c in runner.commands))

    def test_fresh_start_rejects_invalid_app_id(self):
        runner = FakeRunner()
        self.assertFalse(device_state.fresh_start(runner, {}, "bad;id"))
        self.assertEqual(runner.commands, [])
        self.assertTrue(device_state.fresh_start(runner, {}, "com.example.todo"))


if __name__ == "__main__":
    unittest.main()
