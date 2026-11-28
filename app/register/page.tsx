
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function Register() {
  const router = useRouter();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/auth/register", {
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

      router.push("/");
      router.refresh();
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
          Create account
        </h1>

        <p className="text-sm text-muted mb-8">
          Create your account and start improving your typing speed.
        </p>

        <form onSubmit={handleRegister} className="space-y-5">

          <div>
            <label className="text-sm text-muted">
              Username
            </label>
            <input
              required
              minLength={3}
              maxLength={16}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Choose a username"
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
              minLength={8}
              maxLength={72}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Create a password"
              className="w-full mt-2 rounded-lg bg-background p-3 outline-none"
            />
          </div>

          <div>
            <label className="text-sm text-muted">
              Confirm password
            </label>
            <input
              required
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm your password"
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
            {loading ? "Creating account..." : "Register"}
          </button>

        </form>

        <p className="text-center text-sm text-muted mt-7">
          Already have an account?{" "}
          <Link href="/login" className="text-accent">
            Login
          </Link>
        </p>

      </div>
    </main>
  );
}
