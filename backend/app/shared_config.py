import json
from pathlib import Path

_config_path = Path(__file__).resolve().parent.parent.parent / "shared" / "config.json"

with open(_config_path, "r") as f:
    CONFIG = json.load(f)
