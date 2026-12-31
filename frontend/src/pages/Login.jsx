import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Accessibility, Mail, Lock, Eye, EyeOff,
  MapPin, Volume2, ShieldCheck, ArrowRight, Sparkles
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import "./Auth.css";

function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await login(email, password);
      navigate("/", { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || "Login failed. Try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-visual">
        <div className="auth-visual-top">
          <Link to="/login" className="auth-brand-mark">
            <span className="auth-brand-icon"><Accessibility size={25} /></span>
            <span>AccessCity<span className="brand-ai"> AI</span></span>
          </Link>
          <span className="auth-live-label">
            <span className="live-dot" /> SMART CITY PLATFORM
          </span>
        </div>

        <div className="auth-visual-content">
          <div className="auth-eyebrow">
            <Sparkles size={15} /> TECHNOLOGY WITH PURPOSE
          </div>
          <h1>Better cities.<br /><span>For everyone.</span></h1>
          <p className="auth-visual-description">
            Discover barriers, understand your surroundings and help
            build public spaces where everyone belongs.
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
        <div className="auth-card">
          <div className="auth-mobile-brand">
            <span className="auth-brand-icon"><Accessibility size={23} /></span>
            <strong>AccessCity<span className="brand-ai"> AI</span></strong>
          </div>

          <div className="auth-form-topline">
            <span className="auth-step-label">YOUR SPACE, YOUR CITY</span>
            <span className="auth-secure"><ShieldCheck size={14} /> Secure access</span>
          </div>

          <div className="auth-heading">
            <h2>Welcome <span>back.</span></h2>
            <p>Sign in and continue making a difference.</p>
          </div>

          {error && <div className="auth-error">{error}</div>}

          <form onSubmit={handleSubmit}>
            <label htmlFor="login-email">Email address</label>
            <div className="auth-input">
              <Mail size={18} />
              <input
                id="login-email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="auth-label-row">
              <label htmlFor="login-password">Password</label>
            </div>
            <div className="auth-input">
              <Lock size={18} />
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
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

            <button className="auth-submit" disabled={loading}>
              <span>{loading ? "Logging in..." : "Sign in to your account"}</span>
              {!loading && <ArrowRight size={18} />}
            </button>
          </form>

          <div className="auth-divider"><span>NEW TO ACCESSCITY?</span></div>
          <p className="auth-switch">
            Don't have an account? <Link to="/register">Create an account <ArrowRight size={14} /></Link>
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

export default Login;
