import { useState } from "react";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "../components/firebase";
import { useNavigate, Link } from "react-router-dom";
import { FiMail, FiLock, FiEye, FiEyeOff, FiAlertCircle, FiLogIn, FiArrowRight, FiHome } from "react-icons/fi";
import { FcGoogle } from "react-icons/fc";
import { FaGithub } from "react-icons/fa";
import "./Login.css";

export default function Login() {
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    rememberMe: false
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const navigate = useNavigate();

  // Demo accounts for testing
  const demoAccounts = [
    { email: "demo@resumecraft.com", password: "Demo@123", role: "Demo User" },
    { email: "admin@resumecraft.com", password: "Admin@123", role: "Admin" }
  ];

  const validateForm = () => {
    const newErrors = {};

    if (!formData.email.trim()) {
      newErrors.email = "Email is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = "Please enter a valid email address";
    }

    if (!formData.password) {
      newErrors.password = "Password is required";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setLoading(true);
    setErrors({});

    try {
      await signInWithEmailAndPassword(auth, formData.email, formData.password);
      
      // Store remember me preference
      if (formData.rememberMe) {
        localStorage.setItem("rememberedEmail", formData.email);
      } else {
        localStorage.removeItem("rememberedEmail");
      }
      
      navigate("/dashboard");
    } catch (error) {
      let errorMessage = "An error occurred during login";
      
      switch (error.code) {
        case "auth/user-not-found":
          errorMessage = "No account found with this email address";
          break;
        case "auth/wrong-password":
          errorMessage = "Incorrect password. Please try again.";
          break;
        case "auth/invalid-email":
          errorMessage = "Invalid email address format";
          break;
        case "auth/user-disabled":
          errorMessage = "This account has been disabled";
          break;
        case "auth/too-many-requests":
          errorMessage = "Too many login attempts. Please try again later.";
          break;
        default:
          errorMessage = error.message;
      }
      
      setErrors({ submit: errorMessage });
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    // Clear field-specific error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: "" }));
    }
  };

  const handleDemoLogin = (account) => {
    setFormData({
      email: account.email,
      password: account.password,
      rememberMe: false
    });
  };

  // Load remembered email on component mount
  useState(() => {
    const rememberedEmail = localStorage.getItem("rememberedEmail");
    if (rememberedEmail) {
      setFormData(prev => ({ ...prev, email: rememberedEmail, rememberMe: true }));
    }
  }, []);

  return (
    <div className="login-container">
      {/* Left Panel - Branding & Info */}
      <div className="login-left-panel">
        <div className="login-branding">
          <Link to="/" className="home-link">
            <FiHome className="home-icon" />
            Back to Home
          </Link>
          
          <div className="brand-logo">
            <div className="logo-icon">📄</div>
            <h1 className="brand-name">ResumeCraft</h1>
          </div>
          
          <h2 className="welcome-title">Welcome Back!</h2>
          <p className="welcome-subtitle">
            Sign in to access your resumes and continue building your career profile
          </p>
        </div>

        {/* Features */}
        <div className="login-features">
          <div className="feature">
            <div className="feature-icon">🚀</div>
            <div className="feature-content">
              <h3>Track Your Progress</h3>
              <p>Monitor resume views and downloads</p>
            </div>
          </div>
          
          <div className="feature">
            <div className="feature-icon">🔄</div>
            <div className="feature-content">
              <h3>Easy Updates</h3>
              <p>Quickly edit and update your resumes</p>
            </div>
          </div>
          
          <div className="feature">
            <div className="feature-icon">📊</div>
            <div className="feature-content">
              <h3>Analytics</h3>
              <p>Get insights on your resume performance</p>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="login-stats">
          <div className="stat">
            <span className="stat-number">10K+</span>
            <span className="stat-label">Users</span>
          </div>
          <div className="stat">
            <span className="stat-number">50K+</span>
            <span className="stat-label">Resumes Created</span>
          </div>
          <div className="stat">
            <span className="stat-number">98%</span>
            <span className="stat-label">Satisfaction</span>
          </div>
        </div>
      </div>

      {/* Right Panel - Login Form */}
      <div className="login-right-panel">
        <div className="login-form-container">
          <div className="form-header">
            <h2 className="form-title">Sign In</h2>
            <p className="form-subtitle">Enter your credentials to continue</p>
          </div>

          {/* Demo Accounts */}
          <div className="demo-accounts">
            <h4 className="demo-title">Quick Login (Demo)</h4>
            <div className="demo-buttons">
              {demoAccounts.map((account, index) => (
                <button
                  key={index}
                  type="button"
                  className="demo-button"
                  onClick={() => handleDemoLogin(account)}
                  title={`${account.role} - ${account.email}`}
                >
                  <span className="demo-role">{account.role}</span>
                  <FiArrowRight className="demo-arrow" />
                </button>
              ))}
            </div>
          </div>

          {/* Error Message */}
          {errors.submit && (
            <div className="error-message">
              <FiAlertCircle className="error-icon" />
              <span>{errors.submit}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="login-form">
            {/* Email */}
            <div className="form-group">
              <label htmlFor="email" className="form-label">
                <FiMail className="input-icon" />
                Email Address
              </label>
              <input
                id="email"
                type="email"
                placeholder="your@email.com"
                value={formData.email}
                onChange={(e) => handleChange("email", e.target.value)}
                className={`form-input ${errors.email ? "error" : ""}`}
                disabled={loading}
                autoComplete="email"
              />
              {errors.email && <span className="field-error">{errors.email}</span>}
            </div>

            {/* Password */}
            <div className="form-group">
              <div className="password-header">
                <label htmlFor="password" className="form-label">
                  <FiLock className="input-icon" />
                  Password
                </label>
                <Link to="/forgot-password" className="forgot-password">
                  Forgot Password?
                </Link>
              </div>
              <div className="password-wrapper">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  value={formData.password}
                  onChange={(e) => handleChange("password", e.target.value)}
                  className={`form-input ${errors.password ? "error" : ""}`}
                  disabled={loading}
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                  tabIndex="-1"
                  disabled={loading}
                >
                  {showPassword ? <FiEyeOff /> : <FiEye />}
                </button>
              </div>
              {errors.password && <span className="field-error">{errors.password}</span>}
            </div>

            {/* Remember Me & Forgot Password */}
            <div className="form-options">
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={formData.rememberMe}
                  onChange={(e) => handleChange("rememberMe", e.target.checked)}
                  className="checkbox-input"
                  disabled={loading}
                />
                <span className="checkbox-custom"></span>
                <span className="checkbox-text">Remember me</span>
              </label>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              className="submit-button"
              disabled={loading}
            >
              {loading ? (
                <>
                  <span className="spinner"></span>
                  Signing In...
                </>
              ) : (
                <>
                  <FiLogIn className="button-icon" />
                  Sign In
                </>
              )}
            </button>

            {/* Divider */}
            <div className="divider">
              <span className="divider-text">or continue with</span>
            </div>

            {/* Social Login */}
            <div className="social-login">
              <button type="button" className="social-button google">
                <FcGoogle className="social-icon" />
                <span>Google</span>
              </button>
              <button type="button" className="social-button github">
                <FaGithub className="social-icon" />
                <span>GitHub</span>
              </button>
            </div>

            {/* Sign Up Link */}
            <div className="signup-prompt">
              <p className="signup-text">
                Don't have an account?{" "}
                <Link to="/signup" className="signup-link">
                  Create an account
                </Link>
              </p>
              <p className="signup-benefits">
                Get started with professional resume templates and analytics
              </p>
            </div>
          </form>

          {/* Security Info */}
          <div className="security-info">
            <div className="security-item">
              <div className="security-icon">🔒</div>
              <div className="security-content">
                <h4>Secure Login</h4>
                <p>Your credentials are encrypted and protected</p>
              </div>
            </div>
            <div className="security-item">
              <div className="security-icon">📱</div>
              <div className="security-content">
                <h4>Access Anywhere</h4>
                <p>Access your resumes from any device</p>
              </div>
            </div>
          </div>

          {/* Terms */}
          <div className="terms-notice">
            <p>
              By signing in, you agree to our{" "}
              <Link to="/terms" className="terms-link">Terms of Service</Link> and{" "}
              <Link to="/privacy" className="terms-link">Privacy Policy</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}