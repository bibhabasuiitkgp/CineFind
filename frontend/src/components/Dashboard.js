import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './Dashboard.css';

const Dashboard = () => {
    const [activeNav, setActiveNav] = useState('home');
    const [selectedPlan, setSelectedPlan] = useState('monthly');
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

    const navigate = useNavigate();

    const scrollToSection = (sectionId) => {
        setActiveNav(sectionId);
        setIsMobileMenuOpen(false); // Close mobile menu when navigating
        document.getElementById(sectionId).scrollIntoView({
            behavior: 'smooth'
        });
    };

    const toggleMobileMenu = () => {
        setIsMobileMenuOpen(!isMobileMenuOpen);
    };

    const handleLogin = () => {
        navigate('/login');
    };

    return (
        <div className="dashboard">
            {/* Header */}
            <header className="header">
                <div className="container">
                    <div className="logo">
                        <h2>CineFind</h2>
                    </div>
                    <nav className={`nav ${isMobileMenuOpen ? 'nav-open' : ''}`}>
                        <ul>
                            <li>
                                <button
                                    className={activeNav === 'home' ? 'active' : ''}
                                    onClick={() => scrollToSection('home')}
                                >
                                    Home
                                </button>
                            </li>
                            <li>
                                <button
                                    className={activeNav === 'services' ? 'active' : ''}
                                    onClick={() => scrollToSection('services')}
                                >
                                    What We Deliver
                                </button>
                            </li>
                            <li>
                                <button
                                    className={activeNav === 'testimonials' ? 'active' : ''}
                                    onClick={() => scrollToSection('testimonials')}
                                >
                                    Testimonials
                                </button>
                            </li>
                            <li>
                                <button
                                    className={activeNav === 'subscription' ? 'active' : ''}
                                    onClick={() => scrollToSection('subscription')}
                                >
                                    Subscribe
                                </button>
                            </li>
                            <li>
                                <button
                                    className={activeNav === 'contact' ? 'active' : ''}
                                    onClick={() => scrollToSection('contact')}
                                >
                                    Contact
                                </button>
                            </li>
                        </ul>
                    </nav>
                    <div className="header-actions">
                        <button className="login-btn" onClick={handleLogin}>
                            Login
                        </button>
                        <div
                            className={`hamburger ${isMobileMenuOpen ? 'hamburger-open' : ''}`}
                            onClick={toggleMobileMenu}
                        >
                            <span></span>
                            <span></span>
                            <span></span>
                        </div>
                    </div>
                </div>
            </header>

            {/* Hero Section */}
            <section id="home" className="hero">
                <div className="container">
                    <div className="hero-content">
                        <h1>Find Movies Through Memory</h1>
                        <p>Can't remember the movie name? Describe the plot, characters, or any details you remember. Our AI-powered semantic search will help you find exactly what you're looking for.</p>
                        <div className="search-demo">
                            <input
                                type="text"
                                placeholder="Describe the movie: 'A boy wizard with glasses goes to magic school...'"
                                className="search-input"
                            />
                            <button className="search-btn">Search Movies</button>
                        </div>
                    </div>
                </div>
            </section>

            {/* What We Deliver */}
            <section id="services" className="services">
                <div className="container">
                    <h2>What We Deliver</h2>
                    <div className="services-grid">
                        <div className="service-card">
                            <div className="service-icon">🧠</div>
                            <h3>Semantic Search</h3>
                            <p>Advanced AI understands context and meaning, not just keywords. Describe scenes, emotions, or character traits.</p>
                        </div>
                        <div className="service-card">
                            <div className="service-icon">🎬</div>
                            <h3>Vast Movie Database</h3>
                            <p>Access to millions of movies from classics to latest releases across all genres and languages.</p>
                        </div>
                        <div className="service-card">
                            <div className="service-icon">⚡</div>
                            <h3>Instant Results</h3>
                            <p>Get relevant movie suggestions in seconds based on your description, no matter how vague.</p>
                        </div>
                        <div className="service-card">
                            <div className="service-icon">🎯</div>
                            <h3>Personalized Recommendations</h3>
                            <p>Learn from your searches and preferences to provide increasingly accurate suggestions.</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* Testimonials */}
            <section id="testimonials" className="testimonials">
                <div className="container">
                    <h2>What Our Users Say</h2>
                    <div className="testimonials-grid">
                        <div className="testimonial-card">
                            <p>"I could only remember a scene with a red balloon and a clown. CineFind found 'IT' immediately!"</p>
                            <div className="testimonial-author">
                                <strong>Sarah J.</strong>
                                <span>Movie Enthusiast</span>
                            </div>
                        </div>
                        <div className="testimonial-card">
                            <p>"Described a movie about dreams within dreams, got 'Inception' as the first result. Amazing!"</p>
                            <div className="testimonial-author">
                                <strong>Mike R.</strong>
                                <span>Film Student</span>
                            </div>
                        </div>
                        <div className="testimonial-card">
                            <p>"Perfect for when you remember the plot but not the title. Saved me hours of searching!"</p>
                            <div className="testimonial-author">
                                <strong>Emma L.</strong>
                                <span>Casual Viewer</span>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Subscription Plans */}
            <section id="subscription" className="subscription">
                <div className="container">
                    <h2>Choose Your Plan</h2>
                    <div className="plan-toggle">
                        <button
                            className={selectedPlan === 'monthly' ? 'active' : ''}
                            onClick={() => setSelectedPlan('monthly')}
                        >
                            Monthly
                        </button>
                        <button
                            className={selectedPlan === 'yearly' ? 'active' : ''}
                            onClick={() => setSelectedPlan('yearly')}
                        >
                            Yearly
                        </button>
                    </div>
                    <div className="plans-grid">
                        <div className="plan-card">
                            <h3>Basic</h3>
                            <div className="price">
                                <span className="currency">$</span>
                                <span className="amount">{selectedPlan === 'monthly' ? '9.99' : '99.99'}</span>
                                <span className="period">/{selectedPlan === 'monthly' ? 'month' : 'year'}</span>
                            </div>
                            <ul className="features">
                                <li>100 searches per month</li>
                                <li>Basic movie database</li>
                                <li>Email support</li>
                            </ul>
                            <button className="plan-btn">Get Started</button>
                        </div>
                        <div className="plan-card featured">
                            <div className="badge">Most Popular</div>
                            <h3>Pro</h3>
                            <div className="price">
                                <span className="currency">$</span>
                                <span className="amount">{selectedPlan === 'monthly' ? '19.99' : '199.99'}</span>
                                <span className="period">/{selectedPlan === 'monthly' ? 'month' : 'year'}</span>
                            </div>
                            <ul className="features">
                                <li>Unlimited searches</li>
                                <li>Complete movie database</li>
                                <li>Advanced filters</li>
                                <li>Priority support</li>
                            </ul>
                            <button className="plan-btn">Get Started</button>
                        </div>
                        <div className="plan-card">
                            <h3>Team</h3>
                            <div className="price">
                                <span className="currency">$</span>
                                <span className="amount">{selectedPlan === 'monthly' ? '49.99' : '499.99'}</span>
                                <span className="period">/{selectedPlan === 'monthly' ? 'month' : 'year'}</span>
                            </div>
                            <ul className="features">
                                <li>Everything in Pro</li>
                                <li>Up to 10 team members</li>
                                <li>Shared watchlists</li>
                                <li>Analytics dashboard</li>
                                <li>24/7 support</li>
                            </ul>
                            <button className="plan-btn">Get Started</button>
                        </div>
                    </div>
                </div>
            </section>

            {/* Footer */}
            <footer id="contact" className="footer">
                <div className="container">
                    <div className="footer-content">
                        <div className="footer-section">
                            <h3>CineFind</h3>
                            <p>Revolutionizing movie discovery through intelligent search.</p>
                        </div>
                        <div className="footer-section">
                            <h4>Quick Links</h4>
                            <ul>
                                <li><a href="#home">Home</a></li>
                                <li><a href="#services">Services</a></li>
                                <li><a href="#subscription">Pricing</a></li>
                            </ul>
                        </div>
                        <div className="footer-section">
                            <h4>Support</h4>
                            <ul>
                                <li><a href="#">Help Center</a></li>
                                <li><a href="#">Privacy Policy</a></li>
                                <li><a href="#">Terms of Service</a></li>
                            </ul>
                        </div>
                        <div className="footer-section">
                            <h4>Contact Us</h4>
                            <p>Email: support@cinefind.com</p>
                            <p>Phone: +1 (555) 123-4567</p>
                            <div className="social-links">
                                <a href="#">Facebook</a>
                                <a href="#">Twitter</a>
                                <a href="#">Instagram</a>
                            </div>
                        </div>
                    </div>
                    <div className="footer-bottom">
                        <p>&copy; 2024 CineFind. All rights reserved.</p>
                    </div>
                </div>
            </footer>
        </div>
    );
};

export default Dashboard;
