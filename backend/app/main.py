from fastapi import FastAPI

from app.routers import days, history, tasks

app = FastAPI(title="Job Tracker API", description="API for tracking job applications and statuses.", version="1.0.0")
app.include_router(days.router)
app.include_router(history.router)
app.include_router(tasks.router)


@app.get("/api/health")
async def health_check():
    return {"status": "ok"}


