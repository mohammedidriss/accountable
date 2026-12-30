from fastapi import APIRouter

from app.routers.connection import Reading
from app.schemas import Dashboard
from app.services import dashboard as service

router = APIRouter(prefix="/dashboard")


@router.get("", response_model=Dashboard)
def get(conn: Reading):
    return service.get(conn)
