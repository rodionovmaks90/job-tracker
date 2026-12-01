from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

from app.errors import NotFoundError
from app.routers import days, history, tasks

app = FastAPI(title="Job Tracker API", description="API for tracking job applications and statuses.", version="1.0.0")
app.include_router(days.router)
app.include_router(history.router)
app.include_router(tasks.router)


@app.exception_handler(NotFoundError)
async def not_found_handler(request: Request, exc: NotFoundError) -> JSONResponse:
    return JSONResponse(status_code=404, content={"detail": exc.message})


@app.get("/api/health")
async def health_check():
    return {"status": "ok"}


