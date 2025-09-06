from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime


class MovieUpload(BaseModel):
    movie_name: str
    image_base64: str  # Base64 encoded image


class MovieDetails(BaseModel):
    movie_name: str
    duration: Optional[str] = None
    cast: List[str] = []
    directors: List[str] = []
    plot: Optional[str] = None
    awards: Optional[str] = None
    genre: List[str] = []
    release_year: Optional[int] = None
    rating: Optional[str] = None
    short_info: Optional[str] = None


class MovieResponse(BaseModel):
    id: str
    movie_name: str
    duration: Optional[str] = None
    cast: List[str] = []
    directors: List[str] = []
    plot: Optional[str] = None
    awards: Optional[str] = None
    genre: List[str] = []
    release_year: Optional[int] = None
    rating: Optional[str] = None
    short_info: Optional[str] = None
    image_base64: str
    created_at: datetime
    updated_at: datetime


class MovieSearchResult(BaseModel):
    movies: List[MovieResponse]
    total_count: int
