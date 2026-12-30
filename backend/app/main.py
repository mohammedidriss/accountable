from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.db import get_engine
from app.errors import install_error_handlers
from app.routers import activities, contacts, dashboard, deals, imports, organizations
from app.security import refuse_other_websites
from app.seed import prepare_database


@asynccontextmanager
async def lifespan(_app: FastAPI):
    prepare_database(get_engine())
    yield


app = FastAPI(title="Accountable", lifespan=lifespan)
install_error_handlers(app)
refuse_other_websites(app)
for resource in (organizations, contacts, deals, activities, dashboard, imports):
    app.include_router(resource.router, prefix="/api")


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok"}
