# CineFind

CineFind is a modern, AI-powered movie search and streaming platform inspired by Netflix and Amazon Prime. Users can discover movies by describing plots, characters, or scenes, even if they can't recall the movie name. The platform leverages semantic similarity search using embeddings and provides a professional, responsive user experience.

## Features

- **Semantic Movie Search:** Find movies by describing plot, characters, or scenes using advanced AI embeddings and cosine similarity.
- **User Authentication:** Secure login and registration with JWT-based authentication.
- **Profile Page:** Personalized dashboard showing all movies and enabling semantic search.
- **Admin Panel:** Upload new movies with poster images, automatic web scraping for details (cast, directors, plot, awards), and embedding generation.
- **Responsive Design:** Professional, streaming-service-like UI for all devices.
- **Subscription Plans:** Multiple subscription options for users.
- **Testimonials & Contact:** User feedback and support information.

## Tech Stack

- **Frontend:** React, CSS (Netflix-like theme), React Router
- **Backend:** FastAPI, MongoDB (Atlas), Pydantic, JWT, LangChain, Gemini API, Serper API
- **AI/ML:** Google Gemini for LLM and embeddings, Serper for web search, scikit-learn for similarity

## Setup Instructions

### Prerequisites

- Node.js & npm
- Python 3.9+
- MongoDB Atlas account
- Gemini API key (Google AI Studio)
- Serper API key (serper.dev)

### Backend Setup

1. Clone the repository and navigate to the backend folder.
2. Install dependencies:
   ```bash
   pip install fastapi uvicorn pymongo python-jose[cryptography] passlib[bcrypt] python-multipart scikit-learn numpy google-generativeai langchain-google-genai langchain-community google-search-results
   ```
3. Set your MongoDB, Gemini, and Serper API keys in the relevant files.
4. Run the backend server:
   ```bash
   python app.py
   ```
   The API will be available at `http://localhost:8000`.

### Frontend Setup

1. Navigate to the frontend folder.
2. Install dependencies:
   ```bash
   npm install
   npm install react-router-dom
   ```
3. Start the frontend:
   ```bash
   npm start
   ```
   The app will run at `http://localhost:3000`.

## Usage

- **User:** Register or login, then access your profile to browse or search for movies using semantic descriptions.
- **Admin:** Access `/admin` route to upload new movies, which will be enriched with details and embeddings automatically.
- **Search:** Describe any aspect of a movie (plot, character, scene) and CineFind will show the top matches.
