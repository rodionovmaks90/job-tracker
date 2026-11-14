from fastapi import FastAPI

from app.routers import days

app = FastAPI(title="Job Tracker API", description="API for tracking job applications and statuses.", version="1.0.0")
app.include_router(days.router)


@app.get("/api/health")
async def health_check():
    return {"status": "ok"}


