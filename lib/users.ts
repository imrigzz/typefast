import fs from "fs/promises";
import path from "path";
import bcrypt from "bcryptjs";
import { randomUUID } from "crypto";

export type User = {
  id: string;
  username: string;
  passwordHash: string;
  createdAt: string;
};

const USERS_FILE = path.join(
  process.cwd(),
  "src/data/users.json"
);

async function readUsers(): Promise<User[]> {
  try {
    const data = await fs.readFile(USERS_FILE, "utf8");
    return JSON.parse(data);
  } catch {
    await fs.mkdir(path.dirname(USERS_FILE), {
      recursive: true,
    });

    await fs.writeFile(USERS_FILE, "[]");
    return [];
  }
}

async function writeUsers(users: User[]) {
  await fs.writeFile(
    USERS_FILE,
    JSON.stringify(users, null, 2)
  );
}

export async function findUser(username: string) {
  const users = await readUsers();

  return users.find(
    (user) =>
      user.username.toLowerCase() === username.toLowerCase()
  );
}

export async function createUser(
  username: string,
  password: string
) {
  const users = await readUsers();

  const exists = users.some(
    (user) =>
      user.username.toLowerCase() === username.toLowerCase()
  );

  if (exists) {
    throw new Error("Username already exists");
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const user: User = {
    id: randomUUID(),
    username,
    passwordHash,
    createdAt: new Date().toISOString(),
  };

  users.push(user);

  await writeUsers(users);

  return user;
}

export async function verifyPassword(
  password: string,
  passwordHash: string
) {
  return bcrypt.compare(password, passwordHash);
}

export async function findUserById(id: string) {
  const users = await readUsers();
  return users.find((user) => user.id === id);
}