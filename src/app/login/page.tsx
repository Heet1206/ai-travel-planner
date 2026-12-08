"use client";

import { useState, FormEvent } from "react";
import { signIn } from "next-auth/react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft, Compass } from "lucide-react";
import ThemeSwitcher from "../components/theme-switcher";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const result = await signIn("credentials", {
        email: email.trim().toLowerCase(),
        password,
        redirect: false,
        redirectTo: "/dashboard",
      });

      if (!result || result.error) {
        setMessage("Invalid email or password.");
        return;
      }

      router.push(result.url || "/dashboard");
      router.refresh();
    } catch {
      setMessage("Login failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-visual" aria-label="Travel inspiration">
        <div className="auth-visual-top">
          <Link className="auth-brand" href="/">
            <span className="auth-brand-icon">
              <Compass size={21} />
            </span>
            <span>TripWise</span>
          </Link>
          <ThemeSwitcher />
        </div>
        <div className="auth-visual-copy">
          <p className="auth-kicker">YOUR NEXT STORY STARTS HERE</p>
          <h2>Go a little further.</h2>
          <p>
            Thoughtful trip planning, made for wherever curiosity takes you.
          </p>
        </div>
        <p className="auth-visual-caption">
          Find your way to somewhere unforgettable.
        </p>
      </section>

      <section className="auth-content">
        <div className="auth-form-wrap">
          <Link className="auth-back" href="/">
            <ArrowLeft size={17} aria-hidden="true" />
            <span>Back to home</span>
          </Link>

          <div className="auth-heading">
            <p className="auth-kicker">WELCOME BACK</p>
            <h1>Sign in to TripWise</h1>
            <p>Pick up where your next adventure begins.</p>
          </div>

          {searchParams.get("registered") === "true" && (
            <p className="auth-message auth-message-success" role="status">
              Account created successfully. Please sign in.
            </p>
          )}

          <form onSubmit={handleLogin} className="auth-form">
            <div className="auth-field">
              <label className="auth-label" htmlFor="email">
                Email address
              </label>
              <input
                className="auth-input"
                id="email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                required
              />
            </div>

            <div className="auth-field">
              <label className="auth-label" htmlFor="password">
                Password
              </label>
              <input
                className="auth-input"
                id="password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter your password"
                autoComplete="current-password"
                minLength={8}
                required
              />
            </div>

            {message && (
              <p className="auth-message auth-message-error" role="alert">
                {message}
              </p>
            )}

            <button type="submit" disabled={loading} className="auth-submit">
              {loading ? "Signing in..." : "Sign in"}
            </button>
          </form>

          <p className="auth-switch">
            New to TripWise? <Link href="/register">Create an account</Link>
          </p>
        </div>
      </section>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<p>Loading login...</p>}>
      <LoginForm />
    </Suspense>
  );
}
