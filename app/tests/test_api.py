from __future__ import annotations

from pathlib import Path

from fastapi.testclient import TestClient

from gtd_app.api import create_app
from gtd_app.seed import demo_state, empty_state


def test_health(client: TestClient) -> None:
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.json()["ok"] is True


def test_autostart_status_shape(client: TestClient) -> None:
    res = client.get("/api/autostart")
    assert res.status_code == 200
    state = res.json()
    assert set(state) >= {"supported", "enabled", "target", "location"}


def test_empty_state_has_inbox_project(client: TestClient) -> None:
    res = client.get("/api/state")
    assert res.status_code == 200
    state = res.json()
    assert state["projects"][0]["id"] == "inbox"
    assert state["tasks"] == []
    assert state["inboxItems"] == []
    # Collection / entry defaults: not important, not urgent, low priority.
    quick = state["settings"]["quick"]
    assert quick["importance"] == "normal"
    assert quick["urgency"] == "normal"
    assert quick["priority"] == 3


def test_demo_reset_and_persistence(data_dir: Path) -> None:
    client = TestClient(create_app(token=None, data_dir=data_dir))
    res = client.post("/api/reset", json={"mode": "demo"})
    assert res.status_code == 200
    state = res.json()
    assert len(state["projects"]) > 1
    assert len(state["tasks"]) > 0
    assert len(state["days"]) > 0

    # A new app instance reading the same SQLite file sees the same data.
    client2 = TestClient(create_app(token=None, data_dir=data_dir))
    again = client2.get("/api/state").json()
    assert len(again["tasks"]) == len(state["tasks"])
    assert again["projects"][0]["id"] == "inbox"


def test_save_and_reload(client: TestClient) -> None:
    state = client.get("/api/state").json()
    state["tasks"] = [
        {
            "id": "t-test",
            "projectId": "inbox",
            "title": "写一个测试任务",
            "notes": "进展：刚创建",
            "importance": "important",
            "urgency": "urgent",
            "priority": 1,
            "status": "todo",
            "monkey": "mine",
            "createdAt": "2026-12-15",
            "plannedStart": "",
            "plannedEnd": "",
            "actualStart": None,
            "actualEnd": None,
            "totalMinutes": 0,
        }
    ]
    res = client.put("/api/state", json=state)
    assert res.status_code == 200, res.text
    reloaded = client.get("/api/state").json()
    assert reloaded["tasks"][0]["title"] == "写一个测试任务"


def test_validation_rejects_missing_project(client: TestClient) -> None:
    state = client.get("/api/state").json()
    state["tasks"] = [
        {
            "id": "t-bad",
            "projectId": "missing-project",
            "title": "bad",
            "importance": "normal",
            "urgency": "normal",
            "priority": 3,
            "status": "todo",
            "monkey": "mine",
            "createdAt": "2026-12-15",
        }
    ]
    res = client.put("/api/state", json=state)
    assert res.status_code == 422


def test_export_and_import(client: TestClient) -> None:
    client.post("/api/reset", json={"mode": "demo"})
    export = client.get("/api/export")
    assert export.status_code == 200
    assert "attachment" in export.headers["content-disposition"]
    payload = export.json()
    assert payload["version"] == 4

    client.post("/api/reset", json={"mode": "empty"})
    assert client.get("/api/state").json()["tasks"] == []
    res = client.post("/api/import", json=payload)
    assert res.status_code == 200
    assert len(client.get("/api/state").json()["tasks"]) == len(payload["tasks"])


def test_token_guard(data_dir: Path) -> None:
    client = TestClient(create_app(token="secret", data_dir=data_dir))
    assert client.get("/").status_code == 200
    assert client.get("/api/state").status_code == 401
    assert client.get("/api/state", headers={"X-GTD-Token": "secret"}).status_code == 200
    assert client.get("/api/state?token=secret").status_code == 200
    assert client.get("/api/revision").status_code == 401
    assert client.get("/api/revision", headers={"X-GTD-Token": "secret"}).status_code == 200


def test_state_revision_header_and_endpoint(client: TestClient) -> None:
    state = client.get("/api/state").json()
    state["tasks"] = [
        {
            "id": "t-revision",
            "projectId": "inbox",
            "title": "版本号测试",
            "importance": "normal",
            "urgency": "normal",
            "priority": 3,
            "status": "todo",
            "monkey": "mine",
            "createdAt": "2026-12-15",
        }
    ]
    res = client.put("/api/state", json=state)
    assert res.status_code == 200, res.text
    revision = res.json()["revision"]
    assert revision
    state_res = client.get("/api/state")
    assert state_res.headers["X-GTD-Revision"] == revision
    assert client.get("/api/revision").json()["revision"] == revision
    assert state_res.headers.get("cache-control") == "no-store"


def test_empty_and_demo_seed_models() -> None:
    assert empty_state().projects[0].inbox is True
    demo = demo_state()
    assert any(p.inbox for p in demo.projects)
    assert len(demo.tasks) > 0


def test_planning_state_roundtrip(client: TestClient) -> None:
    state = client.get("/api/state").json()
    state["days"] = {
        "2026-12-15": {
            "planningClosedAt": "2026-12-15 09:40",
            "items": [],
        }
    }
    res = client.put("/api/state", json=state)
    assert res.status_code == 200, res.text
    reloaded = client.get("/api/state").json()
    assert reloaded["days"]["2026-12-15"]["planningClosedAt"] == "2026-12-15 09:40"


def test_removed_day_item_roundtrip(client: TestClient) -> None:
    state = client.get("/api/state").json()
    state["tasks"] = [
        {
            "id": "t-done",
            "projectId": "inbox",
            "title": "已完成任务",
            "importance": "normal",
            "urgency": "normal",
            "priority": 3,
            "status": "done",
            "monkey": "mine",
            "createdAt": "2026-12-15",
        }
    ]
    state["days"] = {
        "2026-12-15": {
            "planningClosedAt": None,
            "items": [
                {
                    "taskId": "t-done",
                    "source": "pool_planned",
                    "minutes": 0,
                    "addedAt": "2026-12-15",
                    "removed": True,
                    "removedAt": "2026-12-15 18:00",
                    "disposition": "removed",
                }
            ],
        }
    }
    res = client.put("/api/state", json=state)
    assert res.status_code == 200, res.text
    item = client.get("/api/state").json()["days"]["2026-12-15"]["items"][0]
    assert item["removed"] is True
    assert item["disposition"] == "removed"


def test_task_image_roundtrip(client: TestClient) -> None:
    state = client.get("/api/state").json()
    image = {
        "id": "img-1",
        "name": "screenshot.png",
        "dataUrl": "data:image/png;base64,iVBORw0KGgo=",
        "createdAt": "2026-12-15 10:00",
    }
    state["tasks"] = [
        {
            "id": "t-image",
            "projectId": "inbox",
            "title": "带图片的任务",
            "notes": "进展：已贴图",
            "images": [image],
            "importance": "normal",
            "urgency": "normal",
            "priority": 3,
            "status": "todo",
            "monkey": "mine",
            "createdAt": "2026-12-15",
        }
    ]
    res = client.put("/api/state", json=state)
    assert res.status_code == 200, res.text
    reloaded = client.get("/api/state").json()
    assert reloaded["tasks"][0]["images"] == [image]


def test_task_image_rejects_non_image_data(client: TestClient) -> None:
    state = client.get("/api/state").json()
    state["tasks"] = [
        {
            "id": "t-image-bad",
            "projectId": "inbox",
            "title": "非法图片",
            "images": [{"id": "img-bad", "dataUrl": "https://example.com/a.png"}],
            "importance": "normal",
            "urgency": "normal",
            "priority": 3,
            "status": "todo",
            "monkey": "mine",
            "createdAt": "2026-12-15",
        }
    ]
    res = client.put("/api/state", json=state)
    assert res.status_code == 422


def test_demo_planning_state(client: TestClient) -> None:
    client.post("/api/reset", json={"mode": "demo"})
    state = client.get("/api/state").json()
    closed = [d for d, plan in state["days"].items() if plan.get("planningClosedAt")]
    assert closed, "demo seed should include at least one closed planning day"


def test_recurrence_roundtrip(client: TestClient) -> None:
    state = client.get("/api/state").json()
    state["tasks"] = [
        {
            "id": "t-recur",
            "projectId": "inbox",
            "title": "每日检查告警",
            "importance": "important",
            "urgency": "urgent",
            "priority": 2,
            "status": "todo",
            "monkey": "mine",
            "recurrence": "daily",
            "recurrenceUntil": "2026-12-31",
            "seriesId": "t-recur",
            "recurrenceDate": "2026-12-15",
            "createdAt": "2026-12-15",
        }
    ]
    res = client.put("/api/state", json=state)
    assert res.status_code == 200, res.text
    task = client.get("/api/state").json()["tasks"][0]
    assert task["recurrence"] == "daily"
    assert task["seriesId"] == "t-recur"
    assert task["recurrenceDate"] == "2026-12-15"
    assert task["recurrenceUntil"] == "2026-12-31"


def test_recurrence_validation(client: TestClient) -> None:
    state = client.get("/api/state").json()
    state["tasks"] = [
        {
            "id": "t-bad-recur",
            "projectId": "inbox",
            "title": "bad",
            "importance": "normal",
            "urgency": "normal",
            "priority": 3,
            "status": "todo",
            "monkey": "mine",
            "recurrence": "hourly",
            "createdAt": "2026-12-15",
        }
    ]
    assert client.put("/api/state", json=state).status_code == 422


def test_empty_state_has_recurring_project(client: TestClient) -> None:
    projects = client.get("/api/state").json()["projects"]
    ids = [p["id"] for p in projects]
    assert "inbox" in ids
    assert "recurring" in ids


def test_recurring_template_roundtrip(client: TestClient) -> None:
    state = client.get("/api/state").json()
    state["recurringTemplates"] = [
        {
            "id": "rt-test",
            "title": "每日巡检",
            "notes": "检查主机",
            "importance": "important",
            "urgency": "urgent",
            "priority": 1,
            "monkey": "mine",
            "advanceCount": 2,
            "active": True,
            "createdAt": "2026-12-15",
        }
    ]
    state["tasks"] = [
        {
            "id": "t-gen",
            "projectId": "recurring",
            "title": "每日巡检 · 2026-12-15",
            "importance": "important",
            "urgency": "urgent",
            "priority": 1,
            "status": "todo",
            "monkey": "mine",
            "createdAt": "2026-12-15",
            "plannedEnd": "2026-12-15",
            "recurringId": "rt-test",
            "generatedDate": "2026-12-15",
        }
    ]
    res = client.put("/api/state", json=state)
    assert res.status_code == 200, res.text
    reloaded = client.get("/api/state").json()
    template = reloaded["recurringTemplates"][0]
    assert template["title"] == "每日巡检"
    assert template["advanceCount"] == 2
    task = reloaded["tasks"][0]
    assert task["recurringId"] == "rt-test"
    assert task["generatedDate"] == "2026-12-15"


def test_demo_seed_has_recurring_template(client: TestClient) -> None:
    client.post("/api/reset", json={"mode": "demo"})
    state = client.get("/api/state").json()
    assert any(p["id"] == "recurring" for p in state["projects"])
    assert len(state["recurringTemplates"]) >= 1


def _trash_task(task_id: str = "t-trash", project_id: str = "inbox") -> dict:
    return {
        "id": task_id,
        "projectId": project_id,
        "title": "待删除任务",
        "notes": "进展：先删掉",
        "importance": "normal",
        "urgency": "normal",
        "priority": 3,
        "status": "todo",
        "monkey": "mine",
        "createdAt": "2026-12-15",
    }


def test_trash_roundtrip(client: TestClient) -> None:
    state = client.get("/api/state").json()
    project = {
        "id": "p-trash",
        "title": "已删除项目",
        "short": "项目",
        "notes": "项目进展",
        "status": "doing",
        "createdAt": "2026-12-15",
        "plannedStart": "",
        "plannedEnd": "",
        "inbox": False,
    }
    state["trash"] = [
        {
            "id": "trash-task",
            "kind": "task",
            "deletedAt": "2026-12-15 10:00",
            "tasks": [_trash_task()],
            "dayItems": [
                {
                    "date": "2026-12-15",
                    "item": {
                        "taskId": "t-trash",
                        "source": "pool_planned",
                        "minutes": 30,
                        "addedAt": "2026-12-15 09:00",
                    }
                }
            ],
        },
        {
            "id": "trash-project",
            "kind": "project",
            "deletedAt": "2026-12-15 11:00",
            "project": project,
            "tasks": [_trash_task("t-in-project", "p-trash")],
            "dayItems": [],
        },
    ]
    res = client.put("/api/state", json=state)
    assert res.status_code == 200, res.text
    trash = client.get("/api/state").json()["trash"]
    assert [entry["kind"] for entry in trash] == ["task", "project"]
    assert trash[0]["dayItems"][0]["item"]["minutes"] == 30
    assert trash[1]["project"]["title"] == "已删除项目"
    assert trash[1]["tasks"][0]["projectId"] == "p-trash"


def test_trash_validation(client: TestClient) -> None:
    state = client.get("/api/state").json()
    state["trash"] = [
        {"id": "trash-bad", "kind": "task", "tasks": [_trash_task(), _trash_task("t-two")]}
    ]
    assert client.put("/api/state", json=state).status_code == 422

    state = client.get("/api/state").json()
    state["trash"] = [
        {
            "id": "trash-bad-ref",
            "kind": "task",
            "tasks": [_trash_task()],
            "dayItems": [{"date": "2026-12-15", "item": {"taskId": "missing", "source": "adhoc"}}],
        }
    ]
    assert client.put("/api/state", json=state).status_code == 422


def test_old_state_without_trash_loads(client: TestClient) -> None:
    # Saving an older payload without a trash key should keep working; trash
    # defaults to an empty list.
    state = client.get("/api/state").json()
    state.pop("trash", None)
    res = client.put("/api/state", json=state)
    assert res.status_code == 200, res.text


def test_trash_survives_new_app_instance(data_dir: Path) -> None:
    client = TestClient(create_app(token=None, data_dir=data_dir))
    state = client.get("/api/state").json()
    state["trash"] = [
        {"id": "trash-persist", "kind": "task", "deletedAt": "2026-12-15 10:00", "tasks": [_trash_task()]}
    ]
    assert client.put("/api/state", json=state).status_code == 200
    again = TestClient(create_app(token=None, data_dir=data_dir)).get("/api/state").json()
    assert again["trash"][0]["id"] == "trash-persist"
    assert again["trash"][0]["tasks"][0]["title"] == "待删除任务"
