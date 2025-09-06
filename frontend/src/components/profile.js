import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './profile.css';

const Profile = () => {
    const [user, setUser] = useState(null);
    const [movies, setMovies] = useState([]);
    const [searchResults, setSearchResults] = useState([]);
    const [loading, setLoading] = useState(false);
    const [searchLoading, setSearchLoading] = useState(false);
    const [error, setError] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [totalCount, setTotalCount] = useState(0);
    const [activeTab, setActiveTab] = useState('browse');
    const [selectedMovie, setSelectedMovie] = useState(null);
    const [showMovieModal, setShowMovieModal] = useState(false);
    const moviesPerPage = 12;

    const navigate = useNavigate();

    useEffect(() => {
        checkAuthentication();
    }, []);

    useEffect(() => {
        if (user && activeTab === 'browse') {
            fetchMovies();
        }
    }, [currentPage, user, activeTab]);

    const checkAuthentication = () => {
        const token = localStorage.getItem('token');
        const userData = localStorage.getItem('user');

        if (!token || !userData) {
            navigate('/login');
            return;
        }

        try {
            const parsedUser = JSON.parse(userData);
            setUser(parsedUser);
        } catch (error) {
            console.error('Error parsing user data:', error);
            navigate('/login');
        }
    };

    const getAuthToken = () => {
        return localStorage.getItem('token');
    };

    const handleLogout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        navigate('/');
    };

    const fetchMovies = async () => {
        setLoading(true);
        try {
            const skip = (currentPage - 1) * moviesPerPage;
            const response = await fetch(
                `http://localhost:8000/api/movies?skip=${skip}&limit=${moviesPerPage}`,
                {
                    headers: {
                        'Authorization': `Bearer ${getAuthToken()}`,
                    },
                }
            );

            const data = await response.json();

            if (response.ok) {
                setMovies(data.movies);
                setTotalCount(data.total_count);
            } else if (response.status === 401) {
                handleLogout();
            } else {
                setError(data.detail || 'Error fetching movies');
            }
        } catch (error) {
            setError('Network error. Please try again.');
            console.error('Fetch error:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleSearch = async (e) => {
        e.preventDefault();

        if (!searchQuery.trim()) {
            setError('Please enter a search query');
            return;
        }

        setSearchLoading(true);
        setError('');

        try {
            const response = await fetch('http://localhost:8000/api/search-movies', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${getAuthToken()}`,
                },
                body: JSON.stringify({ query: searchQuery }),
            });

            const data = await response.json();

            if (response.ok) {
                setSearchResults(data.movies);
                setActiveTab('search');
            } else if (response.status === 401) {
                handleLogout();
            } else {
                setError(data.detail || 'Error searching movies');
            }
        } catch (error) {
            setError('Network error. Please try again.');
            console.error('Search error:', error);
        } finally {
            setSearchLoading(false);
        }
    };

    const openMovieModal = (movie) => {
        setSelectedMovie(movie);
        setShowMovieModal(true);
    };

    const closeMovieModal = () => {
        setSelectedMovie(null);
        setShowMovieModal(false);
    };

    const MovieCard = ({ movie }) => (
        <div className="movie-card" onClick={() => openMovieModal(movie)}>
            <div className="movie-poster">
                <img src={movie.image_base64} alt={movie.movie_name} />
                <div className="movie-overlay">
                    <div className="play-button">▶</div>
                </div>
            </div>
            <div className="movie-info">
                <h3>{movie.movie_name}</h3>
                <div className="movie-meta">
                    {movie.release_year && <span className="year">{movie.release_year}</span>}
                    {movie.rating && <span className="rating">⭐ {movie.rating}</span>}
                </div>
                {movie.genre && movie.genre.length > 0 && (
                    <div className="genres">
                        {movie.genre.slice(0, 2).map((genre, index) => (
                            <span key={index} className="genre-tag">{genre}</span>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );

    if (!user) {
        return (
            <div className="profile-container">
                <div className="loading">Loading...</div>
            </div>
        );
    }

    const totalPages = Math.ceil(totalCount / moviesPerPage);

    return (
        <div className="profile-container">
            {/* Header */}
            <header className="profile-header">
                <div className="header-content">
                    <div className="logo" onClick={() => navigate('/')}>
                        <h2>CineFind</h2>
                    </div>
                    <div className="user-info">
                        <div className="user-details">
                            <span className="user-name">Welcome, {user.full_name}</span>
                            <span className="user-email">{user.email}</span>
                        </div>
                        <div className="user-avatar">
                            {user.full_name?.charAt(0).toUpperCase()}
                        </div>
                        <button className="logout-btn" onClick={handleLogout}>
                            Logout
                        </button>
                    </div>
                </div>
            </header>

            {/* Search Section */}
            <div className="search-section">
                <div className="search-container">
                    <h1>Discover Movies Through Memory</h1>
                    <p>Describe any movie details you remember - plot, characters, scenes, or themes</p>

                    <form onSubmit={handleSearch} className="search-form">
                        <div className="search-input-container">
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="e.g., 'A movie about a boy wizard who goes to a magical school...'"
                                className="search-input"
                                disabled={searchLoading}
                            />
                            <button
                                type="submit"
                                className="search-btn"
                                disabled={searchLoading || !searchQuery.trim()}
                            >
                                {searchLoading ? 'Searching...' : 'Find Movies'}
                            </button>
                        </div>
                    </form>

                    {error && <div className="error-message">{error}</div>}
                </div>
            </div>

            {/* Navigation Tabs */}
            <div className="nav-tabs">
                <button
                    className={activeTab === 'browse' ? 'active' : ''}
                    onClick={() => {
                        setActiveTab('browse');
                        setCurrentPage(1);
                    }}
                >
                    Browse All Movies ({totalCount})
                </button>
                <button
                    className={activeTab === 'search' ? 'active' : ''}
                    onClick={() => setActiveTab('search')}
                    disabled={searchResults.length === 0}
                >
                    Search Results ({searchResults.length})
                </button>
            </div>

            {/* Movies Content */}
            <div className="movies-content">
                {activeTab === 'browse' && (
                    <>
                        {loading ? (
                            <div className="loading">Loading movies...</div>
                        ) : (
                            <>
                                <div className="movies-grid">
                                    {movies.map((movie) => (
                                        <MovieCard key={movie.id} movie={movie} />
                                    ))}
                                </div>

                                {/* Pagination */}
                                {totalPages > 1 && (
                                    <div className="pagination">
                                        <button
                                            onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                                            disabled={currentPage === 1}
                                        >
                                            Previous
                                        </button>
                                        <span>Page {currentPage} of {totalPages}</span>
                                        <button
                                            onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                                            disabled={currentPage === totalPages}
                                        >
                                            Next
                                        </button>
                                    </div>
                                )}
                            </>
                        )}
                    </>
                )}

                {activeTab === 'search' && (
                    <div className="search-results">
                        {searchResults.length > 0 ? (
                            <>
                                <div className="results-header">
                                    <h3>Top Matches for "{searchQuery}"</h3>
                                </div>
                                <div className="movies-grid">
                                    {searchResults.map((movie) => (
                                        <MovieCard key={movie.id} movie={movie} />
                                    ))}
                                </div>
                            </>
                        ) : (
                            <div className="no-results">
                                <h3>No search results yet</h3>
                                <p>Use the search above to find movies based on your description</p>
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Movie Details Modal */}
            {showMovieModal && selectedMovie && (
                <div className="modal-overlay" onClick={closeMovieModal}>
                    <div className="movie-modal" onClick={(e) => e.stopPropagation()}>
                        <button className="close-btn" onClick={closeMovieModal}>×</button>

                        <div className="modal-content">
                            <div className="modal-poster">
                                <img src={selectedMovie.image_base64} alt={selectedMovie.movie_name} />
                            </div>

                            <div className="modal-details">
                                <h2>{selectedMovie.movie_name}</h2>

                                <div className="movie-stats">
                                    {selectedMovie.release_year && <span>{selectedMovie.release_year}</span>}
                                    {selectedMovie.duration && <span>{selectedMovie.duration}</span>}
                                    {selectedMovie.rating && <span>⭐ {selectedMovie.rating}</span>}
                                </div>

                                {selectedMovie.genre && selectedMovie.genre.length > 0 && (
                                    <div className="modal-genres">
                                        {selectedMovie.genre.map((genre, index) => (
                                            <span key={index} className="genre-tag">{genre}</span>
                                        ))}
                                    </div>
                                )}

                                {selectedMovie.plot && (
                                    <div className="plot-section">
                                        <h4>Plot</h4>
                                        <p>{selectedMovie.plot}</p>
                                    </div>
                                )}

                                {selectedMovie.cast && selectedMovie.cast.length > 0 && (
                                    <div className="cast-section">
                                        <h4>Cast</h4>
                                        <p>{selectedMovie.cast.join(', ')}</p>
                                    </div>
                                )}

                                {selectedMovie.directors && selectedMovie.directors.length > 0 && (
                                    <div className="directors-section">
                                        <h4>Directors</h4>
                                        <p>{selectedMovie.directors.join(', ')}</p>
                                    </div>
                                )}

                                {selectedMovie.awards && (
                                    <div className="awards-section">
                                        <h4>Awards</h4>
                                        <p>{selectedMovie.awards}</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Profile;
