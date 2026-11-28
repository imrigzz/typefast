import { NextResponse } from "next/server";
import { createUser } from "@/lib/users";
import { createSession } from "@/lib/session";

export async function POST(request: Request) {
  try {
    const { username, password } = await request.json();

    const cleanUsername = username?.trim();

    if (
      !cleanUsername ||
      cleanUsername.length < 3 ||
      cleanUsername.length > 16
    ) {
      return NextResponse.json(
        { error: "Username must be 3–16 characters" },
        { status: 400 }
      );
    }

    if (!/^[a-zA-Z0-9_]+$/.test(cleanUsername)) {
      return NextResponse.json(
        { error: "Use only letters, numbers and underscores" },
        { status: 400 }
      );
    }

    if (
      typeof password !== "string" ||
      password.length < 8 ||
      password.length > 72
    ) {
      return NextResponse.json(
        { error: "Password must be 8–72 characters" },
        { status: 400 }
      );
    }

    const user = await createUser(cleanUsername, password);

    await createSession(user.id);

    return NextResponse.json({
      success: true,
      username: user.username,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "";

    return NextResponse.json(
      {
        error:
          message === "Username already exists"
            ? message
            : "Registration failed",
      },
      {
        status: message === "Username already exists" ? 409 : 500,
      }
    );
  }
}