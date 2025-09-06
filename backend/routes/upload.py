from fastapi import APIRouter, HTTPException, status, Depends
from pymongo import MongoClient
from datetime import datetime
from typing import List
import os
import json
import requests
import google.generativeai as genai
from langchain_google_genai import GoogleGenerativeAIEmbeddings
from langchain.tools import Tool
from langchain_community.utilities import SerpAPIWrapper
import base64
import re
from dotenv import load_dotenv
load_dotenv()

from schemas.movies import MovieUpload, MovieResponse, MovieSearchResult
from routes.login import get_current_user

# Configuration
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
SERP_API_KEY =  os.getenv("SERP_API_KEY")

# Configure Gemini
genai.configure(api_key=GEMINI_API_KEY)

# MongoDB connection
MONGO_URL = os.getenv("MONGO_URL")
client = MongoClient(MONGO_URL)
db = client.CineFind
movies_collection = db.movies

# Initialize tools
embeddings = GoogleGenerativeAIEmbeddings(
    model="models/embedding-001", google_api_key=GEMINI_API_KEY
)
search = SerpAPIWrapper(serpapi_api_key=SERP_API_KEY)

router = APIRouter(prefix="/admin", tags=["Admin"])


def search_movie_info(movie_name: str) -> str:
    """Search for movie information using Serper API"""
    try:
        query = f"{movie_name} movie cast director plot awards duration genre release year rating"
        results = search.run(query)
        return results[:2000]  # Limit to prevent token overflow
    except Exception as e:
        print(f"Search error: {e}")
        return f"Movie: {movie_name}"


def generate_movie_details(movie_name: str, search_results: str) -> dict:
    """Use Gemini to extract structured movie information"""
    try:
        model = genai.GenerativeModel("gemini-2.5-flash")

        prompt = f"""
        Extract detailed information about the movie "{movie_name}" from the following search results:
        
        {search_results}
        
        Please provide the information in the following JSON format:
        {{
            "duration": "runtime in minutes or format like '2h 30m'",
            "cast": ["actor1", "actor2", "actor3", "actor4", "actor5"],
            "directors": ["director1", "director2"],
            "plot": "detailed plot summary",
            "awards": "major awards and nominations",
            "genre": ["genre1", "genre2", "genre3"],
            "release_year": year as integer,
            "rating": "IMDb rating or review score",
            "short_info": "brief 2-3 sentence description of the movie"
        }}
        
        If any information is not available, use null for strings, [] for arrays, and null for numbers.
        Make sure the response is valid JSON.
        """

        response = model.generate_content(prompt)

        # Extract JSON from response
        json_match = re.search(r"\{.*\}", response.text, re.DOTALL)
        if json_match:
            json_str = json_match.group(0)
            return json.loads(json_str)
        else:
            raise Exception("No valid JSON found in response")

    except Exception as e:
        print(f"Gemini error: {e}")
        # Return default structure if API fails
        return {
            "duration": None,
            "cast": [],
            "directors": [],
            "plot": f"Information about {movie_name} will be updated soon.",
            "awards": None,
            "genre": [],
            "release_year": None,
            "rating": None,
            "short_info": f"{movie_name} - Movie details to be updated.",
        }


def generate_movie_embedding(movie_data: dict) -> List[float]:
    """Generate embeddings for movie data"""
    try:
        # Combine all text data for embedding
        text_data = f"""
        Movie: {movie_data.get('movie_name', '')}
        Plot: {movie_data.get('plot', '')}
        Cast: {', '.join(movie_data.get('cast', []))}
        Directors: {', '.join(movie_data.get('directors', []))}
        Genre: {', '.join(movie_data.get('genre', []))}
        Awards: {movie_data.get('awards', '')}
        Short Info: {movie_data.get('short_info', '')}
        """

        # Generate embedding
        embedding = embeddings.embed_query(text_data)
        return embedding

    except Exception as e:
        print(f"Embedding error: {e}")
        # Return zero vector if embedding fails
        return [0.0] * 768


def validate_base64_image(base64_string: str) -> bool:
    """Validate if string is a valid base64 encoded image"""
    try:
        if "," in base64_string:
            base64_string = base64_string.split(",")[1]
        base64.b64decode(base64_string)
        return True
    except:
        return False


@router.post("/upload-movie", response_model=MovieResponse)
async def upload_movie(
    movie_data: MovieUpload, current_user: dict = Depends(get_current_user)
):
    """Upload a new movie with automatic information extraction"""

    # Validate image
    if not validate_base64_image(movie_data.image_base64):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid base64 image format",
        )

    # Check if movie already exists
    existing_movie = movies_collection.find_one(
        {"movie_name": {"$regex": f"^{movie_data.movie_name}$", "$options": "i"}}
    )
    if existing_movie:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="Movie already exists"
        )

    try:
        # Step 1: Search for movie information
        print(f"Searching for information about: {movie_data.movie_name}")
        search_results = search_movie_info(movie_data.movie_name)

        # Step 2: Extract structured information using Gemini
        print("Extracting movie details...")
        movie_details = generate_movie_details(movie_data.movie_name, search_results)

        # Step 3: Prepare complete movie data
        complete_movie_data = {
            "movie_name": movie_data.movie_name,
            "image_base64": movie_data.image_base64,
            **movie_details,
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow(),
        }

        # Step 4: Generate embeddings
        print("Generating embeddings...")
        embedding = generate_movie_embedding(complete_movie_data)
        complete_movie_data["embedding"] = embedding

        # Step 5: Save to MongoDB
        result = movies_collection.insert_one(complete_movie_data)

        # Step 6: Return response
        saved_movie = movies_collection.find_one({"_id": result.inserted_id})

        return MovieResponse(
            id=str(saved_movie["_id"]),
            movie_name=saved_movie["movie_name"],
            duration=saved_movie.get("duration"),
            cast=saved_movie.get("cast", []),
            directors=saved_movie.get("directors", []),
            plot=saved_movie.get("plot"),
            awards=saved_movie.get("awards"),
            genre=saved_movie.get("genre", []),
            release_year=saved_movie.get("release_year"),
            rating=saved_movie.get("rating"),
            short_info=saved_movie.get("short_info"),
            image_base64=saved_movie["image_base64"],
            created_at=saved_movie["created_at"],
            updated_at=saved_movie["updated_at"],
        )

    except Exception as e:
        print(f"Upload error: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error processing movie: {str(e)}",
        )


@router.get("/movies", response_model=MovieSearchResult)
async def get_all_movies(
    skip: int = 0, limit: int = 20, current_user: dict = Depends(get_current_user)
):
    """Get all movies with pagination"""

    try:
        # Get total count
        total_count = movies_collection.count_documents({})

        # Get movies with pagination
        movies_cursor = (
            movies_collection.find({}).skip(skip).limit(limit).sort("created_at", -1)
        )
        movies = list(movies_cursor)

        # Convert to response format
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
        print(f"Fetch error: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error fetching movies: {str(e)}",
        )


@router.delete("/movies/{movie_id}")
async def delete_movie(movie_id: str, current_user: dict = Depends(get_current_user)):
    """Delete a movie by ID"""

    try:
        from bson import ObjectId

        result = movies_collection.delete_one({"_id": ObjectId(movie_id)})

        if result.deleted_count == 0:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Movie not found"
            )

        return {"message": "Movie deleted successfully"}

    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error deleting movie: {str(e)}",
        )
