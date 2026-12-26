from __future__ import annotations

import re
from enum import Enum
from typing import Dict, List, Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
STAMP_RE = re.compile(r"^\d{4}-\d{2}-\d{2}([ T]\d{2}:\d{2}(:\d{2})?)?$")


class Status(str, Enum):
    todo = "todo"
    doing = "doing"
    blocked = "blocked"
    followup = "followup"
    done = "done"
    closed = "closed"


class Importance(str, Enum):
    important = "important"
    normal = "normal"


class Urgency(str, Enum):
    urgent = "urgent"
    normal = "normal"


class Monkey(str, Enum):
    mine = "mine"
    assist = "assist"
    assist_blocked = "assist_blocked"


class Source(str, Enum):
    pool_planned = "pool_planned"
    pool_unplanned = "pool_unplanned"
    adhoc = "adhoc"


class Disposition(str, Enum):
    returned = "returned"
    carried = "carried"
    removed = "removed"


class Recurrence(str, Enum):
    none = "none"
    daily = "daily"
    weekdays = "weekdays"
    weekly = "weekly"
    monthly = "monthly"


class TrashKind(str, Enum):
    project = "project"
    task = "task"


def _validate_date(value: str) -> str:
    if value and not DATE_RE.match(value):
        raise ValueError(f"expected YYYY-MM-DD, got {value!r}")
    return value


def _validate_stamp(value: Optional[str]) -> Optional[str]:
    if value and not STAMP_RE.match(value):
        raise ValueError(f"expected YYYY-MM-DD[ HH:MM], got {value!r}")
    return value


class Project(BaseModel):
    model_config = ConfigDict(extra="ignore")

    id: str = Field(min_length=1)
    title: str = Field(min_length=1)
    short: str = ""
    notes: str = ""
    status: Status = Status.todo
    createdAt: str = ""
    plannedStart: str = ""
    plannedEnd: str = ""
    inbox: bool = False

    @field_validator("createdAt", "plannedStart", "plannedEnd")
    @classmethod
    def check_date(cls, value: str) -> str:
        return _validate_date(value)


class TaskImage(BaseModel):
    model_config = ConfigDict(extra="ignore")

    id: str = Field(min_length=1)
    name: str = ""
    dataUrl: str = Field(min_length=1, max_length=6_000_000)
    createdAt: str = ""

    @field_validator("dataUrl")
    @classmethod
    def check_data_url(cls, value: str) -> str:
        prefix = re.match(r"^data:image/(png|jpeg|jpg|webp|gif);base64,", value)
        if not prefix:
            raise ValueError("expected a base64 png/jpeg/webp/gif data URL")
        payload = value[prefix.end():]
        if not re.fullmatch(r"[A-Za-z0-9+/]+={0,2}", payload):
            raise ValueError("invalid base64 image payload")
        return value

    @field_validator("createdAt")
    @classmethod
    def check_created(cls, value: str) -> str:
        return _validate_stamp(value) or ""


class Task(BaseModel):
    model_config = ConfigDict(extra="ignore")

    id: str = Field(min_length=1)
    projectId: str = Field(min_length=1)
    title: str = Field(min_length=1)
    notes: str = ""
    images: List[TaskImage] = Field(default_factory=list)
    importance: Importance = Importance.normal
    urgency: Urgency = Urgency.normal
    priority: int = Field(default=3, ge=1, le=3)
    status: Status = Status.todo
    monkey: Monkey = Monkey.mine
    recurrence: Recurrence = Recurrence.none
    recurrenceUntil: Optional[str] = None
    seriesId: Optional[str] = None
    recurrenceDate: Optional[str] = None
    recurringId: Optional[str] = None
    generatedDate: Optional[str] = None
    createdAt: str = ""
    plannedStart: str = ""
    plannedEnd: str = ""
    actualStart: Optional[str] = None
    actualEnd: Optional[str] = None
    totalMinutes: int = Field(default=0, ge=0)

    @field_validator("createdAt", "plannedStart", "plannedEnd")
    @classmethod
    def check_date(cls, value: str) -> str:
        return _validate_date(value)

    @field_validator("recurrenceUntil", "recurrenceDate", "generatedDate")
    @classmethod
    def check_recurrence_date(cls, value: Optional[str]) -> Optional[str]:
        return _validate_date(value) if value else value

    @field_validator("actualStart", "actualEnd")
    @classmethod
    def check_stamp(cls, value: Optional[str]) -> Optional[str]:
        return _validate_stamp(value)


class DayItem(BaseModel):
    model_config = ConfigDict(extra="ignore")

    taskId: str = Field(min_length=1)
    source: Source
    minutes: int = Field(default=0, ge=0)
    addedAt: str = ""
    removed: bool = False
    removedAt: Optional[str] = None
    disposition: Optional[Disposition] = None
    carried: bool = False

    @field_validator("addedAt")
    @classmethod
    def check_added(cls, value: str) -> str:
        return _validate_stamp(value) or ""

    @field_validator("removedAt")
    @classmethod
    def check_removed(cls, value: Optional[str]) -> Optional[str]:
        return _validate_stamp(value)


class DayPlan(BaseModel):
    model_config = ConfigDict(extra="ignore")

    planningClosedAt: Optional[str] = None
    items: List[DayItem] = Field(default_factory=list)

    @field_validator("planningClosedAt")
    @classmethod
    def check_closed(cls, value: Optional[str]) -> Optional[str]:
        return _validate_stamp(value)


class RecurringTemplate(BaseModel):
    model_config = ConfigDict(extra="ignore")

    id: str = Field(min_length=1)
    title: str = Field(min_length=1)
    notes: str = ""
    importance: Importance = Importance.normal
    urgency: Urgency = Urgency.normal
    priority: int = Field(default=3, ge=1, le=3)
    monkey: Monkey = Monkey.mine
    advanceCount: int = Field(default=1, ge=1, le=31)
    active: bool = True
    createdAt: str = ""

    @field_validator("createdAt")
    @classmethod
    def check_created(cls, value: str) -> str:
        return _validate_date(value) if value else value


class InboxItem(BaseModel):
    model_config = ConfigDict(extra="ignore")

    id: str = Field(min_length=1)
    title: str = Field(min_length=1)
    notes: str = ""
    createdAt: str = ""

    @field_validator("createdAt")
    @classmethod
    def check_created(cls, value: str) -> str:
        return _validate_stamp(value) or ""


class QuickDefaults(BaseModel):
    model_config = ConfigDict(extra="ignore")

    projectId: str = "inbox"
    importance: Importance = Importance.normal
    urgency: Urgency = Urgency.normal
    priority: int = Field(default=3, ge=1, le=3)
    monkey: Monkey = Monkey.mine
    recurrence: Recurrence = Recurrence.none


class Settings(BaseModel):
    model_config = ConfigDict(extra="ignore")

    quick: QuickDefaults = Field(default_factory=QuickDefaults)


class TrashDayItem(BaseModel):
    model_config = ConfigDict(extra="ignore")

    date: str
    item: DayItem

    @field_validator("date")
    @classmethod
    def check_date(cls, value: str) -> str:
        return _validate_date(value)


class TrashEntry(BaseModel):
    """A deleted project or task, kept so it can be restored.

    ``kind == "task"`` stores exactly one task in ``tasks``. ``kind == "project"``
    stores the project in ``project`` plus the tasks that were deleted with it.
    ``dayItems`` keeps the task's removed daily-plan history so restoring the
    task also restores its time tracking / disposition records.
    """

    model_config = ConfigDict(extra="ignore")

    id: str = Field(min_length=1)
    kind: TrashKind
    deletedAt: str = ""
    project: Optional[Project] = None
    tasks: List[Task] = Field(default_factory=list)
    dayItems: List[TrashDayItem] = Field(default_factory=list)

    @field_validator("deletedAt")
    @classmethod
    def check_deleted_at(cls, value: str) -> str:
        return _validate_stamp(value) or ""

    @model_validator(mode="after")
    def check_shape(self) -> "TrashEntry":
        if self.kind is TrashKind.project:
            if self.project is None:
                raise ValueError("project trash entries require a project")
        else:
            if self.project is not None:
                raise ValueError("task trash entries must not carry a project")
            if len(self.tasks) != 1:
                raise ValueError("task trash entries require exactly one task")
        task_ids = [task.id for task in self.tasks]
        if len(task_ids) != len(set(task_ids)):
            raise ValueError("duplicate task id in trash entry")
        task_set = set(task_ids)
        for day_item in self.dayItems:
            if day_item.item.taskId not in task_set:
                raise ValueError(
                    f"trash day item references missing task {day_item.item.taskId}"
                )
        return self


class AppState(BaseModel):
    model_config = ConfigDict(extra="ignore")

    version: int = 4
    settings: Settings = Field(default_factory=Settings)
    inboxItems: List[InboxItem] = Field(default_factory=list)
    recurringTemplates: List[RecurringTemplate] = Field(default_factory=list)
    projects: List[Project] = Field(default_factory=list)
    tasks: List[Task] = Field(default_factory=list)
    days: Dict[str, DayPlan] = Field(default_factory=dict)
    trash: List[TrashEntry] = Field(default_factory=list)

    @field_validator("days")
    @classmethod
    def check_days(cls, value: Dict[str, DayPlan]) -> Dict[str, DayPlan]:
        for date in value:
            if not DATE_RE.match(date):
                raise ValueError(f"invalid day key {date!r}")
        return value

    @model_validator(mode="after")
    def check_references(self) -> "AppState":
        project_ids = [p.id for p in self.projects]
        if len(project_ids) != len(set(project_ids)):
            raise ValueError("duplicate project id")
        task_ids = [t.id for t in self.tasks]
        if len(task_ids) != len(set(task_ids)):
            raise ValueError("duplicate task id")
        if not any(p.inbox for p in self.projects):
            raise ValueError("an inbox project is required")
        project_set = set(project_ids)
        for task in self.tasks:
            if task.projectId not in project_set:
                raise ValueError(f"task {task.id} references missing project {task.projectId}")
        task_set = set(task_ids)
        for date, plan in self.days.items():
            for item in plan.items:
                if item.taskId not in task_set:
                    raise ValueError(f"day {date} references missing task {item.taskId}")
        inbox_ids = [i.id for i in self.inboxItems]
        if len(inbox_ids) != len(set(inbox_ids)):
            raise ValueError("duplicate inbox item id")
        template_ids = [t.id for t in self.recurringTemplates]
        if len(template_ids) != len(set(template_ids)):
            raise ValueError("duplicate recurring template id")
        trash_ids = [entry.id for entry in self.trash]
        if len(trash_ids) != len(set(trash_ids)):
            raise ValueError("duplicate trash entry id")
        return self


class ResetRequest(BaseModel):
    mode: str = Field(default="empty", pattern="^(empty|demo)$")


class AutostartRequest(BaseModel):
    model_config = ConfigDict(extra="ignore")

    enabled: bool
