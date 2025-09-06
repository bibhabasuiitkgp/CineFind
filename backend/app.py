from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routes.login import router as auth_router
from routes.upload import router as upload_router
from routes.search import router as search_router

app = FastAPI(title="CineFind API", version="1.0.0")

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],  # React app URL
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(auth_router)
app.include_router(upload_router)
app.include_router(search_router)


@app.get("/")
async def root():
    return {"message": "Welcome to CineFind API"}


@app.get("/health")
async def health_check():
    return {"status": "healthy"}


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("app:app", host="0.0.0.0", port=8000, reload=True)
