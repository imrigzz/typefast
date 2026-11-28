
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function Login() {
  const router = useRouter();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ username, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error);
        return;
      }

      window.location.href = "/";
    } catch {
      setError("Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-dvh flex items-center justify-center px-5">
      <div className="w-full max-w-md bg-panel rounded-xl p-8">

        <Link href="/" className="text-3xl font-bold text-accent">
          type<span className="text-text">Fast</span>
        </Link>

        <h1 className="text-2xl font-bold mt-8 mb-2">
          Welcome back
        </h1>

        <p className="text-sm text-muted mb-8">
          Login to continue your typing journey.
        </p>

        <form onSubmit={handleLogin} className="space-y-5">

          <div>
            <label className="text-sm text-muted">
              Username
            </label>
            <input
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter username"
              className="w-full mt-2 rounded-lg bg-background p-3 outline-none"
            />
          </div>

          <div>
            <label className="text-sm text-muted">
              Password
            </label>
            <input
              required
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="w-full mt-2 rounded-lg bg-background p-3 outline-none"
            />
          </div>

          {error && (
            <p className="text-sm text-red-400">{error}</p>
          )}

          <button
            disabled={loading}
            className="restart-main w-full"
          >
            {loading ? "Logging in..." : "Login"}
          </button>

        </form>

        <p className="text-center text-sm text-muted mt-7">
          Don't have an account?{" "}
          <Link href="/register" className="text-accent">
            Register
          </Link>
        </p>

      </div>
    </main>
  );
}
