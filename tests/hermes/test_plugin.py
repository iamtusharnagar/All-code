import importlib
import os
import sys
from pathlib import Path

_PLUGIN_DIR = os.path.abspath(
    os.path.join(os.path.dirname(__file__), "../../.hermes-plugin")
)
sys.path.insert(0, _PLUGIN_DIR)


def _load_plugin():
    if "__init__" in sys.modules:
        del sys.modules["__init__"]
    return importlib.import_module("__init__")


class TestPluginRegistration:
    def test_register_attaches_no_auto_bootstrap_hooks(self, mock_ctx):
        plugin = _load_plugin()
        plugin.register(mock_ctx)
        assert mock_ctx._hooks == {}

    def test_register_registers_allcode_skill_as_path(self, mock_ctx):
        plugin = _load_plugin()
        plugin.register(mock_ctx)
        assert list(mock_ctx._skills.keys()) == ["allcode"]
        path = mock_ctx._skills["allcode"]
        assert isinstance(path, Path)
        assert path.name == "SKILL.md"
        assert path.parent.name == "allcode"
        assert path.is_file()

    def test_registered_skills_match_skill_directories(self, mock_ctx):
        plugin = _load_plugin()
        plugin.register(mock_ctx)
        skills_root = plugin._skills_dir()
        expected = {
            entry
            for entry in os.listdir(skills_root)
            if os.path.isfile(os.path.join(skills_root, entry, "SKILL.md"))
        }
        assert set(mock_ctx._skills.keys()) == expected
