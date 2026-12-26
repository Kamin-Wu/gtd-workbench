"""Single source of truth for the application version.

Every iteration must bump this version and add a matching entry to the
repository CHANGELOG. Use ``python scripts/version.py bump <part>`` from the
``app`` directory (or edit this file and run ``check``) so that pyproject.toml,
the API, the UI and build artifacts stay in sync.
"""

__version__ = "0.4.1"
