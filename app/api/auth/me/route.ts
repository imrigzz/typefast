
import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { findUserById } from "@/lib/users";

export async function GET() {
  try {
    const userId = await getSession();

    if (!userId) {
      return NextResponse.json(
        { user: null },
        {
          status: 401,
          headers: { "Cache-Control": "no-store" },
        }
      );
    }

    const user = await findUserById(userId);

    if (!user) {
      return NextResponse.json(
        { user: null },
        {
          status: 401,
          headers: { "Cache-Control": "no-store" },
        }
      );
    }

    return NextResponse.json(
      {
        user: {
          id: user.id,
          username: user.username,
        },
      },
      {
        headers: { "Cache-Control": "no-store" },
      }
    );
  } catch {
    return NextResponse.json(
      { user: null },
      {
        status: 401,
        headers: { "Cache-Control": "no-store" },
      }
    );
  }
}
