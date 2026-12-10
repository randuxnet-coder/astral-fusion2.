"""ASTRAL Python server — JSON save/load storage.

Saves are plain JSON files in a data directory (default ``data/``
next to the server module, overridable with ``--data-dir``).
One file per save, named ``<name>.json``.

Format (``astral.python-server.save.v1``)::

    {
      "format": "astral.python-server.save.v1",
      "name": "ilta",
      "saved_at": "2026-12-10T20:00:00+00:00",
      "world_id": "niitty01",
      "room_id": "room-abcdef01",
      "version": 7,
      "players": {...},
      "items": [...]
    }

Rules:
* Save names must match ``[A-Za-z0-9_-]{1,64}`` — no slashes, so a
  save name can never escape the data directory.
* Writes are atomic: write to a temp file in the same directory,
  then ``os.replace``.
* Loading validates the format tag and the world id; a missing file
  raises :class:`SaveNotFound`, broken JSON or a wrong structure
  raises :class:`SaveCorrupt`.
"""

import json
import os
import re
import tempfile
from datetime import datetime, timezone

FORMAT = "astral.python-server.save.v1"
_NAME_RE = re.compile(r"^[A-Za-z0-9_-]{1,64}$")


class SaveError(Exception):
    """Base class for save/load failures."""


class SaveNotFound(SaveError):
    """No save with that name exists."""


class SaveCorrupt(SaveError):
    """The save file exists but cannot be used."""


class InvalidSaveName(SaveError):
    """The save name is not allowed."""


def validate_name(name):
    if not isinstance(name, str) or not _NAME_RE.match(name):
        raise InvalidSaveName(
            "save name must match [A-Za-z0-9_-]{1,64}, got %r" % (name,))
    return name


def save_path(data_dir, name):
    return os.path.join(data_dir, validate_name(name) + ".json")


def save_game(data_dir, name, payload):
    """Store ``payload`` (a dict) as save ``name``. Returns the path."""
    os.makedirs(data_dir, exist_ok=True)
    path = save_path(data_dir, name)
    record = dict(payload)
    record["format"] = FORMAT
    record["name"] = name
    record["saved_at"] = datetime.now(timezone.utc).isoformat()
    text = json.dumps(record, indent=2, sort_keys=True,
                      ensure_ascii=False)
    fd, tmp = tempfile.mkstemp(prefix=".save-", suffix=".tmp",
                               dir=data_dir)
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as fh:
            fh.write(text)
        os.replace(tmp, path)
    except BaseException:
        try:
            os.unlink(tmp)
        except OSError:
            pass
        raise
    return path


def load_game(data_dir, name):
    """Load save ``name``. Raises SaveNotFound / SaveCorrupt."""
    path = save_path(data_dir, name)
    try:
        with open(path, "r", encoding="utf-8") as fh:
            record = json.load(fh)
    except FileNotFoundError:
        raise SaveNotFound("no save named %r" % (name,))
    except (OSError, ValueError) as exc:
        raise SaveCorrupt("save %r is unreadable: %s" % (name, exc))
    if not isinstance(record, dict) or record.get("format") != FORMAT:
        raise SaveCorrupt("save %r has wrong format tag" % (name,))
    for key in ("world_id", "players", "items"):
        if key not in record:
            raise SaveCorrupt("save %r is missing %r" % (name, key))
    return record


def list_saves(data_dir):
    """Names of all saves in ``data_dir`` (without .json)."""
    if not os.path.isdir(data_dir):
        return []
    names = []
    for entry in sorted(os.listdir(data_dir)):
        if entry.endswith(".json") and _NAME_RE.match(entry[:-5]):
            names.append(entry[:-5])
    return names


def delete_save(data_dir, name):
    """Delete save ``name``. Returns True, or False if it did not exist."""
    path = save_path(data_dir, name)
    try:
        os.unlink(path)
    except FileNotFoundError:
        return False
    return True
