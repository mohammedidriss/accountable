from fastapi import APIRouter

from app.repositories import organizations
from app.routers.connection import Reading, Writing
from app.schemas import (
    DeleteImpact,
    Organization,
    OrganizationCreate,
    OrganizationDetail,
    OrganizationUpdate,
)
from app.services import organizations as service

router = APIRouter(prefix="/organizations")


@router.get("", response_model=list[Organization])
def get_all(conn: Reading):
    return organizations.get_all(conn)


@router.post("", response_model=Organization, status_code=201)
def create(body: OrganizationCreate, conn: Writing):
    return service.create(conn, body.model_dump())


@router.get("/{organization_id}", response_model=OrganizationDetail)
def get_one(organization_id: str, conn: Reading):
    return service.get_detail(conn, organization_id)


@router.patch("/{organization_id}", response_model=Organization)
def update(organization_id: str, body: OrganizationUpdate, conn: Writing):
    return service.update(conn, organization_id, body.given())


@router.get("/{organization_id}/delete-impact", response_model=DeleteImpact)
def delete_impact(organization_id: str, conn: Reading):
    return service.delete_impact(conn, organization_id)


@router.delete("/{organization_id}", status_code=204)
def delete(organization_id: str, conn: Writing):
    service.delete(conn, organization_id)
