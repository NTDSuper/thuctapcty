from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import logging
from utils.redis_client import redis_client
from database import engine, Base
from routers import auth, users
from core.logging_config import *


app = FastAPI()
@app.on_event("startup")
def startup():
    Base.metadata.create_all(bind=engine)

logger = logging.getLogger(__name__)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

logger.info("CORS middleware configured")

app.include_router(auth.router)
logger.info("Auth router loaded")

app.include_router(users.router)
logger.info("Users router loaded")


@app.get("/redis-test")
def test():
    logger.info("Redis test")

    try:
        redis_client.set("test", "ok")
        value = redis_client.get("test")

        logger.info("Redis set/get successful")

        return value

    except Exception as e:
        logger.exception("Redis test failed")
        return {"error": "Redis failed"}

@app.get("/ping", tags=["Health"])
def ping():
    """Kiểm tra server hoạt động – không cần auth"""
    logger.info("Ping endpoint called")

    return {"status": "ok", "message": "pong"}


print(">>> PRINT WORKS")
logger.error(">>> LOGGER WORKS")
