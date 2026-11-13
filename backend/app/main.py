from fastapi import FastAPI

app = FastAPI(title="Job Tracker API", description="API for tracking job applications and statuses.", version="1.0.0")

@app.get("/api/health")
async def health_check():
    return {"status": "ok"}