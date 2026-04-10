import os
from datetime import datetime, timedelta
from jose import JWTError, jwt
from passlib.context import CryptContext

# ─────────────────────────────────────────────────────────────────
# SECRET_KEY — the password your server uses to sign JWT tokens.
# If someone gets this key, they can forge tokens for any user.
# So: NEVER hardcode it. ALWAYS read from environment variable.
# In production (Railway), set this as an environment variable.
# ─────────────────────────────────────────────────────────────────
SECRET_KEY = os.getenv("SECRET_KEY", "change-this-in-production")
ALGORITHM  = "HS256"               # Hashing algorithm for JWT signature
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24  # Token valid for 24 hours

# ─────────────────────────────────────────────────────────────────
# CryptContext — this is the password hashing engine.
# scheme="bcrypt" means we use the bcrypt algorithm.
# bcrypt is the industry standard for password hashing because:
#   1. It's a one-way function — you can never reverse it
#   2. It adds a random "salt" automatically — so two users with
#      the same password get different hashes. No rainbow tables.
#   3. It's intentionally slow — makes brute-force attacks hard.
# deprecated="auto" means passlib will auto-upgrade old hashes.
# ─────────────────────────────────────────────────────────────────
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def hash_password(plain_password: str) -> str:
    """
    Takes a plain text password like "mypassword123"
    Returns a hashed string like "$2b$12$Xk9...randomstuff"
    You store the hash in DB — never the plain password.
    """
    return pwd_context.hash(plain_password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """
    At login time: user sends plain password, DB has hashed version.
    This function hashes the plain one and compares — returns True/False.
    You NEVER unhash — you only compare hashes.
    """
    return pwd_context.verify(plain_password, hashed_password)


def create_access_token(data: dict) -> str:
    """
    Creates a JWT token.

    HOW IT WORKS:
    - 'data' is a dict, e.g. {"sub": "user@email.com"}
      "sub" = subject (standard JWT field for who the token belongs to)
    - We add an expiry time ("exp") so the token dies after 24 hours.
    - jwt.encode() signs everything with SECRET_KEY using HS256 algorithm.
    - Result is a string: "xxxxx.yyyyy.zzzzz"
      Part 1 (xxxxx) = header (algorithm info) — base64 encoded
      Part 2 (yyyyy) = payload (your data + exp) — base64 encoded
      Part 3 (zzzzz) = signature — only your server can produce this

    IMPORTANT: Parts 1 & 2 are NOT encrypted — anyone can decode them.
    The signature (part 3) is what makes the token tamper-proof.
    If someone changes the payload, the signature breaks → we reject it.
    """
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)


def decode_access_token(token: str) -> dict | None:
    """
    Verifies and decodes a JWT token.

    HOW IT WORKS:
    - jwt.decode() checks the signature using SECRET_KEY
    - If signature is valid AND token is not expired → returns the payload dict
    - If token is tampered, expired, or invalid → raises JWTError → we return None

    This is how protected routes work:
      Frontend sends token in header → we call this function → get user email back
    """
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        return payload
    except JWTError:
        return None
