
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type LeaderboardEntry = {
  username: string;
  bestWpm: number;
  accuracy: number;
  tests: number;
};

export default function LeaderboardPage() {
  const [leaderboard, setLeaderboard] =
    useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/leaderboard")
      .then((res) => {
        if (!res.ok) {
          throw new Error("Failed to load leaderboard");
        }
        return res.json();
      })
      .then((data) => setLeaderboard(data))
      .catch(() => setError("Could not load leaderboard."))
      .finally(() => setLoading(false));
  }, []);

  return (
    <main className="min-h-screen px-5 py-10 md:px-8">
      <div className="mx-auto max-w-4xl">

        {/* HEADER */}
        <header className="mb-12 flex items-center justify-between">
          <Link href="/" className="text-3xl font-bold text-accent">
            Type<span className="text-text">Fast.</span>
          </Link>

          <Link href="/" className="setting">
            ← Back to test
          </Link>
        </header>

        {/* TITLE */}
        <section className="mb-8">
          <p className="text-xs text-accent">
            TYPEFAST / RANKINGS
          </p>

          <h1 className="mt-2 text-3xl font-bold text-text">
            Global leaderboard
          </h1>

          <p className="mt-2 text-sm text-muted">
            Compete with other typists and improve your speed.
          </p>
        </section>

        {/* LEADERBOARD */}
        <div className="overflow-x-auto rounded-lg bg-panel">

          {loading ? (
            <p className="p-10 text-center text-muted">
              Loading leaderboard...
            </p>
          ) : error ? (
            <p className="p-10 text-center text-red-400">
              {error}
            </p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border text-muted">
                <tr>
                  <th className="p-4">Rank</th>
                  <th className="p-4">Username</th>
                  <th className="p-4">Best WPM</th>
                  <th className="p-4">Accuracy</th>
                  <th className="p-4">Tests</th>
                </tr>
              </thead>

              <tbody>
                {leaderboard.map((entry, index) => (
                  <tr
                    key={entry.username}
                    className="border-b border-border last:border-0"
                  >
                    <td className="p-4 text-accent">
                      #{index + 1}
                    </td>

                    <td className="p-4 text-text">
                      {entry.username}
                    </td>

                    <td className="p-4 font-semibold text-accent">
                      {entry.bestWpm}
                    </td>

                    <td className="p-4 text-text">
                      {entry.accuracy}%
                    </td>

                    <td className="p-4 text-muted">
                      {entry.tests}
                    </td>
                  </tr>
                ))}

                {leaderboard.length === 0 && (
                  <tr>
                    <td
                      colSpan={5}
                      className="p-10 text-center text-muted"
                    >
                      No scores yet. Complete a typing test!
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>

        {/* FOOTER */}
        <footer className="mt-12 border-t border-border py-6 text-center text-xs text-muted">
          TypeFast — type faster, think better.
        </footer>

      </div>
    </main>
  );
}
