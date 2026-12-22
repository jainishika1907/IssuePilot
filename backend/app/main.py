from fastapi import FastAPI

from backend.app.routes.issues import router as issues_router


app = FastAPI(
    title="IssuePilot API",
    description="An open-source issue discovery platform.",
    version="1.0.0"
)


app.include_router(issues_router)


@app.get("/")
def home():
    return {
        "message": "Welcome to IssuePilot!"
    }


