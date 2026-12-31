import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Accessibility, User, Mail, Lock, Eye, EyeOff,
  MapPin, Volume2, ShieldCheck, ArrowRight, Sparkles
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import "./Auth.css";

function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      await register(name, email, password);
      navigate("/", { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message || "Registration failed. Try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-visual">
        <div className="auth-visual-top">
          <Link to="/register" className="auth-brand-mark">
            <span className="auth-brand-icon"><Accessibility size={25} /></span>
            <span>AccessCity<span className="brand-ai"> AI</span></span>
          </Link>
          <span className="auth-live-label">
            <span className="live-dot" /> SMART CITY PLATFORM
          </span>
        </div>

        <div className="auth-visual-content">
          <div className="auth-eyebrow">
            <Sparkles size={15} /> BE PART OF THE CHANGE
          </div>
          <h1>Your city.<br /><span>Your impact.</span></h1>
          <p className="auth-visual-description">
            Join a community working towards accessible streets,
            safer public spaces and more peaceful surroundings.
          </p>

          <div className="city-scene">
            <div className="city-orbit orbit-one" />
            <div className="city-orbit orbit-two" />
            <div className="city-sun" />
            <div className="city-building building-one"><i /><i /><i /></div>
            <div className="city-building building-two"><i /><i /><i /><i /></div>
            <div className="city-building building-three"><i /><i /><i /></div>
            <div className="city-building building-four"><i /><i /></div>
            <div className="city-road" />
            <div className="city-road-line" />
            <div className="city-signal signal-one"><MapPin size={17} /></div>
            <div className="city-signal signal-two"><Volume2 size={17} /></div>
            <div className="city-signal signal-three"><Accessibility size={18} /></div>
          </div>

          <div className="auth-feature-row">
            <div className="auth-feature">
              <span><Accessibility size={18} /></span>
              <div><strong>Accessibility</strong><small>Inclusive spaces</small></div>
            </div>
            <div className="auth-feature">
              <span><Volume2 size={18} /></span>
              <div><strong>Noise insights</strong><small>Peaceful surroundings</small></div>
            </div>
            <div className="auth-feature">
              <span><MapPin size={18} /></span>
              <div><strong>Community</strong><small>Local reporting</small></div>
            </div>
          </div>
        </div>

        <div className="auth-visual-footer">
          <span>MAKING EVERY PUBLIC SPACE</span>
          <span>ACCESSIBLE · PEACEFUL · INCLUSIVE</span>
        </div>
      </section>

      <section className="auth-form-side">
        <div className="auth-form-glow" />
        <div className="auth-card auth-register-card">
          <div className="auth-mobile-brand">
            <span className="auth-brand-icon"><Accessibility size={23} /></span>
            <strong>AccessCity<span className="brand-ai"> AI</span></strong>
          </div>

          <div className="auth-form-topline">
            <span className="auth-step-label">GET STARTED</span>
            <span className="auth-secure"><ShieldCheck size={14} /> Secure registration</span>
          </div>

          <div className="auth-heading">
            <h2>Join the <span>movement.</span></h2>
            <p>Create your account and help improve your community.</p>
          </div>

          {error && <div className="auth-error">{error}</div>}

          <form onSubmit={handleSubmit}>
            <label htmlFor="register-name">Full name</label>
            <div className="auth-input">
              <User size={18} />
              <input
                id="register-name"
                type="text"
                placeholder="Enter your full name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <label htmlFor="register-email">Email address</label>
            <div className="auth-input">
              <Mail size={18} />
              <input
                id="register-email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <label htmlFor="register-password">Password</label>
            <div className="auth-input">
              <Lock size={18} />
              <input
                id="register-password"
                type={showPassword ? "text" : "password"}
                placeholder="At least 8 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={8}
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            <label htmlFor="register-confirm">Confirm password</label>
            <div className="auth-input">
              <Lock size={18} />
              <input
                id="register-confirm"
                type="password"
                placeholder="Enter your password again"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>

            <button className="auth-submit" disabled={loading}>
              <span>{loading ? "Creating account..." : "Create your account"}</span>
              {!loading && <ArrowRight size={18} />}
            </button>
          </form>

          <p className="auth-switch">
            Already have an account? <Link to="/login">Sign in <ArrowRight size={14} /></Link>
          </p>

          <div className="auth-bottom-note">
            <ShieldCheck size={16} />
            <span>Your community. Your voice. A more inclusive city.</span>
          </div>
        </div>
      </section>
    </main>
  );
}

export default Register;
