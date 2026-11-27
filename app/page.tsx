
"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

const WORDS = [
  "the", "quick", "brown", "fox", "jumps", "over", "lazy", "dog",
  "code", "build", "create", "design", "keyboard", "speed", "practice",
  "focus", "dream", "future", "simple", "better", "learn", "think",
  "world", "system", "terminal", "digital", "function", "random",
  "program", "develop", "creative", "beautiful", "technology",
  "javascript", "typescript", "react", "next", "modern", "minimal",
  "space", "light", "dark", "green", "yellow", "fast", "slow",
  "experience", "challenge", "performance", "accurate", "consistency",
  "everything", "nothing", "something", "another", "different",
  "important", "language", "computer", "machine", "freedom",
  "power", "energy", "keyboard", "screen", "window", "process",
  "while", "return", "const", "value", "array", "object", "class",
  "world", "human", "people", "every", "always", "never", "still",
];

type Mode = "time" | "words";
type Duration = 15 | 30 | 60 | 120;
type WordCount = 10 | 25 | 50 | 100;

type LeaderboardEntry = {
  username: string;
  bestWpm: number;
  accuracy: number;
  tests: number;
};

type PersonalStats = {
  tests: number;
  bestWpm: number;
  totalWpm: number;
  totalAccuracy: number;
};

const LEADERBOARD_KEY = "type_leaderboard";
const PROFILE_KEY = "type_username";
const STATS_KEY = "type_personal_stats";


function generateWords(count: number) {
  return Array.from(
    { length: count },
    () => WORDS[Math.floor(Math.random() * WORDS.length)]
  );
}

export default function Home() {
  const wordsViewportRef = useRef<HTMLDivElement>(null);
  const cursorRef = useRef<HTMLSpanElement>(null);

  const [mode, setMode] = useState<Mode>("time");
  const [duration, setDuration] = useState<Duration>(30);
  const [wordCount, setWordCount] = useState<WordCount>(25);

  const [words, setWords] = useState<string[]>([]);
  const [typed, setTyped] = useState("");
  const [timeLeft, setTimeLeft] = useState(30);
  const [started, setStarted] = useState(false);
  const [finished, setFinished] = useState(false);
  const [testStart, setTestStart] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [sound, setSound] = useState(false);

  
  const [username, setUsername] = useState("");
  const [usernameInput, setUsernameInput] = useState("");
  const [profileReady, setProfileReady] = useState(false);

  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);

  const [personalStats, setPersonalStats] = useState<PersonalStats>({
    tests: 0,
    bestWpm: 0,
    totalWpm: 0,
    totalAccuracy: 0,
  });

  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const savedRunRef = useRef(false);


  const inputRef = useRef<HTMLTextAreaElement>(null);
  const target = useMemo(() => words.join(" "), [words]);


  const correctChars = useMemo(
    () =>
      typed.split("").filter((char, i) => char === target[i]).length,
    [typed, target]
  );

  const saveUsername = () => {
    const cleanName = usernameInput.trim().replace(/\s+/g, " ");

    if (!cleanName || cleanName.length > 16) return;

    setUsername(cleanName);
    localStorage.setItem(PROFILE_KEY, cleanName);
  };

  const incorrectChars = typed.length - correctChars;

  const accuracy =
    typed.length === 0
      ? 100
      : Math.round((correctChars / typed.length) * 100);

  const wpm =
    elapsed > 0
      ? Math.round(correctChars / 5 / (elapsed / 60))
      : 0;

  const rawWpm =
    elapsed > 0
      ? Math.round(typed.length / 5 / (elapsed / 60))
      : 0;

  const progress =
    mode === "words"
      ? Math.min((typed.length / target.length) * 100, 100)
      : ((duration - timeLeft) / duration) * 100;

  const reset = useCallback(
    (newMode = mode, newDuration = duration, newCount = wordCount) => {
      setMode(newMode);
      setDuration(newDuration);
      setWordCount(newCount);
      setWords(generateWords(newMode === "words" ? newCount : 200));
      setTyped("");
      setTimeLeft(newDuration);
      setElapsed(0);
      setStarted(false);
      setFinished(false);
      setTestStart(null);
      savedRunRef.current = false;

      requestAnimationFrame(() => inputRef.current?.focus());
    },
    [mode, duration, wordCount]
  );

  const finish = useCallback(() => {
    setFinished(true);
    setStarted(false);
  }, []);

  const handleTyping = (value: string) => {
    if (finished) return;

    const clean = value.replace(/[\n\r]/g, "").slice(0, target.length);

    if (!started && clean.length > 0) {
      setStarted(true);
      setTestStart(Date.now());
    }

    setTyped(clean);

    if (mode === "words" && clean.length === target.length) {
      finish();
    }
  };

  
  useEffect(() => {
    try {
      const savedUsername = localStorage.getItem(PROFILE_KEY);
      const savedStats = localStorage.getItem(STATS_KEY);

      if (savedUsername) {
        setUsername(savedUsername);
        setUsernameInput(savedUsername);
      }

      fetch("/api/leaderboard")
        .then((res) => {
          if (!res.ok) throw new Error("Failed to load leaderboard");
          return res.json();
        })
        .then((data) => setLeaderboard(data))
        .catch(console.error);

      if (savedStats) {
        setPersonalStats(JSON.parse(savedStats));
      }
    } catch {
      console.error("Could not load saved profile.");
    }

    setProfileReady(true);
  }, []);


  useEffect(() => {
      setWords(generateWords(200));
    }, []);

    useEffect(() => {
    const viewport = wordsViewportRef.current;
    const cursor = cursorRef.current;

    if (!viewport) return;

    if (typed.length === 0) {
      viewport.scrollTop = 0;
      return;
    }

    if (!cursor) return;

    const cursorBottom =
      cursor.getBoundingClientRect().bottom;

    const viewportBottom =
      viewport.getBoundingClientRect().bottom;

    if (cursorBottom > viewportBottom - 8) {
      viewport.scrollTop += cursorBottom - viewportBottom + 8;
    }
  }, [typed]);

  useEffect(() => {
    if (!started || finished) return;

    const timer = window.setInterval(() => {
      if (testStart === null) return;

      const seconds = Math.floor((Date.now() - testStart) / 1000);

      setElapsed(seconds);

      if (mode === "time") {
        const remaining = Math.max(duration - seconds, 0);
        setTimeLeft(remaining);

        if (remaining === 0) finish();
      }
    }, 100);

    return () => window.clearInterval(timer);
  }, [started, finished, testStart, mode, duration, finish]);

  useEffect(() => {
    const keyboard = (event: KeyboardEvent) => {
      if (event.key === "Tab") {
        event.preventDefault();

        if (event.shiftKey) return;

        if (event.target !== inputRef.current) {
          inputRef.current?.focus();
        }
      }

      if (event.key === "Escape") {
        reset();
      }

      if (
        event.key === "Enter" &&
        event.target === inputRef.current
      ) {
        event.preventDefault();
        reset();
      }
    };

    window.addEventListener("keydown", keyboard);
    return () => window.removeEventListener("keydown", keyboard);
  }, [reset]);

  
  useEffect(() => {
    if (!finished || !username || savedRunRef.current) return;

    savedRunRef.current = true;

    const seconds = Math.max(
      1,
      testStart
        ? (Date.now() - testStart) / 1000
        : elapsed
    );

    const finalWpm = Math.round(correctChars / 5 / (seconds / 60));

    const oldStats = JSON.parse(
      localStorage.getItem(STATS_KEY) || "null"
    ) as PersonalStats | null;

    const previous = oldStats || {
      tests: 0,
      bestWpm: 0,
      totalWpm: 0,
      totalAccuracy: 0,
    };

    const nextStats: PersonalStats = {
      tests: previous.tests + 1,
      bestWpm: Math.max(previous.bestWpm, finalWpm),
      totalWpm: previous.totalWpm + finalWpm,
      totalAccuracy: previous.totalAccuracy + accuracy,
    };

    setPersonalStats(nextStats);

    fetch("/api/leaderboard", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        username,
        bestWpm: finalWpm,
        accuracy,
      }),
    })
      .then((res) => {
        if (!res.ok) throw new Error("Leaderboard save failed");
        return res.json();
      })
      .then((data) => {
        setLeaderboard(data);
      })
      .catch(console.error);
  }, [
    finished,
    username,
    testStart,
    elapsed,
    correctChars,
    accuracy,
  ]);

  const displayedTime =
    mode === "time"
      ? timeLeft
      : elapsed;

  const currentWordIndex = typed.split(" ").length - 1;

  return (
    <main className="min-h-screen px-5 md:px-8">
      <div className="mx-auto max-w-3xl">

        {/* NAVIGATION */}
        <header className="flex h-24 items-center justify-between">
          <a href="/" className="flex items-center gap-2">
            <span className="text-3xl font-bold tracking-tight text-accent">
              type<span className="text-text">.</span>
            </span>
            <span className="hidden text-xs text-muted sm:block">
              the typing test
            </span>
          </a>


          <nav className="flex items-center gap-5 text-muted">
            <button
              onClick={() => setShowLeaderboard(!showLeaderboard)}
              title="Leaderboard"
              className="hover:text-accent"
            >
              <span className="text-lg">♛</span>
            </button>

            <button
              onClick={() => setShowLeaderboard(false)}
              title="Profile"
              className="hover:text-accent"
            >
              {username || "guest"}
            </button>

            <button
              onClick={() => reset()}
              title="Restart"
              className="text-xl hover:text-accent"
            >
              ↻
            </button>
          </nav>

        </header>

        {!username && (
          <div className="mb-10 rounded-lg bg-panel p-8 text-center">
            <h2 className="mb-2 text-2xl font-bold text-text">
              Welcome to type.
            </h2>

            <p className="mb-6 text-sm text-muted">
              Choose a username to start your typing test.
            </p>

            <div className="mx-auto flex max-w-sm gap-3">
              <input
                type="text"
                value={usernameInput}
                onChange={(e) => setUsernameInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") saveUsername();
                }}
                maxLength={16}
                placeholder="Enter username..."
                className="min-w-0 flex-1 rounded-lg bg-background px-4 py-3 text-text outline-none"
              />

              <button
                onClick={saveUsername}
                className="restart-main px-5"
              >
                Start
              </button>
            </div>
          </div>
        )}

        {/* SETTINGS + LIVE STATS */}
        <section className="mb-10 flex flex-wrap items-center justify-between gap-5 rounded-lg bg-panel px-5 py-3">

          {/* LEFT: SETTINGS */}
          <div className="flex flex-wrap items-center gap-x-7 gap-y-3 text-sm">

            <div className="flex items-center gap-3">
              <span className="text-muted">mode</span>

              <button
                onClick={() => reset("time")}
                className={mode === "time" ? "active-setting" : "setting"}
              >
                time
              </button>

              <button
                onClick={() => reset("words")}
                className={mode === "words" ? "active-setting" : "setting"}
              >
                words
              </button>
            </div>

            <span className="hidden text-muted sm:inline">|</span>

            {mode === "time" ? (
              <div className="flex items-center gap-3">
                <span className="text-muted">duration</span>

                {([15, 30, 60, 120] as Duration[]).map((value) => (
                  <button
                    key={value}
                    onClick={() => reset("time", value)}
                    className={duration === value ? "active-setting" : "setting"}
                  >
                    {value}
                  </button>
                ))}
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <span className="text-muted">count</span>

                {([10, 25, 50, 100] as WordCount[]).map((value) => (
                  <button
                    key={value}
                    onClick={() => reset("words", duration, value)}
                    className={wordCount === value ? "active-setting" : "setting"}
                  >
                    {value}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* RIGHT: LIVE STATS */}
          <div className="flex items-center gap-5 sm:gap-7">

            <div className="text-right">
              <p className="stat-label">wpm</p>
              <p className="toolbar-stat">{wpm}</p>
            </div>

            <div className="text-right">
              <p className="stat-label">accuracy</p>
              <p className="toolbar-stat">{accuracy}%</p>
            </div>

            <div className="text-right">
              <p className="stat-label">
                {mode === "time" ? "time left" : "elapsed"}
              </p>
              <p className="toolbar-stat">
                {mode === "time" ? timeLeft : elapsed}s
              </p>
            </div>

          </div>
        </section>

        {/* TYPING AREA */}
        <section
          className="typing-container relative"
          onClick={() => {
            if (username && !finished) {
              inputRef.current?.focus();
            }
          }}
        >
          {finished ? (
            <div className="results">
              <p className="mb-3 text-sm text-accent">test completed</p>
              <h2 className="mb-8 text-4xl font-bold text-text">
                {wpm} <span className="text-xl text-muted">wpm</span>
              </h2>

              <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
                <Result label="accuracy" value={`${accuracy}%`} />
                <Result label="raw" value={`${rawWpm}`} />
                <Result label="characters" value={`${correctChars}/${incorrectChars}`} />
                <Result label="time" value={`${elapsed}s`} />
              </div>

              <button onClick={() => reset()} className="restart-main mt-10">
                ↻ &nbsp; try again
              </button>
            </div>
          ) : (
            <>
              <div
                ref={wordsViewportRef}
                className="typing-viewport"
              >
                <div className="typing-words">
                  {target.split("").map((char, index) => {
                    const typedChar = typed[index];
                    const isCursor = index === typed.length;

                    let color = "word-untyped";

                    if (typedChar !== undefined) {
                      color =
                        typedChar === char
                          ? "word-correct"
                          : "word-error";
                    }
                    return (
                      <span
                        key={index}
                        ref={isCursor ? cursorRef : null}
                        className={`${color} ${isCursor ? "word-cursor blinking-cursor" : ""}`}
                      >
                        {char}
                      </span>
                    );
                  })}
                </div>
              </div>

              <textarea
                ref={inputRef}
                value={typed}
                onChange={(event) => handleTyping(event.target.value)}
                className="typing-capture"
                disabled={finished || !username}
                autoFocus
                spellCheck={false}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                aria-label="Typing test input"
              />

              {!started && typed.length === 0 && (
                <div className="start-hint">
                  click here or start typing
                </div>
              )}
            </>
          )}
        </section>

        {/* PROGRESS */}
        <div className="mt-7 h-1 overflow-hidden rounded-full bg-panel">
          <div
            className="h-full bg-accent transition-all duration-150"
            style={{ width: `${progress}%` }}
          />
        </div>

        {/* KEYBOARD SHORTCUTS */}
        <div className="mt-12 flex flex-wrap justify-center gap-6 text-xs text-muted">
          <span><kbd>tab</kbd> + <kbd>enter</kbd> restart test</span>
          <span><kbd>esc</kbd> restart test</span>
          <span>raw wpm: {rawWpm}</span>
        </div>

        
        {showLeaderboard ? (
          <section className="mt-10">
            <div className="mb-7 flex items-center justify-between">
              <div>
                <p className="text-xs text-accent">type. / rankings</p>
                <h2 className="mt-2 text-2xl font-bold text-text">
                  Leaderboard
                </h2>
              </div>

              <button
                onClick={() => setShowLeaderboard(false)}
                className="setting"
              >
                close ×
              </button>
            </div>

            <div className="overflow-x-auto rounded-lg bg-panel">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border text-muted">
                  <tr>
                    <th className="p-4">rank</th>
                    <th className="p-4">username</th>
                    <th className="p-4">best wpm</th>
                    <th className="p-4">accuracy</th>
                    <th className="p-4">tests</th>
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

                      <td className={
                        entry.username === username
                          ? "p-4 text-accent"
                          : "p-4 text-text"
                      }>
                        {entry.username}
                        {entry.username === username && " (you)"}
                      </td>

                      <td className="p-4 text-accent">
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
                      <td colSpan={5} className="p-8 text-center text-muted">
                        No scores yet. Complete a typing test!
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        ) : (
          <section className="mt-10">
            <div className="mb-6">
              <p className="text-xs text-accent">type. / your profile</p>
              <h2 className="mt-2 text-2xl font-bold text-text">
                {username ? `${username}'s statistics` : "Your statistics"}
              </h2>
            </div>

            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <Result label="tests completed" value={`${personalStats.tests}`} />

              <Result
                label="best wpm"
                value={`${personalStats.bestWpm}`}
              />

              <Result
                label="average wpm"
                value={
                  personalStats.tests
                    ? `${Math.round(personalStats.totalWpm / personalStats.tests)}`
                    : "0"
                }
              />

              <Result
                label="average accuracy"
                value={
                  personalStats.tests
                    ? `${Math.round(personalStats.totalAccuracy / personalStats.tests)}%`
                    : "0%"
                }
              />
            </div>

            <button
              onClick={() => setShowLeaderboard(true)}
              className="restart-main mt-6"
            >
              ♛ &nbsp; view leaderboard
            </button>
          </section>
        )}


        {/* FOOTER */}
        <footer className="mt-24 flex flex-wrap justify-between gap-4 border-t border-border py-7 text-xs text-muted">
          <span>type. — type faster, think better.</span>
          <span>made for keyboard lovers.</span>
        </footer>
      </div>
    </main>
  );
}

function Result({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="stat-label">{label}</p>
      <p className="mt-2 text-2xl font-semibold text-accent">{value}</p>
    </div>
  );
}
