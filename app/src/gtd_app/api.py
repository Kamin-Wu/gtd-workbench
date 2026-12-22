from __future__ import annotations

import hmac
import threading
from datetime import date
from pathlib import Path
from typing import Optional

from fastapi import Body, FastAPI, HTTPException, Request
from fastapi.responses import JSONResponse, Response
from fastapi.staticfiles import StaticFiles

from . import __version__, autostart
from .config import resource_dir
from .db import Database
from .models import AppState, AutostartRequest, ResetRequest
from .seed import demo_state, empty_state


def create_app(token: Optional[str] = None, data_dir: Optional[Path] = None) -> FastAPI:
    if data_dir is None:
        from .config import app_data_dir

        data_dir = Path(app_data_dir())
    db = Database(data_dir / "gtd.sqlite")
    db.init()

    app = FastAPI(title="GTD Workbench API", version=__version__)
    write_lock = threading.Lock()

    @app.middleware("http")
    async def token_guard(request: Request, call_next):
        if token and request.url.path.startswith("/api/"):
            supplied = request.headers.get("X-GTD-Token") or request.query_params.get("token")
            if not supplied or not hmac.compare_digest(supplied, token):
                return JSONResponse({"detail": "unauthorized"}, status_code=401)
        response = await call_next(request)
        if request.url.path.startswith("/api/"):
            response.headers["Cache-Control"] = "no-store"
        return response

    def current_state() -> AppState:
        with write_lock:
            state = db.load_state()
        return state if state is not None else empty_state()

    def current_state_with_revision() -> tuple[AppState, str]:
        with write_lock:
            state = db.load_state()
            revision = db.updated_at() or ""
        return (state if state is not None else empty_state(), revision)

    def with_lock_save(state: AppState) -> str:
        with write_lock:
            db.save_state(state)
            return db.updated_at() or ""

    @app.get("/api/health")
    def health() -> dict:
        return {"ok": True, "version": __version__}

    @app.get("/api/state", response_model=AppState)
    def get_state(response: Response) -> AppState:
        state, revision = current_state_with_revision()
        response.headers["X-GTD-Revision"] = revision
        return state

    @app.get("/api/revision")
    def revision() -> dict:
        with write_lock:
            return {"revision": db.updated_at() or ""}

    def save_state_payload(state: AppState) -> dict:
        revision = with_lock_save(state)
        return {"ok": True, "updatedAt": revision, "revision": revision}

    @app.put("/api/state")
    def put_state(state: AppState) -> dict:
        return save_state_payload(state)

    @app.post("/api/state")
    def post_state(state: AppState) -> dict:
        # sendBeacon-compatible endpoint (beacon uses POST with text/plain).
        return save_state_payload(state)

    @app.post("/api/reset", response_model=AppState)
    def reset(payload: ResetRequest, response: Response) -> AppState:
        state = demo_state() if payload.mode == "demo" else empty_state()
        revision = with_lock_save(state)
        response.headers["X-GTD-Revision"] = revision
        return state

    @app.get("/api/autostart")
    def get_autostart() -> dict:
        return autostart.status()

    @app.post("/api/autostart")
    def set_autostart(payload: AutostartRequest) -> dict:
        try:
            return autostart.set_enabled(payload.enabled)
        except RuntimeError as exc:
            raise HTTPException(status_code=400, detail=str(exc))

    @app.get("/api/export")
    def export_state() -> JSONResponse:
        state = current_state()
        return JSONResponse(
            content=state.model_dump(mode="json"),
            headers={
                "Content-Disposition": f'attachment; filename="gtd-backup-{date.today().isoformat()}.json"'
            },
        )

    @app.post("/api/import", response_model=AppState)
    def import_state(response: Response, state: AppState = Body(...)) -> AppState:
        revision = with_lock_save(state)
        response.headers["X-GTD-Revision"] = revision
        return state

    web_dir = resource_dir() / "web"
    if not web_dir.exists():
        raise RuntimeError(f"web assets not found at {web_dir}")
    app.mount("/", StaticFiles(directory=str(web_dir), html=True), name="web")
    return app
