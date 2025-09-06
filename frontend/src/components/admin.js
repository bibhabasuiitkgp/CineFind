import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './admin.css';

const Admin = () => {
    const [movies, setMovies] = useState([]);
    const [loading, setLoading] = useState(false);
    const [uploadLoading, setUploadLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [formData, setFormData] = useState({
        movie_name: '',
        image_base64: ''
    });
    const [imagePreview, setImagePreview] = useState(null);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalCount, setTotalCount] = useState(0);
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [user, setUser] = useState(null);
    const moviesPerPage = 12;

    const navigate = useNavigate();

    useEffect(() => {
        checkAuthentication();
    }, []);

    useEffect(() => {
        if (isAuthenticated) {
            fetchMovies();
        }
    }, [currentPage, isAuthenticated]);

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
            setIsAuthenticated(true);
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
        navigate('/login');
    };

    const fetchMovies = async () => {
        setLoading(true);
        try {
            const skip = (currentPage - 1) * moviesPerPage;
            const response = await fetch(
                `http://localhost:8000/admin/movies?skip=${skip}&limit=${moviesPerPage}`,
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
                // Token expired or invalid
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

    const handleImageUpload = (e) => {
        const file = e.target.files[0];
        if (file) {
            if (file.size > 5 * 1024 * 1024) { // 5MB limit
                setError('Image size should be less than 5MB');
                return;
            }

            const reader = new FileReader();
            reader.onload = (event) => {
                const base64String = event.target.result;
                setFormData({
                    ...formData,
                    image_base64: base64String
                });
                setImagePreview(base64String);
            };
            reader.readAsDataURL(file);
        }
    };

    const handleInputChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
        setError('');
        setSuccess('');
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!formData.movie_name.trim()) {
            setError('Movie name is required');
            return;
        }

        if (!formData.image_base64) {
            setError('Movie poster is required');
            return;
        }

        setUploadLoading(true);
        setError('');
        setSuccess('');

        try {
            const response = await fetch('http://localhost:8000/admin/upload-movie', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${getAuthToken()}`,
                },
                body: JSON.stringify(formData),
            });

            const data = await response.json();

            if (response.ok) {
                setSuccess('Movie uploaded successfully!');
                setFormData({ movie_name: '', image_base64: '' });
                setImagePreview(null);
                fetchMovies(); // Refresh the movie list

                // Clear form
                document.getElementById('imageInput').value = '';
            } else if (response.status === 401) {
                // Token expired or invalid
                handleLogout();
            } else {
                setError(data.detail || 'Error uploading movie');
            }
        } catch (error) {
            setError('Network error. Please try again.');
            console.error('Upload error:', error);
        } finally {
            setUploadLoading(false);
        }
    };

    const handleDeleteMovie = async (movieId) => {
        if (!window.confirm('Are you sure you want to delete this movie?')) {
            return;
        }

        try {
            const response = await fetch(`http://localhost:8000/admin/movies/${movieId}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${getAuthToken()}`,
                },
            });

            if (response.ok) {
                setSuccess('Movie deleted successfully!');
                fetchMovies();
            } else if (response.status === 401) {
                // Token expired or invalid
                handleLogout();
            } else {
                const data = await response.json();
                setError(data.detail || 'Error deleting movie');
            }
        } catch (error) {
            setError('Network error. Please try again.');
            console.error('Delete error:', error);
        }
    };

    // Show loading screen while checking authentication
    if (!isAuthenticated) {
        return (
            <div className="admin-container">
                <div className="loading">Checking authentication...</div>
            </div>
        );
    }

    const totalPages = Math.ceil(totalCount / moviesPerPage);

    return (
        <div className="admin-container">
            <div className="admin-header">
                <div className="admin-header-content">
                    <div>
                        <h1>Movie Admin Panel</h1>
                        <p>Upload and manage movies in the CineFind database</p>
                    </div>
                    <div className="admin-user-info">
                        <span>Welcome, {user?.full_name}</span>
                        <button className="logout-btn" onClick={handleLogout}>
                            Logout
                        </button>
                    </div>
                </div>
            </div>

            {/* Upload Form */}
            <div className="upload-section">
                <h2>Upload New Movie</h2>
                <form onSubmit={handleSubmit} className="upload-form">
                    {error && <div className="error-message">{error}</div>}
                    {success && <div className="success-message">{success}</div>}

                    <div className="form-row">
                        <div className="form-group">
                            <label>Movie Name *</label>
                            <input
                                type="text"
                                name="movie_name"
                                value={formData.movie_name}
                                onChange={handleInputChange}
                                placeholder="Enter movie name"
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label>Movie Poster *</label>
                            <input
                                id="imageInput"
                                type="file"
                                accept="image/*"
                                onChange={handleImageUpload}
                                required
                            />
                        </div>
                    </div>

                    {imagePreview && (
                        <div className="image-preview">
                            <img src={imagePreview} alt="Preview" />
                        </div>
                    )}

                    <button
                        type="submit"
                        className="upload-btn"
                        disabled={uploadLoading}
                    >
                        {uploadLoading ? (
                            <span>
                                <span className="spinner"></span>
                                Processing... (This may take 30-60 seconds)
                            </span>
                        ) : 'Upload Movie'}
                    </button>
                </form>
            </div>

            {/* Movies Display */}
            <div className="movies-section">
                <div className="movies-header">
                    <h2>All Movies ({totalCount})</h2>
                </div>

                {loading ? (
                    <div className="loading">Loading movies...</div>
                ) : (
                    <>
                        <div className="movies-grid">
                            {movies.map((movie) => (
                                <div key={movie.id} className="movie-card">
                                    <div className="movie-poster">
                                        <img src={movie.image_base64} alt={movie.movie_name} />
                                        <div className="movie-overlay"></div>
                                        <div className="play-overlay"></div>
                                        {movie.rating && (
                                            <div className="quality-badge">HD</div>
                                        )}
                                    </div>

                                    <div className="movie-actions">
                                        <button
                                            className="delete-btn"
                                            onClick={() => handleDeleteMovie(movie.id)}
                                            title="Delete Movie"
                                        >
                                            🗑️ Delete
                                        </button>
                                    </div>

                                    <div className="movie-info">
                                        <h3>{movie.movie_name}</h3>

                                        <div className="movie-meta">
                                            {movie.release_year && (
                                                <span className="release-year">{movie.release_year}</span>
                                            )}
                                            {movie.duration && (
                                                <span className="duration">{movie.duration}</span>
                                            )}
                                            {movie.rating && (
                                                <span className="rating">⭐ {movie.rating}</span>
                                            )}
                                        </div>

                                        {movie.genre && movie.genre.length > 0 && (
                                            <div className="genre">
                                                {movie.genre.slice(0, 3).map((g, index) => (
                                                    <span key={index} className="genre-tag">{g}</span>
                                                ))}
                                                {movie.genre.length > 3 && (
                                                    <span className="genre-tag">+{movie.genre.length - 3}</span>
                                                )}
                                            </div>
                                        )}

                                        {movie.cast && movie.cast.length > 0 && (
                                            <p className="cast">
                                                {movie.cast.slice(0, 4).join(', ')}
                                                {movie.cast.length > 4 && '...'}
                                            </p>
                                        )}

                                        {movie.short_info && (
                                            <p className="short-info">{movie.short_info}</p>
                                        )}
                                    </div>
                                </div>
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
            </div>
        </div>
    );
};

export default Admin;
