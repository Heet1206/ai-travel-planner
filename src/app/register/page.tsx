"use client";

import { useState, FormEvent, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";
import { getSafeCallbackUrl } from "@/lib/formatters";
import ThemeSwitcher from "../components/theme-switcher";

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = getSafeCallbackUrl(searchParams.get("callbackUrl"));

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function handleRegister(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");

    if (password.length < 8) {
      setMessage("Password must contain at least 8 characters.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password,
        }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        setMessage(data?.message || "Registration failed. Please try again.");
        return;
      }

      const loginHref =
        callbackUrl !== "/"
          ? `/login?registered=true&callbackUrl=${encodeURIComponent(callbackUrl)}`
          : "/login?registered=true";
      router.push(loginHref);
    } catch {
      setMessage("Unable to connect to the server. Please try again.");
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
          <p className="auth-kicker">MAKE ROOM FOR WONDER</p>
          <h2>
            More world.
            <br />
            Less planning.
          </h2>
          <p>
            Build a journey that feels like yours, from the first idea to the
            final stop.
          </p>
        </div>
        <p className="auth-visual-caption">
          Your next favorite place is out there.
        </p>
      </section>

      <section className="auth-content">
        <div className="auth-form-wrap">
          <Link className="auth-back" href="/">
            <ArrowLeft size={17} aria-hidden="true" />
            <span>Back to home</span>
          </Link>

          <div className="auth-heading">
            <p className="auth-kicker">START YOUR JOURNEY</p>
            <h1>Create your account</h1>
            <p>A few details, then the world is yours to plan.</p>
          </div>

          <form onSubmit={handleRegister} className="auth-form">
            <div className="auth-field">
              <label className="auth-label" htmlFor="name">
                Full name
              </label>
              <input
                className="auth-input"
                id="name"
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Your name"
                autoComplete="name"
                required
                minLength={2}
                maxLength={60}
              />
            </div>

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
                placeholder="At least 8 characters"
                autoComplete="new-password"
                required
                minLength={8}
                maxLength={72}
              />
            </div>

            {message && (
              <p className="auth-message auth-message-error" role="alert">
                {message}
              </p>
            )}

            <button type="submit" disabled={loading} className="auth-submit">
              {loading ? "Creating account..." : "Create account"}
            </button>
          </form>

          <p className="auth-switch">
            Already have an account?{" "}
            <Link
              href={
                callbackUrl !== "/"
                  ? `/login?callbackUrl=${encodeURIComponent(callbackUrl)}`
                  : "/login"
              }
            >
              Sign in
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<p>Loading registration...</p>}>
      <RegisterForm />
    </Suspense>
  );
}
