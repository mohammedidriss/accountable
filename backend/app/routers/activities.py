from fastapi import APIRouter

from app.routers.connection import Writing
from app.schemas import Activity, ActivityCreate, ActivityUpdate
from app.services import activities as service

router = APIRouter(prefix="/activities")


@router.post("", response_model=Activity, status_code=201)
def create(body: ActivityCreate, conn: Writing):
    return service.create(conn, body.model_dump())


@router.patch("/{activity_id}", response_model=Activity)
def update(activity_id: str, body: ActivityUpdate, conn: Writing):
    return service.update(conn, activity_id, body.given())


@router.delete("/{activity_id}", status_code=204)
def delete(activity_id: str, conn: Writing):
    service.delete(conn, activity_id)
