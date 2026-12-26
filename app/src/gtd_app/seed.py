from __future__ import annotations

import json
from datetime import date

from .config import resource_dir
from .models import (
    AppState,
    InboxItem,
    Project,
    QuickDefaults,
    Settings,
    Status,
)


def today_str() -> str:
    return date.today().isoformat()


def empty_state() -> AppState:
    inbox = Project(
        id="inbox",
        title="独立任务（空项目）",
        short="独立任务",
        notes="不需要单独立项的简单任务都放这里。它们和项目下的行动项一样，可以排进今日计划、记录状态与耗时。",
        status=Status.doing,
        createdAt=today_str(),
        inbox=True,
    )
    recurring = Project(
        id="recurring",
        title="周期性任务",
        short="周期任务",
        notes="周期性任务模板默认每天生成一条任务，可设置提前生成条数；生成的任务是普通任务，可以排进今日计划并记录耗时。",
        status=Status.doing,
        createdAt=today_str(),
    )
    return AppState(
        version=4,
        settings=Settings(quick=QuickDefaults(projectId="inbox", priority=3)),
        inboxItems=[],
        recurringTemplates=[],
        projects=[inbox, recurring],
        tasks=[],
        days={},
    )


def demo_state() -> AppState:
    path = resource_dir() / "assets" / "seed_demo.json"
    if not path.exists():
        raise FileNotFoundError(f"demo seed not found: {path}")
    raw = json.loads(path.read_text(encoding="utf-8"))
    raw["version"] = 4
    # Keep the inbox project as the first entry even if the seed changes later.
    raw["projects"].sort(key=lambda p: 0 if p.get("inbox") else 1)
    state = AppState.model_validate(raw)
    return state
