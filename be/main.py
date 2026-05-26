from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from utils.redis_client import redis_client
from database import engine, Base
from routers import auth, users
app = FastAPI()
@app.on_event("startup")
def startup():
    Base.metadata.create_all(bind=engine)



app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],   # Cho phép cụ thể cổng của Vite React
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(users.router)


@app.get("/redis-test")
def test():
    redis_client.set("test", "ok")
    return redis_client.get("test")

@app.get("/ping", tags=["Health"])
def ping():
    """Kiểm tra server hoạt động – không cần auth"""
    return {"status": "ok", "message": "pong"}
