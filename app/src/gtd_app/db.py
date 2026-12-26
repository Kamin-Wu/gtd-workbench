from __future__ import annotations

import json
import sqlite3
from datetime import datetime, timezone
from pathlib import Path
from typing import Optional

from .models import (
    AppState,
    DayItem,
    DayPlan,
    InboxItem,
    Project,
    QuickDefaults,
    RecurringTemplate,
    Settings,
    Task,
    TrashEntry,
)

SCHEMA = """
CREATE TABLE IF NOT EXISTS meta (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS projects (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    short TEXT NOT NULL DEFAULT '',
    notes TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT '',
    planned_start TEXT NOT NULL DEFAULT '',
    planned_end TEXT NOT NULL DEFAULT '',
    inbox INTEGER NOT NULL DEFAULT 0,
    sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS tasks (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    notes TEXT NOT NULL DEFAULT '',
    images TEXT NOT NULL DEFAULT '[]',
    importance TEXT NOT NULL,
    urgency TEXT NOT NULL,
    priority INTEGER NOT NULL DEFAULT 3,
    status TEXT NOT NULL,
    monkey TEXT NOT NULL DEFAULT 'mine',
    recurrence TEXT NOT NULL DEFAULT 'none',
    recurrence_until TEXT,
    series_id TEXT,
    recurrence_date TEXT,
    recurring_id TEXT,
    generated_date TEXT,
    created_at TEXT NOT NULL DEFAULT '',
    planned_start TEXT NOT NULL DEFAULT '',
    planned_end TEXT NOT NULL DEFAULT '',
    actual_start TEXT,
    actual_end TEXT,
    total_minutes INTEGER NOT NULL DEFAULT 0,
    sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_tasks_project ON tasks(project_id);
CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);

CREATE TABLE IF NOT EXISTS day_plans (
    date TEXT PRIMARY KEY,
    planning_closed_at TEXT
);

CREATE TABLE IF NOT EXISTS day_items (
    row_id INTEGER PRIMARY KEY AUTOINCREMENT,
    date TEXT NOT NULL,
    task_id TEXT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
    source TEXT NOT NULL,
    minutes INTEGER NOT NULL DEFAULT 0,
    added_at TEXT NOT NULL DEFAULT '',
    removed INTEGER NOT NULL DEFAULT 0,
    removed_at TEXT,
    disposition TEXT,
    carried INTEGER NOT NULL DEFAULT 0,
    sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_day_items_date ON day_items(date);

CREATE TABLE IF NOT EXISTS inbox_items (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    notes TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT '',
    sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS recurring_templates (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    notes TEXT NOT NULL DEFAULT '',
    importance TEXT NOT NULL DEFAULT 'normal',
    urgency TEXT NOT NULL DEFAULT 'normal',
    priority INTEGER NOT NULL DEFAULT 3,
    monkey TEXT NOT NULL DEFAULT 'mine',
    advance_count INTEGER NOT NULL DEFAULT 1,
    active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT '',
    sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS trash (
    id TEXT PRIMARY KEY,
    deleted_at TEXT NOT NULL DEFAULT '',
    payload TEXT NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0
);
"""


class Database:
    def __init__(self, path: Path):
        self.path = Path(path)

    # -- connection helpers -------------------------------------------------
    def _connect(self) -> sqlite3.Connection:
        conn = sqlite3.connect(self.path, timeout=15)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA foreign_keys = ON")
        conn.execute("PRAGMA busy_timeout = 5000")
        return conn

    def init(self) -> None:
        self.path.parent.mkdir(parents=True, exist_ok=True)
        with self._connect() as conn:
            conn.execute("PRAGMA journal_mode = WAL")
            conn.execute("PRAGMA synchronous = NORMAL")
            conn.executescript(SCHEMA)
            self._migrate(conn)
            conn.execute(
                "INSERT OR REPLACE INTO meta(key, value) VALUES ('schema_version', '4')"
            )

    def _migrate(self, conn: sqlite3.Connection) -> None:
        columns = {row["name"] for row in conn.execute("PRAGMA table_info(tasks)")}
        additions = {
            "images": "TEXT NOT NULL DEFAULT '[]'",
            "recurrence": "TEXT NOT NULL DEFAULT 'none'",
            "recurrence_until": "TEXT",
            "series_id": "TEXT",
            "recurrence_date": "TEXT",
            "recurring_id": "TEXT",
            "generated_date": "TEXT",
        }
        for name, ddl in additions.items():
            if name not in columns:
                conn.execute(f"ALTER TABLE tasks ADD COLUMN {name} {ddl}")
        conn.execute("CREATE INDEX IF NOT EXISTS idx_tasks_series ON tasks(series_id)")
        conn.execute("CREATE INDEX IF NOT EXISTS idx_tasks_recurring ON tasks(recurring_id, generated_date)")

    # -- state --------------------------------------------------------------
    def load_state(self) -> Optional[AppState]:
        with self._connect() as conn:
            projects = conn.execute("SELECT * FROM projects ORDER BY sort_order, rowid").fetchall()
            if not projects:
                return None
            tasks = conn.execute("SELECT * FROM tasks ORDER BY sort_order, rowid").fetchall()
            day_plan_rows = conn.execute(
                "SELECT * FROM day_plans ORDER BY date"
            ).fetchall()
            day_rows = conn.execute(
                "SELECT * FROM day_items ORDER BY date, sort_order, row_id"
            ).fetchall()
            inbox_rows = conn.execute(
                "SELECT * FROM inbox_items ORDER BY sort_order, rowid"
            ).fetchall()
            template_rows = conn.execute(
                "SELECT * FROM recurring_templates ORDER BY sort_order, rowid"
            ).fetchall()
            trash_rows = conn.execute(
                "SELECT * FROM trash ORDER BY sort_order, rowid"
            ).fetchall()
            quick_row = conn.execute(
                "SELECT value FROM settings WHERE key = 'quick'"
            ).fetchone()

        project_models = [
            Project(
                id=r["id"],
                title=r["title"],
                short=r["short"],
                notes=r["notes"],
                status=r["status"],
                createdAt=r["created_at"],
                plannedStart=r["planned_start"],
                plannedEnd=r["planned_end"],
                inbox=bool(r["inbox"]),
            )
            for r in projects
        ]
        task_models = [
            Task(
                id=r["id"],
                projectId=r["project_id"],
                title=r["title"],
                notes=r["notes"],
                images=json.loads(r["images"] or "[]"),
                importance=r["importance"],
                urgency=r["urgency"],
                priority=r["priority"],
                status=r["status"],
                monkey=r["monkey"],
                recurrence=r["recurrence"],
                recurrenceUntil=r["recurrence_until"],
                seriesId=r["series_id"],
                recurrenceDate=r["recurrence_date"],
                recurringId=r["recurring_id"],
                generatedDate=r["generated_date"],
                createdAt=r["created_at"],
                plannedStart=r["planned_start"],
                plannedEnd=r["planned_end"],
                actualStart=r["actual_start"],
                actualEnd=r["actual_end"],
                totalMinutes=r["total_minutes"],
            )
            for r in tasks
        ]
        days: dict[str, DayPlan] = {}
        for r in day_plan_rows:
            days.setdefault(r["date"], DayPlan(planningClosedAt=r["planning_closed_at"]))
        for r in day_rows:
            days.setdefault(r["date"], DayPlan()).items.append(
                DayItem(
                    taskId=r["task_id"],
                    source=r["source"],
                    minutes=r["minutes"],
                    addedAt=r["added_at"],
                    removed=bool(r["removed"]),
                    removedAt=r["removed_at"],
                    disposition=r["disposition"],
                    carried=bool(r["carried"]),
                )
            )
        recurring = [
            RecurringTemplate(
                id=r["id"],
                title=r["title"],
                notes=r["notes"],
                importance=r["importance"],
                urgency=r["urgency"],
                priority=r["priority"],
                monkey=r["monkey"],
                advanceCount=r["advance_count"],
                active=bool(r["active"]),
                createdAt=r["created_at"],
            )
            for r in template_rows
        ]
        inbox = [
            InboxItem(
                id=r["id"],
                title=r["title"],
                notes=r["notes"],
                createdAt=r["created_at"],
            )
            for r in inbox_rows
        ]
        trash = [
            TrashEntry.model_validate_json(r["payload"]) for r in trash_rows
        ]
        quick = QuickDefaults()
        if quick_row:
            try:
                quick = QuickDefaults.model_validate(json.loads(quick_row["value"]))
            except Exception:
                quick = QuickDefaults()
        state = AppState(
            version=4,
            settings=Settings(quick=quick),
            inboxItems=inbox,
            recurringTemplates=recurring,
            projects=project_models,
            tasks=task_models,
            days=days,
            trash=trash,
        )
        return state

    def save_state(self, state: AppState) -> None:
        with self._connect() as conn:
            with conn:
                conn.execute("DELETE FROM day_items")
                conn.execute("DELETE FROM day_plans")
                conn.execute("DELETE FROM tasks")
                conn.execute("DELETE FROM projects")
                conn.execute("DELETE FROM inbox_items")
                conn.execute("DELETE FROM recurring_templates")
                conn.execute("DELETE FROM trash")
                conn.execute("DELETE FROM settings")

                for index, project in enumerate(state.projects):
                    conn.execute(
                        """INSERT INTO projects
                        (id, title, short, notes, status, created_at, planned_start,
                         planned_end, inbox, sort_order)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                        (
                            project.id,
                            project.title,
                            project.short,
                            project.notes,
                            project.status.value,
                            project.createdAt,
                            project.plannedStart,
                            project.plannedEnd,
                            1 if project.inbox else 0,
                            index,
                        ),
                    )
                for index, task in enumerate(state.tasks):
                    conn.execute(
                        """INSERT INTO tasks
                        (id, project_id, title, notes, images, importance, urgency, priority,
                         status, monkey, recurrence, recurrence_until, series_id,
                         recurrence_date, recurring_id, generated_date,
                         created_at, planned_start, planned_end,
                         actual_start, actual_end, total_minutes, sort_order)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                        (
                            task.id,
                            task.projectId,
                            task.title,
                            task.notes,
                            json.dumps([image.model_dump() for image in task.images], ensure_ascii=False),
                            task.importance.value,
                            task.urgency.value,
                            task.priority,
                            task.status.value,
                            task.monkey.value,
                            task.recurrence.value,
                            task.recurrenceUntil,
                            task.seriesId,
                            task.recurrenceDate,
                            task.recurringId,
                            task.generatedDate,
                            task.createdAt,
                            task.plannedStart,
                            task.plannedEnd,
                            task.actualStart,
                            task.actualEnd,
                            task.totalMinutes,
                            index,
                        ),
                    )
                for date, plan in state.days.items():
                    conn.execute(
                        "INSERT INTO day_plans(date, planning_closed_at) VALUES (?, ?)",
                        (date, plan.planningClosedAt),
                    )
                    for index, item in enumerate(plan.items):
                        conn.execute(
                            """INSERT INTO day_items
                            (date, task_id, source, minutes, added_at, removed,
                             removed_at, disposition, carried, sort_order)
                            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                            (
                                date,
                                item.taskId,
                                item.source.value,
                                item.minutes,
                                item.addedAt,
                                1 if item.removed else 0,
                                item.removedAt,
                                item.disposition.value if item.disposition else None,
                                1 if item.carried else 0,
                                index,
                            ),
                        )
                for index, tpl in enumerate(state.recurringTemplates):
                    conn.execute(
                        """INSERT INTO recurring_templates
                        (id, title, notes, importance, urgency, priority, monkey,
                         advance_count, active, created_at, sort_order)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                        (
                            tpl.id,
                            tpl.title,
                            tpl.notes,
                            tpl.importance.value,
                            tpl.urgency.value,
                            tpl.priority,
                            tpl.monkey.value,
                            tpl.advanceCount,
                            1 if tpl.active else 0,
                            tpl.createdAt,
                            index,
                        ),
                    )
                for index, item in enumerate(state.inboxItems):
                    conn.execute(
                        """INSERT INTO inbox_items
                        (id, title, notes, created_at, sort_order)
                        VALUES (?, ?, ?, ?, ?)""",
                        (item.id, item.title, item.notes, item.createdAt, index),
                    )
                conn.execute(
                    "INSERT OR REPLACE INTO settings(key, value) VALUES ('quick', ?)",
                    (state.settings.quick.model_dump_json(),),
                )
                for index, entry in enumerate(state.trash):
                    conn.execute(
                        """INSERT INTO trash
                        (id, deleted_at, payload, sort_order)
                        VALUES (?, ?, ?, ?)""",
                        (
                            entry.id,
                            entry.deletedAt,
                            entry.model_dump_json(),
                            index,
                        ),
                    )
                conn.execute(
                    "INSERT OR REPLACE INTO meta(key, value) VALUES ('updated_at', ?)",
                    (datetime.now(timezone.utc).isoformat(),),
                )

    def updated_at(self) -> str | None:
        with self._connect() as conn:
            row = conn.execute("SELECT value FROM meta WHERE key = 'updated_at'").fetchone()
        return row["value"] if row else None
