import { useState } from "react";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { auth } from "../components/firebase";
import { useNavigate, Link } from "react-router-dom";
import { FiMail, FiLock, FiUser, FiEye, FiEyeOff, FiCheck } from "react-icons/fi";
import "./Signup.css";

export default function Signup() {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    agreeToTerms: false
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [successMessage, setSuccessMessage] = useState("");
  const navigate = useNavigate();

  // Password strength indicators
  const passwordStrength = {
    minLength: formData.password.length >= 8,
    hasUpperCase: /[A-Z]/.test(formData.password),
    hasLowerCase: /[a-z]/.test(formData.password),
    hasNumber: /[0-9]/.test(formData.password),
    hasSpecialChar: /[!@#$%^&*(),.?":{}|<>]/.test(formData.password)
  };

  const calculatePasswordStrength = () => {
    const checks = Object.values(passwordStrength);
    const passed = checks.filter(Boolean).length;
    return (passed / checks.length) * 100;
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = "Full name is required";
    } else if (formData.name.length < 2) {
      newErrors.name = "Name must be at least 2 characters";
    }

    if (!formData.email.trim()) {
      newErrors.email = "Email is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = "Please enter a valid email address";
    }

    if (!formData.password) {
      newErrors.password = "Password is required";
    } else if (formData.password.length < 8) {
      newErrors.password = "Password must be at least 8 characters";
    }

    if (!formData.confirmPassword) {
      newErrors.confirmPassword = "Please confirm your password";
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = "Passwords do not match";
    }

    if (!formData.agreeToTerms) {
      newErrors.agreeToTerms = "You must agree to the terms and conditions";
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
      await createUserWithEmailAndPassword(auth, formData.email, formData.password);
      
      setSuccessMessage("Account created successfully! Redirecting...");
      
      // Show success message before redirect
      setTimeout(() => {
        navigate("/dashboard");
      }, 1500);

    } catch (error) {
      let errorMessage = "An error occurred during signup";
      
      switch (error.code) {
        case "auth/email-already-in-use":
          errorMessage = "This email is already registered. Please use a different email or try logging in.";
          break;
        case "auth/invalid-email":
          errorMessage = "Please enter a valid email address.";
          break;
        case "auth/operation-not-allowed":
          errorMessage = "Email/password accounts are not enabled. Please contact support.";
          break;
        case "auth/weak-password":
          errorMessage = "Password is too weak. Please choose a stronger password.";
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

  return (
    <div className="signup-container">
      <div className="signup-card">
        {/* Left side - Illustration/Info */}
        <div className="signup-left">
          <div className="signup-brand">
            <div className="brand-logo">📄</div>
            <h1 className="brand-name">ResumeCraft</h1>
            <p className="brand-tagline">Create professional resumes in minutes</p>
          </div>
          
          <div className="signup-features">
            <div className="feature-item">
              <div className="feature-icon">⚡</div>
              <div>
                <h3>Quick & Easy</h3>
                <p>Build resumes in minutes with our intuitive editor</p>
              </div>
            </div>
            
            <div className="feature-item">
              <div className="feature-icon">🎨</div>
              <div>
                <h3>Professional Templates</h3>
                <p>Choose from multiple professionally designed templates</p>
              </div>
            </div>
            
            <div className="feature-item">
              <div className="feature-icon">🔒</div>
              <div>
                <h3>Secure & Private</h3>
                <p>Your data is encrypted and protected</p>
              </div>
            </div>
          </div>
          
          <div className="signup-testimonial">
            <p className="testimonial-text">
              "ResumeCraft helped me land my dream job with a professional resume that stood out!"
            </p>
            <p className="testimonial-author">- Iqra Rehman, web developer</p>
          </div>
        </div>

        {/* Right side - Form */}
        <div className="signup-right">
          <div className="signup-form-wrapper">
            <div className="form-header">
              <h2>Create Your Account</h2>
              <p>Start building your professional resume today</p>
            </div>

            {successMessage && (
              <div className="success-message">
                <FiCheck className="success-icon" />
                <span>{successMessage}</span>
              </div>
            )}

            {errors.submit && (
              <div className="error-message">
                {errors.submit}
              </div>
            )}

            <form onSubmit={handleSubmit} className="signup-form">
              {/* Full Name */}
              <div className="form-group">
                <label htmlFor="name" className="form-label">
                  <FiUser className="input-icon" />
                  Full Name
                </label>
                <input
                  id="name"
                  type="text"
                  placeholder="John Doe"
                  value={formData.name}
                  onChange={(e) => handleChange("name", e.target.value)}
                  className={`form-input ${errors.name ? "error" : ""}`}
                  disabled={loading}
                />
                {errors.name && <span className="field-error">{errors.name}</span>}
              </div>

              {/* Email */}
              <div className="form-group">
                <label htmlFor="email" className="form-label">
                  <FiMail className="input-icon" />
                  Email Address
                </label>
                <input
                  id="email"
                  type="email"
                  placeholder="john@example.com"
                  value={formData.email}
                  onChange={(e) => handleChange("email", e.target.value)}
                  className={`form-input ${errors.email ? "error" : ""}`}
                  disabled={loading}
                />
                {errors.email && <span className="field-error">{errors.email}</span>}
              </div>

              {/* Password */}
              <div className="form-group">
                <label htmlFor="password" className="form-label">
                  <FiLock className="input-icon" />
                  Password
                </label>
                <div className="password-wrapper">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••"
                    value={formData.password}
                    onChange={(e) => handleChange("password", e.target.value)}
                    className={`form-input ${errors.password ? "error" : ""}`}
                    disabled={loading}
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowPassword(!showPassword)}
                    tabIndex="-1"
                  >
                    {showPassword ? <FiEyeOff /> : <FiEye />}
                  </button>
                </div>
                
                {/* Password Strength Indicator */}
                {formData.password && (
                  <div className="password-strength">
                    <div className="strength-bar">
                      <div 
                        className="strength-fill"
                        style={{ width: `${calculatePasswordStrength()}%` }}
                        data-strength={calculatePasswordStrength() >= 75 ? "strong" : calculatePasswordStrength() >= 50 ? "medium" : "weak"}
                      ></div>
                    </div>
                    <div className="strength-text">
                      {calculatePasswordStrength() >= 75 ? "Strong" : 
                       calculatePasswordStrength() >= 50 ? "Medium" : "Weak"} password
                    </div>
                  </div>
                )}

                {/* Password Requirements */}
                {formData.password && (
                  <div className="password-requirements">
                    <div className={`requirement ${passwordStrength.minLength ? "met" : ""}`}>
                      <span className="requirement-icon">
                        {passwordStrength.minLength ? "✓" : "○"}
                      </span>
                      At least 8 characters
                    </div>
                    <div className={`requirement ${passwordStrength.hasUpperCase ? "met" : ""}`}>
                      <span className="requirement-icon">
                        {passwordStrength.hasUpperCase ? "✓" : "○"}
                      </span>
                      One uppercase letter
                    </div>
                    <div className={`requirement ${passwordStrength.hasNumber ? "met" : ""}`}>
                      <span className="requirement-icon">
                        {passwordStrength.hasNumber ? "✓" : "○"}
                      </span>
                      One number
                    </div>
                    <div className={`requirement ${passwordStrength.hasSpecialChar ? "met" : ""}`}>
                      <span className="requirement-icon">
                        {passwordStrength.hasSpecialChar ? "✓" : "○"}
                      </span>
                      One special character
                    </div>
                  </div>
                )}
                
                {errors.password && <span className="field-error">{errors.password}</span>}
              </div>

              {/* Confirm Password */}
              <div className="form-group">
                <label htmlFor="confirmPassword" className="form-label">
                  <FiLock className="input-icon" />
                  Confirm Password
                </label>
                <div className="password-wrapper">
                  <input
                    id="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    placeholder="••••••••"
                    value={formData.confirmPassword}
                    onChange={(e) => handleChange("confirmPassword", e.target.value)}
                    className={`form-input ${errors.confirmPassword ? "error" : ""}`}
                    disabled={loading}
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    tabIndex="-1"
                  >
                    {showConfirmPassword ? <FiEyeOff /> : <FiEye />}
                  </button>
                </div>
                {errors.confirmPassword && (
                  <span className="field-error">{errors.confirmPassword}</span>
                )}
              </div>

              {/* Terms and Conditions */}
              <div className="form-group checkbox-group">
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={formData.agreeToTerms}
                    onChange={(e) => handleChange("agreeToTerms", e.target.checked)}
                    className="checkbox-input"
                    disabled={loading}
                  />
                  <span className="checkbox-custom"></span>
                  <span className="checkbox-text">
                    I agree to the <Link to="/terms" className="terms-link">Terms of Service</Link> and <Link to="/privacy" className="terms-link">Privacy Policy</Link>
                  </span>
                </label>
                {errors.agreeToTerms && (
                  <span className="field-error checkbox-error">{errors.agreeToTerms}</span>
                )}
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
                    Creating Account...
                  </>
                ) : (
                  "Create Account"
                )}
              </button>

              {/* Divider */}
              <div className="divider">
                <span className="divider-text">or</span>
              </div>

              {/* Social Signup (Optional) */}
              <div className="social-signup">
                <button type="button" className="social-button google">
                  <img src="https://www.google.com/favicon.ico" alt="Google" className="social-icon" />
                  Sign up with Google
                </button>
                <button type="button" className="social-button github">
                  <img src="https://github.githubassets.com/favicon.ico" alt="GitHub" className="social-icon" />
                  Sign up with GitHub
                </button>
              </div>

              {/* Login Link */}
              <div className="login-link">
                Already have an account?{" "}
                <Link to="/login" className="link">
                  Sign in here
                </Link>
              </div>
            </form>

            {/* Security Note */}
            <div className="security-note">
              <FiLock className="security-icon" />
              <p>Your information is secured with 256-bit SSL encryption</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}