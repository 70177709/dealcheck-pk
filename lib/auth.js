import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

export const AUTH_COOKIE_NAME = "dealcheck_session";
const BCRYPT_COST = 10;
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

function getAuthSecretKey() {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error("AUTH_SECRET environment variable is missing or too short.");
  }
  return new TextEncoder().encode(secret);
}

export function getAuthCookieOptions(maxAge = SESSION_MAX_AGE_SECONDS) {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  };
}

export async function hashPassword(password) {
  return bcrypt.hash(password, BCRYPT_COST);
}

export async function verifyPassword(password, passwordHash) {
  if (!password || !passwordHash) {
    return false;
  }
  return bcrypt.compare(password, passwordHash);
}

export async function signAuthToken(user) {
  const secretKey = getAuthSecretKey();
  const id = String(user.id || user._id);

  return new SignJWT({
    id,
    name: String(user.name),
    email: String(user.email),
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(id)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(secretKey);
}

export async function verifyAuthToken(token) {
  if (!token) {
    return null;
  }

  const secretKey = getAuthSecretKey();
  const { payload } = await jwtVerify(token, secretKey, {
    algorithms: ["HS256"],
  });

  if (!payload?.id || !payload?.name || !payload?.email) {
    return null;
  }

  return {
    id: String(payload.id),
    name: String(payload.name),
    email: String(payload.email),
  };
}

export async function setAuthCookie(token) {
  const cookieStore = await cookies();
  cookieStore.set(AUTH_COOKIE_NAME, token, getAuthCookieOptions());
}

export async function clearAuthCookie() {
  const cookieStore = await cookies();
  cookieStore.set(AUTH_COOKIE_NAME, "", getAuthCookieOptions(0));
}

export async function getCurrentUser() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;
    if (!token) {
      return null;
    }
    return await verifyAuthToken(token);
  } catch {
    return null;
  }
}

export function serializeUser(user) {
  return {
    id: String(user._id || user.id),
    name: user.name,
    email: user.email,
    city: user.city || "",
    preferredLanguage: user.preferredLanguage || "en",
    createdAt: user.createdAt,
  };
}
