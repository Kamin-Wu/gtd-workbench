from __future__ import annotations

import sqlite3
from pathlib import Path

from gtd_app.db import Database


def test_migration_adds_task_images_column(tmp_path: Path) -> None:
    path = tmp_path / "gtd.sqlite"
    conn = sqlite3.connect(path)
    conn.executescript(
        """
        CREATE TABLE tasks (
            id TEXT PRIMARY KEY,
            project_id TEXT NOT NULL,
            title TEXT NOT NULL,
            notes TEXT NOT NULL DEFAULT '',
            importance TEXT NOT NULL,
            urgency TEXT NOT NULL,
            priority INTEGER NOT NULL DEFAULT 3,
            status TEXT NOT NULL,
            monkey TEXT NOT NULL DEFAULT 'mine',
            created_at TEXT NOT NULL DEFAULT '',
            planned_start TEXT NOT NULL DEFAULT '',
            planned_end TEXT NOT NULL DEFAULT '',
            actual_start TEXT,
            actual_end TEXT,
            total_minutes INTEGER NOT NULL DEFAULT 0,
            sort_order INTEGER NOT NULL DEFAULT 0
        );
        """
    )
    conn.close()

    Database(path).init()

    with sqlite3.connect(path) as check:
        columns = {row[1] for row in check.execute("PRAGMA table_info(tasks)")}
    assert "images" in columns
