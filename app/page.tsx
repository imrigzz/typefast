
"use client";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";

import {WORDS} from '@/data/wordbank'

const PENDING_RESULT_KEY = "type_pending_result";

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
  const isGuest = !username;
  const [restoredResult, setRestoredResult] = useState<any>(null);

  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [achievedRank, setAchievedRank] = useState<number | null>(null);
  const [rankLoading, setRankLoading] = useState(false);

  const [shake, setShake] = useState(false);
  const shakeTimeoutRef = useRef<number | null>(null);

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

  // Values to display (restored result takes priority)
  const displayWpm = restoredResult?.wpm ?? wpm;
  const displayAccuracy = restoredResult?.accuracy ?? accuracy;
  const displayRawWpm = restoredResult?.rawWpm ?? rawWpm;

  const displayCorrectChars =
    restoredResult?.correctChars ?? correctChars;

  const displayIncorrectChars =
    restoredResult?.incorrectChars ?? incorrectChars;

  const displayElapsed = restoredResult?.elapsed ?? elapsed;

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
      setAchievedRank(null);
      setRankLoading(false);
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

    // Detect newly typed incorrect characters
    const hasMistake =
      clean.length > typed.length &&
      clean
        .slice(typed.length)
        .split("")
        .some(
          (char, index) =>
            char !== target[typed.length + index]
        );

    if (hasMistake) {
      setShake(true);

      if (shakeTimeoutRef.current !== null) {
        window.clearTimeout(shakeTimeoutRef.current);
      }

      shakeTimeoutRef.current = window.setTimeout(() => {
        setShake(false);
      }, 180);
    }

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
    if (!username) return;

    const saved = sessionStorage.getItem(
      PENDING_RESULT_KEY
    );

    if (!saved) return;

  try {
    const result = JSON.parse(saved);

    setRestoredResult(result);
    setFinished(true);

    sessionStorage.removeItem(PENDING_RESULT_KEY);
  } catch {
      sessionStorage.removeItem(PENDING_RESULT_KEY);
    }
  }, [username]);

  useEffect(() => {
    const timer = setTimeout(() => {
      inputRef.current?.focus();
    }, 100);

    return () => clearTimeout(timer);
  }, []);


  useEffect(() => {
    async function checkAuth() {
      try {
        const res = await fetch("/api/auth/me", {
          cache: "no-store",
        });

        if (!res.ok) {
          setUsername("");
          return;
        }

        const data = await res.json();
        setUsername(data.user?.username || "");
      } catch {
        setUsername("");
      }
    }

    checkAuth();

    const handlePageShow = () => {
      checkAuth();
    };

    window.addEventListener("pageshow", handlePageShow);

    return () => {
      window.removeEventListener("pageshow", handlePageShow);
    };
  }, []);


  useEffect(() => {
    async function loadData() {
      try {
        // Load leaderboard
        const res = await fetch("/api/leaderboard");

        if (res.ok) {
          const data = await res.json();
          setLeaderboard(data);
        }

        // Load personal statistics
        const savedStats = localStorage.getItem(STATS_KEY);

        if (savedStats) {
          try {
            setPersonalStats(JSON.parse(savedStats));
          } catch {
            console.warn("Invalid saved statistics.");
            localStorage.removeItem(STATS_KEY);
          }
        }
      } catch (error) {
        console.error("Could not load application data:", error);
      }
    }

    loadData();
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

  

  useLayoutEffect(() => {
    const viewport = wordsViewportRef.current;
    const cursor = cursorRef.current;

    if (!viewport || !cursor) return;

    const currentChar = viewport.querySelector<HTMLElement>(
      `[data-char-index="${typed.length}"]`
    );

    const previousChar = viewport.querySelector<HTMLElement>(
      `[data-char-index="${typed.length - 1}"]`
    );

    const anchor = currentChar || previousChar;

    if (!anchor) return;

    const viewportRect = viewport.getBoundingClientRect();
    const charRect = anchor.getBoundingClientRect();

    const left = currentChar
      ? charRect.left - viewportRect.left + viewport.scrollLeft
      : charRect.right - viewportRect.left + viewport.scrollLeft;

    const top =
      charRect.top - viewportRect.top + viewport.scrollTop;

    cursor.style.transform = `translate3d(${left}px, ${top}px, 0)`;
    cursor.style.height = `${charRect.height}px`;
  }, [typed, target]);


  useEffect(() => {
    if (
      !finished ||
      !username ||
      savedRunRef.current ||
      restoredResult
    ) return;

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

    // Save personal stats
    localStorage.setItem(STATS_KEY, JSON.stringify(nextStats));

    // Start leaderboard rank calculation
    setRankLoading(true);
    setAchievedRank(null);

    fetch("/api/leaderboard", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        bestWpm: finalWpm,
        accuracy,
      }),
    })
      .then((res) => {
        if (!res.ok) throw new Error("Leaderboard save failed");
        return res.json();
      })
      .then((data) => {
        setLeaderboard(data.leaderboard);
        setAchievedRank(data.rank);
      })
      .catch((error) => {
        console.error(error);
      })
      .finally(() => {
        setRankLoading(false);
      });

  }, [
    finished,
    username,
    testStart,
    elapsed,
    correctChars,
    accuracy,
  ]);

  useEffect(() => {
    if (!username || !restoredResult || savedRunRef.current) {
      return;
    }

    savedRunRef.current = true;

    async function savePendingResult() {
      setRankLoading(true);

      try {
        const res = await fetch("/api/leaderboard", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            bestWpm: restoredResult.wpm,
            accuracy: restoredResult.accuracy,
          }),
        });

        if (!res.ok) {
          throw new Error("Could not save result");
        }

        const data = await res.json();

        setAchievedRank(data.rank);
        setLeaderboard(data.leaderboard);
      } catch (error) {
        console.error(error);
        savedRunRef.current = false;
      } finally {
        setRankLoading(false);
      }
    }

    savePendingResult();
  }, [username, restoredResult]);

  const displayedTime =
    mode === "time"
      ? timeLeft
      : elapsed;

  const currentWordIndex = typed.split(" ").length - 1;


  return (
  <main
    className={`min-h-dvh w-full px-5 md:px-8 ${
      shake ? "screen-shake" : ""
    }`}
  >
    <div className="mx-auto flex min-h-dvh w-full max-w-[2200px] flex-col">

        {/* NAVIGATION */}
        <header className="flex h-24 items-center justify-between">
          <a href="/" className="flex items-center gap-2">
            <span className="text-3xl font-bold tracking-tight text-accent">
              type<span className="text-text">Fast</span>
            </span>
            <span className="hidden text-xs text-muted sm:block">
              the typing test
            </span>
          </a>


          <nav className="flex items-center gap-5 text-muted">
            <Link
              href="/leaderboard"
              title="Leaderboard"
              className="hover:text-accent"
            >
              <span className="text-lg">♛</span>
            </Link>

            {username ? (
              <>
                <span className="text-sm text-muted">
                  {username}
                </span>

                <button
                  onClick={async () => {
                    try {
                      const res = await fetch("/api/auth/logout", {
                        method: "POST",
                        cache: "no-store",
                      });

                      if (!res.ok) {
                        throw new Error("Logout failed");
                      }

                      setUsername("");
                      setRestoredResult(null);
                      reset();

                      window.location.replace("/");
                    } catch (error) {
                      console.error("Logout failed:", error);
                    }
                  }}

                  className="hover:text-accent"
                >
                  logout
                </button>
              </>
            ) : (
              <Link
                href="/login"
                className="hover:text-accent"
              >
                guest · login
              </Link>
            )}

            <button
              onClick={() => reset()}
              title="Restart"
              className="text-xl hover:text-accent"
            >
              ↻
            </button>
          </nav>

        </header>

        {/* SETTINGS + LIVE STATS */}
        {!finished && (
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
        )}


        <div className="flex flex-1 flex-col justify-center py-8"
             onClick={() => inputRef.current?.focus()}
        >

          {/* TYPING AREA */}
          <section
            className="typing-container relative"
            onClick={() => {
              if (!finished) {
                inputRef.current?.focus();
              }
            }}
          >


          {finished ? (
            <div className="results results-split">

              {/* LEFT: WPM */}
              <div className="result-left">
                <p className="result-label">your speed</p>

                <div className="result-wpm">
                  {displayWpm}
                  <span>wpm</span>
                </div>
              </div>

              {/* RIGHT: RANK + TEST STATISTICS */}
              <div className="result-right">

                {/* TOP: GLOBAL RANK */}
                <div className="result-rank-section">
                  <p className="result-label">global rank</p>

                  {username ? (
                    <>
                      {rankLoading ? (
                        <strong className="result-rank-value">...</strong>
                      ) : achievedRank !== null ? (
                        <strong className="result-rank-value">
                          #{achievedRank}
                        </strong>
                      ) : (
                        <strong className="result-rank-value">--</strong>
                      )}

                      <span className="result-rank-caption">
                        {rankLoading ? "calculating rank..." : "worldwide"}
                      </span>
                    </>
                  ) : (
                    <>
                      <strong className="result-rank-value">
                        Guest
                      </strong>

                      <span className="result-rank-caption">
                        Login to appear on the leaderboard
                      </span>
                    </>
                  )}
                </div>

                {/* BOTTOM: CURRENT TEST STATISTICS */}
                <div className="result-test-section">

                  <p className="result-label">test details</p>

                  <div className="result-statistics">

                    <div className="result-stat-item">
                      <span>accuracy</span>
                      <strong>{displayAccuracy}%</strong>
                    </div>

                    <div className="result-stat-item">
                      <span>raw</span>
                      <strong>{displayRawWpm}</strong>
                    </div>

                    <div className="result-stat-item">
                      <span>characters</span>
                      <strong>{displayCorrectChars}/{displayIncorrectChars}</strong>
                    </div>

                    <div className="result-stat-item">
                      <span>time</span>
                      <strong>{displayElapsed}s</strong>
                    </div>

                  </div>
                </div>

              </div>

              {/* ACTIONS */}
              <div className="result-actions">

                <button
                  onClick={() => reset()}
                  className="result-retry-button"
                >
                  ↻ &nbsp; try again
                </button>

                {username ? (
                  <Link
                    href="/leaderboard"
                    className="result-leaderboard-button"
                  >
                    view leaderboard →
                  </Link>
                ) : (

                  <button
                    className="result-leaderboard-button"
                    onClick={() => {
                      const result = {
                        wpm,
                        rawWpm,
                        accuracy,
                        correctChars,
                        incorrectChars,
                        elapsed,
                        mode,
                        duration,
                        wordCount,
                      };

                      sessionStorage.setItem(
                        PENDING_RESULT_KEY,
                        JSON.stringify(result)
                      );

                      window.location.href = "/login";
                    }}
                  >
                    login to save result →
                  </button>

                )}

              </div>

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
                        data-char-index={index}
                        className={color}
                      >
                        {char}
                      </span>
                    );
                  })}
                </div>

                <span
                  ref={cursorRef}
                  className="typing-cursor blinking-cursor"
                />
                </div>

                <textarea
                  ref={inputRef}
                  value={typed}
                  onChange={(event) => handleTyping(event.target.value)}
                  className="typing-capture"
                  disabled={finished}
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

        </div>
        {!finished && (
          <>
            {/* PROGRESS */}
            <div className="mt-7 h-1 overflow-hidden rounded-full bg-panel">
              <div
                className="h-full bg-accent transition-all duration-150"
                style={{ width: `${progress}%` }}
              />
            </div>


          </>
        )}

        {/* KEYBOARD SHORTCUTS */}
        <div className="mt-12 flex flex-wrap justify-center gap-6 text-xs text-muted">
          <span><kbd>tab</kbd> + <kbd>enter</kbd> restart test</span>
          <span><kbd>esc</kbd> restart test</span>
          <span>raw wpm: {rawWpm}</span>
        </div>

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
