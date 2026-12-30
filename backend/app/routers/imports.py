from typing import Annotated

from fastapi import APIRouter, Form, Response, UploadFile

from app.routers.connection import Reading, Writing
from app.schemas import ImportPreview
from app.services import importing as service
from app.services.importing import Resource

router = APIRouter(prefix="/import")


@router.get("/{resource}/template")
def template(resource: Resource):
    return Response(
        service.template(resource),
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="{resource}-template.csv"'},
    )


@router.post("/{resource}/preview", response_model=ImportPreview)
def preview(resource: Resource, file: UploadFile, conn: Reading):
    return service.plan(conn, resource, file.file.read()).preview()


@router.post("/{resource}", response_model=ImportPreview)
def save(resource: Resource, file: UploadFile, fingerprint: Annotated[str, Form()], conn: Writing):
    return service.save(conn, resource, file.file.read(), fingerprint)
