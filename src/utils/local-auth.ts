/**
 * 本地账户系统 — 不依赖邮件验证，纯用户名+密码
 * 密码使用 SHA-256 哈希存储到 localStorage
 */

interface LocalUser {
  username: string;
  passwordHash: string;
  createdAt: string;
}

const STORAGE_KEY = "local_users";

function getUsers(): LocalUser[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveUsers(users: LocalUser[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(users));
}

async function hashPassword(password: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(password + "jiaDangQingBaoJu_salt");
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function localSignUp(username: string, password: string): Promise<{ error?: string }> {
  const users = getUsers();
  if (users.find((u) => u.username === username)) {
    return { error: "该用户名已存在，请直接登录" };
  }
  const passwordHash = await hashPassword(password);
  users.push({ username, passwordHash, createdAt: new Date().toISOString() });
  saveUsers(users);
  return {};
}

export async function localSignIn(username: string, password: string): Promise<{ error?: string }> {
  const users = getUsers();
  const user = users.find((u) => u.username === username);
  if (!user) {
    return { error: "用户名或密码错误" };
  }
  const passwordHash = await hashPassword(password);
  if (passwordHash !== user.passwordHash) {
    return { error: "用户名或密码错误" };
  }
  return {};
}

/** 本地登录成功后存储当前用户信息 */
export function saveLocalSession(username: string) {
  localStorage.setItem("local_user", JSON.stringify({ username, loginAt: new Date().toISOString() }));
}

export function getLocalSession(): { username: string } | null {
  try {
    const raw = localStorage.getItem("local_user");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearLocalSession() {
  localStorage.removeItem("local_user");
}
