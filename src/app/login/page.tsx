
"use client";

import { useState, FormEvent } from "react";
import { signIn } from "next-auth/react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";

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
        email,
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

  async function handleGoogleLogin() {
    setLoading(true);
    setMessage("");

    try {
      await signIn("google", {
        redirectTo: "/dashboard",
      });
    } catch {
      setMessage("Google login failed. Please try again.");
      setLoading(false);
    }
  }

  return (
    <main style={{ maxWidth: "420px", margin: "70px auto", padding: "20px" }}>
      <h1>Welcome to TripWise</h1>
      <p>Login to continue planning your trips.</p>

      {searchParams.get("registered") === "true" && (
        <p style={{ color: "green" }}>
          Account created successfully. Please log in.
        </p>
      )}

      <button
        type="button"
        onClick={handleGoogleLogin}
        disabled={loading}
        style={googleButtonStyle}
      >
        Continue with Google
      </button>

      <p style={{ textAlign: "center" }}>OR</p>

      <form onSubmit={handleLogin}>
        <label htmlFor="email">Email address</label>
        <input
          id="email"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="Enter your email"
          required
          style={inputStyle}
        />

        <label htmlFor="password">Password</label>
        <input
          id="password"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="Enter your password"
          required
          style={inputStyle}
        />

        {message && <p role="alert" style={{ color: "red" }}>{message}</p>}

        <button type="submit" disabled={loading} style={buttonStyle}>
          {loading ? "Please wait..." : "Login"}
        </button>
      </form>

      <p>
        Don't have an account? <Link href="/register">Register</Link>
      </p>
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

const inputStyle = {
  display: "block",
  width: "100%",
  padding: "12px",
  margin: "8px 0 18px",
  border: "1px solid #ccc",
  borderRadius: "8px",
};

const buttonStyle = {
  width: "100%",
  padding: "13px",
  border: "none",
  borderRadius: "8px",
  cursor: "pointer",
  background: "#2563eb",
  color: "#ffffff",
  fontWeight: "bold" as const,
};

const googleButtonStyle = {
  ...buttonStyle,
  background: "#ffffff",
  color: "#222222",
  border: "1px solid #cccccc",
};
