from fastapi import APIRouter, HTTPException, status, Depends, Query
from pymongo import MongoClient
from typing import List, Optional
import numpy as np
from sklearn.metrics.pairwise import cosine_similarity
from langchain_google_genai import GoogleGenerativeAIEmbeddings
import google.generativeai as genai
from dotenv import load_dotenv
import os
load_dotenv()

from schemas.movies import MovieResponse, MovieSearchResult
from routes.login import get_current_user

# Configuration
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
genai.configure(api_key=GEMINI_API_KEY)

# MongoDB connection
MONGO_URL = os.getenv("MONGO_URL")
client = MongoClient(MONGO_URL)
db = client.CineFind
movies_collection = db.movies

# Initialize embeddings
embeddings = GoogleGenerativeAIEmbeddings(
    model="models/embedding-001", google_api_key=GEMINI_API_KEY
)

router = APIRouter(prefix="/api", tags=["Search"])


def generate_search_embedding(query: str) -> List[float]:
    """Generate embedding for search query"""
    try:
        embedding = embeddings.embed_query(query)
        return embedding
    except Exception as e:
        print(f"Embedding error: {e}")
        return [0.0] * 768


def calculate_similarity(
    query_embedding: List[float], movie_embeddings: List[List[float]]
) -> List[float]:
    """Calculate cosine similarity between query and movie embeddings"""
    try:
        query_array = np.array(query_embedding).reshape(1, -1)
        movie_arrays = np.array(movie_embeddings)
        similarities = cosine_similarity(query_array, movie_arrays)[0]
        return similarities.tolist()
    except Exception as e:
        print(f"Similarity calculation error: {e}")
        return [0.0] * len(movie_embeddings)


@router.get("/movies", response_model=MovieSearchResult)
async def get_movies(
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    current_user: dict = Depends(get_current_user),
):
    """Get all movies with pagination"""
    try:
        total_count = movies_collection.count_documents({})

        movies_cursor = (
            movies_collection.find({}).skip(skip).limit(limit).sort("created_at", -1)
        )
        movies = list(movies_cursor)

        movie_responses = []
        for movie in movies:
            movie_responses.append(
                MovieResponse(
                    id=str(movie["_id"]),
                    movie_name=movie["movie_name"],
                    duration=movie.get("duration"),
                    cast=movie.get("cast", []),
                    directors=movie.get("directors", []),
                    plot=movie.get("plot"),
                    awards=movie.get("awards"),
                    genre=movie.get("genre", []),
                    release_year=movie.get("release_year"),
                    rating=movie.get("rating"),
                    short_info=movie.get("short_info"),
                    image_base64=movie["image_base64"],
                    created_at=movie["created_at"],
                    updated_at=movie["updated_at"],
                )
            )

        return MovieSearchResult(movies=movie_responses, total_count=total_count)

    except Exception as e:
        print(f"Movies fetch error: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error fetching movies: {str(e)}",
        )


@router.post("/search-movies", response_model=MovieSearchResult)
async def search_movies(query: dict, current_user: dict = Depends(get_current_user)):
    """Search movies using semantic similarity"""
    try:
        search_query = query.get("query", "").strip()

        if not search_query:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Search query is required",
            )

        # Generate embedding for search query
        print(f"Generating embedding for query: {search_query}")
        query_embedding = generate_search_embedding(search_query)

        # Get all movies with embeddings
        movies_cursor = movies_collection.find({"embedding": {"$exists": True}})
        movies = list(movies_cursor)

        if not movies:
            return MovieSearchResult(movies=[], total_count=0)

        # Extract embeddings and calculate similarities
        movie_embeddings = []
        movie_data = []

        for movie in movies:
            if "embedding" in movie and movie["embedding"]:
                movie_embeddings.append(movie["embedding"])
                movie_data.append(movie)

        if not movie_embeddings:
            return MovieSearchResult(movies=[], total_count=0)

        print(f"Calculating similarity for {len(movie_embeddings)} movies")
        similarities = calculate_similarity(query_embedding, movie_embeddings)

        # Combine movies with their similarity scores
        movie_similarity_pairs = list(zip(movie_data, similarities))

        # Sort by similarity score (descending) and get top 10
        movie_similarity_pairs.sort(key=lambda x: x[1], reverse=True)
        top_movies = movie_similarity_pairs[:10]

        # Convert to response format
        movie_responses = []
        for movie, similarity_score in top_movies:
            if similarity_score > 0.1:  # Only include movies with reasonable similarity
                movie_responses.append(
                    MovieResponse(
                        id=str(movie["_id"]),
                        movie_name=movie["movie_name"],
                        duration=movie.get("duration"),
                        cast=movie.get("cast", []),
                        directors=movie.get("directors", []),
                        plot=movie.get("plot"),
                        awards=movie.get("awards"),
                        genre=movie.get("genre", []),
                        release_year=movie.get("release_year"),
                        rating=movie.get("rating"),
                        short_info=movie.get("short_info"),
                        image_base64=movie["image_base64"],
                        created_at=movie["created_at"],
                        updated_at=movie["updated_at"],
                    )
                )

        return MovieSearchResult(
            movies=movie_responses[:3],  # Return top 3 results
            total_count=len(movie_responses),
        )

    except Exception as e:
        print(f"Search error: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error searching movies: {str(e)}",
        )


@router.get("/movie/{movie_id}", response_model=MovieResponse)
async def get_movie_details(
    movie_id: str, current_user: dict = Depends(get_current_user)
):
    """Get detailed information about a specific movie"""
    try:
        from bson import ObjectId

        movie = movies_collection.find_one({"_id": ObjectId(movie_id)})

        if not movie:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Movie not found"
            )

        return MovieResponse(
            id=str(movie["_id"]),
            movie_name=movie["movie_name"],
            duration=movie.get("duration"),
            cast=movie.get("cast", []),
            directors=movie.get("directors", []),
            plot=movie.get("plot"),
            awards=movie.get("awards"),
            genre=movie.get("genre", []),
            release_year=movie.get("release_year"),
            rating=movie.get("rating"),
            short_info=movie.get("short_info"),
            image_base64=movie["image_base64"],
            created_at=movie["created_at"],
            updated_at=movie["updated_at"],
        )

    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error fetching movie details: {str(e)}",
        )
