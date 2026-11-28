
import { NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";

import { getSession } from "@/lib/session";
import { findUserById } from "@/lib/users";

const DATA_DIR = path.join(process.cwd(), "data");
const FILE_PATH = path.join(DATA_DIR, "leaderboard.json");

type LeaderboardEntry = {
  username: string;
  bestWpm: number;
  accuracy: number;
  tests: number;
};

async function readLeaderboard(): Promise<LeaderboardEntry[]> {
  try {
    const data = await fs.readFile(FILE_PATH, "utf-8");
    return JSON.parse(data);
  } catch {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(FILE_PATH, "[]", "utf-8");
    return [];
  }
}

export async function GET() {
  const leaderboard = await readLeaderboard();

  return NextResponse.json(leaderboard.slice(0, 100));
}

export async function POST(request: Request) {
  try {
    // 1. Verify login session
    const userId = await getSession();

    if (!userId) {
      return NextResponse.json(
        { error: "Login required to save results" },
        { status: 401 }
      );
    }

    // 2. Verify user exists
    const user = await findUserById(userId);

    if (!user) {
      return NextResponse.json(
        { error: "Invalid session" },
        { status: 401 }
      );
    }

    // 3. Read result data
    const body = await request.json();

    // Use authenticated username, not client-provided username
    const username = user.username;

    const bestWpm = Number(body.bestWpm);
    const accuracy = Number(body.accuracy);

    if (
      !Number.isFinite(bestWpm) ||
      !Number.isFinite(accuracy) ||
      bestWpm < 0 ||
      bestWpm > 300 ||
      accuracy < 0 ||
      accuracy > 100
    ) {
      return NextResponse.json(
        { error: "Invalid leaderboard entry" },
        { status: 400 }
      );
    }

    // 4. Read leaderboard
    const leaderboard = await readLeaderboard();

    const existing = leaderboard.find(
      (entry) =>
        entry.username.toLowerCase() === username.toLowerCase()
    );

    const updated: LeaderboardEntry = {
      username: existing?.username || username,
      bestWpm: Math.max(existing?.bestWpm || 0, bestWpm),
      accuracy:
        bestWpm >= (existing?.bestWpm || 0)
          ? accuracy
          : existing?.accuracy || accuracy,
      tests: (existing?.tests || 0) + 1,
    };

    // 5. Update user entry
    const nextLeaderboard = leaderboard.filter(
      (entry) =>
        entry.username.toLowerCase() !== username.toLowerCase()
    );

    nextLeaderboard.push(updated);

    // 6. Sort by best WPM
    nextLeaderboard.sort(
      (a, b) => b.bestWpm - a.bestWpm
    );

    // 7. Calculate rank
    const rank =
      nextLeaderboard.findIndex(
        (entry) =>
          entry.username.toLowerCase() === username.toLowerCase()
      ) + 1;

    // 8. Save leaderboard
    await fs.mkdir(DATA_DIR, { recursive: true });

    await fs.writeFile(
      FILE_PATH,
      JSON.stringify(nextLeaderboard, null, 2),
      "utf-8"
    );

    return NextResponse.json({
      rank,
      entry: updated,
      leaderboard: nextLeaderboard.slice(0, 100),
    });

  } catch (error) {
    console.error("Leaderboard error:", error);

    return NextResponse.json(
      { error: "Could not save leaderboard" },
      { status: 500 }
    );
  }
}
