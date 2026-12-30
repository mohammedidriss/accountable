from fastapi import APIRouter

from app.repositories import deals
from app.routers.connection import Reading, Writing
from app.schemas import Deal, DealCreate, DealDetail, DealMove, DealUpdate, DeleteImpact
from app.services import deals as service

router = APIRouter(prefix="/deals")


@router.get("", response_model=list[Deal])
def get_all(conn: Reading):
    return deals.get_all(conn)


@router.post("", response_model=Deal, status_code=201)
def create(body: DealCreate, conn: Writing):
    return service.create(conn, body.model_dump())


@router.get("/{deal_id}", response_model=DealDetail)
def get_one(deal_id: str, conn: Reading):
    return service.get_detail(conn, deal_id)


@router.patch("/{deal_id}", response_model=Deal)
def update(deal_id: str, body: DealUpdate, conn: Writing):
    return service.update(conn, deal_id, body.given())


@router.get("/{deal_id}/delete-impact", response_model=DeleteImpact)
def delete_impact(deal_id: str, conn: Reading):
    return service.delete_impact(conn, deal_id)


@router.delete("/{deal_id}", status_code=204)
def delete(deal_id: str, conn: Writing):
    service.delete(conn, deal_id)


@router.post("/{deal_id}/move", response_model=Deal)
def move(deal_id: str, body: DealMove, conn: Writing):
    return service.move(conn, deal_id, body.stage, body.index)
