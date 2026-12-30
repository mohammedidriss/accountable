from fastapi import APIRouter

from app.repositories import contacts
from app.routers.connection import Reading, Writing
from app.schemas import Contact, ContactCreate, ContactDetail, ContactUpdate, DeleteImpact
from app.services import contacts as service

router = APIRouter(prefix="/contacts")


@router.get("", response_model=list[Contact])
def get_all(conn: Reading):
    return contacts.get_all(conn)


@router.post("", response_model=Contact, status_code=201)
def create(body: ContactCreate, conn: Writing):
    return service.create(conn, body.model_dump())


@router.get("/{contact_id}", response_model=ContactDetail)
def get_one(contact_id: str, conn: Reading):
    return service.get_detail(conn, contact_id)


@router.patch("/{contact_id}", response_model=Contact)
def update(contact_id: str, body: ContactUpdate, conn: Writing):
    return service.update(conn, contact_id, body.given())


@router.get("/{contact_id}/delete-impact", response_model=DeleteImpact)
def delete_impact(contact_id: str, conn: Reading):
    return service.delete_impact(conn, contact_id)


@router.delete("/{contact_id}", status_code=204)
def delete(contact_id: str, conn: Writing):
    service.delete(conn, contact_id)
