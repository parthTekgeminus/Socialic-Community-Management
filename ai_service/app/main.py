from contextlib import asynccontextmanager
from fastapi import FastAPI

from app.core.database import close_pool
from app.routes import ai, health

@asynccontextmanager
async def lifespan(_app: FastAPI):
    yield
    close_pool()

app = FastAPI(title="Socialic AI Service", lifespan=lifespan)
app.include_router(health.router)
app.include_router(ai.router)
