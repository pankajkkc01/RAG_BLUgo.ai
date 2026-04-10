import os
import psycopg2
from psycopg2.extras import RealDictCursor
from datetime import datetime
from dotenv import load_dotenv

# Load .env file so DATABASE_URL is available before any connection is made.
# Without this, os.getenv("DATABASE_URL") returns None and psycopg2
# falls back to system defaults (no password → connection fails).
load_dotenv()

# ─────────────────────────────────────────────────────────────────
# DATABASE_URL — reads the connection string from environment.
#
# LOCAL (your machine with pgAdmin):
#   DATABASE_URL=postgresql://postgres:yourpassword@localhost:5432/blugo_db
#
# RAILWAY (production):
#   Railway sets DATABASE_URL automatically — same variable name.
#   Your code doesn't change at all between local and production.
#
# FORMAT BREAKDOWN:
#   postgresql://  ← protocol (tells psycopg2 this is PostgreSQL)
#   postgres       ← username (default postgres superuser)
#   :yourpassword  ← your pgAdmin password
#   @localhost     ← host (localhost for local, Railway URL for prod)
#   :5432          ← port (PostgreSQL default port)
#   /blugo_db      ← database name (you create this in pgAdmin)
# ─────────────────────────────────────────────────────────────────
DATABASE_URL = os.getenv("DATABASE_URL")


def get_db_connection():
    """
    Opens and returns a new PostgreSQL connection.

    WHY RealDictCursor?
    By default psycopg2 returns rows as plain tuples: (1, "John", "john@email.com")
    With RealDictCursor, rows come back as dicts: {"id": 1, "name": "John", ...}
    This is exactly what sqlite3's row_factory = sqlite3.Row did before.
    Accessing row["name"] is much safer than row[1] (index can break if columns shift).

    WHY open a new connection each time (not a pool)?
    For now, simple is fine. When traffic grows, we'll add connection pooling
    (e.g. psycopg2.pool or SQLAlchemy). That's a production optimization — not needed yet.
    """
    conn = psycopg2.connect(DATABASE_URL, cursor_factory=RealDictCursor)
    return conn


# ═════════════════════════════════════════════════════════════════
# TABLE CREATION — runs once at startup
# "CREATE TABLE IF NOT EXISTS" = safe to run every time, won't
# overwrite existing data. PostgreSQL version of SQLite's same command.
#
# KEY DIFFERENCE FROM SQLITE:
#   SQLite:     INTEGER PRIMARY KEY AUTOINCREMENT
#   PostgreSQL: SERIAL PRIMARY KEY
#   SERIAL is a shortcut for: integer + auto-increment sequence
# ═════════════════════════════════════════════════════════════════

# ─────────────────────────────────────────────────────────────────
# USERS TABLE — new table for JWT auth
# hashed_password: we never store plain text. Only the bcrypt hash.
# email UNIQUE: PostgreSQL enforces no duplicate emails at DB level.
#   This is a constraint — even if our Python code has a bug,
#   the DB will refuse to insert a duplicate email. Defense in depth.
# ─────────────────────────────────────────────────────────────────
def create_users_table():
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS users (
            id               SERIAL PRIMARY KEY,
            name             TEXT NOT NULL,
            email            TEXT UNIQUE NOT NULL,
            phone            TEXT,
            hashed_password  TEXT NOT NULL,
            created_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    conn.commit()
    cursor.close()
    conn.close()


def create_user(name: str, email: str, phone: str, hashed_password: str) -> dict:
    """
    Inserts a new user into the users table.
    RETURNING * — PostgreSQL-specific syntax.
    After INSERT, immediately returns the inserted row.
    Useful to get the auto-generated id and created_at without a second query.
    SQLite has no equivalent — you'd have to do a SELECT after INSERT.
    """
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute(
        '''
        INSERT INTO users (name, email, phone, hashed_password)
        VALUES (%s, %s, %s, %s)
        RETURNING *
        ''',
        (name, email, phone, hashed_password)
    )
    user = dict(cursor.fetchone())
    conn.commit()
    cursor.close()
    conn.close()
    return user


def get_user_by_email(email: str) -> dict | None:
    """
    Looks up a user by email. Returns dict or None if not found.
    Used in:
    - /login: to find user and verify password
    - /me: to confirm user still exists after token decode
    - /signup: to check if email is already taken
    """
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('SELECT * FROM users WHERE email = %s', (email,))
    row = cursor.fetchone()
    cursor.close()
    conn.close()
    return dict(row) if row else None


# ─────────────────────────────────────────────────────────────────
# APPLICATION LOGS TABLE
# ─────────────────────────────────────────────────────────────────
def create_application_logs():
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS application_logs (
            id          SERIAL PRIMARY KEY,
            session_id  TEXT,
            user_query  TEXT,
            gpt_response TEXT,
            model       TEXT,
            created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    conn.commit()
    cursor.close()
    conn.close()


def insert_application_logs(session_id, user_query, gpt_response, model):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute(
        '''
        INSERT INTO application_logs (session_id, user_query, gpt_response, model)
        VALUES (%s, %s, %s, %s)
        ''',
        (session_id, user_query, gpt_response, model)
    )
    conn.commit()
    cursor.close()
    conn.close()


def get_chat_history(session_id):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute(
        '''
        SELECT user_query, gpt_response
        FROM application_logs
        WHERE session_id = %s
        ORDER BY created_at
        ''',
        (session_id,)
    )
    messages = []
    for row in cursor.fetchall():
        messages.extend([
            {"role": "human", "content": row["user_query"]},
            {"role": "ai",    "content": row["gpt_response"]}
        ])
    cursor.close()
    conn.close()
    return messages


# ─────────────────────────────────────────────────────────────────
# DOCUMENT STORE TABLE
# ─────────────────────────────────────────────────────────────────
def create_document_store():
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS document_store (
            id               SERIAL PRIMARY KEY,
            filename         TEXT,
            upload_timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    conn.commit()
    cursor.close()
    conn.close()


def insert_document_record(filename):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute(
        'INSERT INTO document_store (filename) VALUES (%s) RETURNING id',
        (filename,)
    )
    file_id = cursor.fetchone()["id"]
    conn.commit()
    cursor.close()
    conn.close()
    return file_id


def delete_document_record(file_id):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('DELETE FROM document_store WHERE id = %s', (file_id,))
    conn.commit()
    cursor.close()
    conn.close()
    return True


def get_all_documents():
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute(
        'SELECT id, filename, upload_timestamp FROM document_store ORDER BY upload_timestamp DESC'
    )
    documents = cursor.fetchall()
    cursor.close()
    conn.close()
    return [dict(doc) for doc in documents]


# ─────────────────────────────────────────────────────────────────
# FEEDBACK LOGS TABLE
# ─────────────────────────────────────────────────────────────────
def create_feedback_logs():
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS feedback_logs (
            id             SERIAL PRIMARY KEY,
            session_id     TEXT,
            user_query     TEXT,
            model_response TEXT,
            feedback       TEXT,
            created_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    conn.commit()
    cursor.close()
    conn.close()


def insert_feedback_log(session_id, user_query, model_response, feedback):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute(
        '''
        INSERT INTO feedback_logs (session_id, user_query, model_response, feedback)
        VALUES (%s, %s, %s, %s)
        ''',
        (session_id, user_query, model_response, feedback)
    )
    conn.commit()
    cursor.close()
    conn.close()


# ─────────────────────────────────────────────────────────────────
# USER LOGINS TABLE (login event tracking — separate from users table)
# users table = who can log in (identity)
# user_logins table = when did they log in (audit log)
# ─────────────────────────────────────────────────────────────────
def create_user_login_table():
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS user_logins (
            id         SERIAL PRIMARY KEY,
            name       TEXT NOT NULL,
            email      TEXT NOT NULL,
            phone      TEXT NOT NULL,
            login_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    conn.commit()
    cursor.close()
    conn.close()


def insert_user_login(name, email, phone):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute(
        'INSERT INTO user_logins (name, email, phone) VALUES (%s, %s, %s)',
        (name, email, phone)
    )
    conn.commit()
    cursor.close()
    conn.close()


def get_all_logged_users():
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute(
        'SELECT id, name, email, phone, login_time FROM user_logins ORDER BY login_time DESC'
    )
    rows = cursor.fetchall()
    cursor.close()
    conn.close()
    return [dict(row) for row in rows]


# ─────────────────────────────────────────────────────────────────
# ALLOWED USERS TABLE (manual access control — kept for Streamlit)
# ─────────────────────────────────────────────────────────────────
def create_allowed_users_table():
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS allowed_users (
            id    SERIAL PRIMARY KEY,
            name  TEXT,
            email TEXT,
            phone TEXT
        )
    ''')
    conn.commit()
    cursor.close()
    conn.close()


def insert_allowed_users(users):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.executemany(
        'INSERT INTO allowed_users (name, email, phone) VALUES (%s, %s, %s)',
        [(u["name"], u["email"], u["phone"]) for u in users]
    )
    conn.commit()
    cursor.close()
    conn.close()


def delete_allowed_user(email):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('DELETE FROM allowed_users WHERE email = %s', (email,))
    conn.commit()
    cursor.close()
    conn.close()


def is_user_allowed(name, email, phone):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute(
        '''
        SELECT COUNT(*) as cnt FROM allowed_users
        WHERE LOWER(TRIM(name))  = LOWER(TRIM(%s))
          AND LOWER(TRIM(email)) = LOWER(TRIM(%s))
          AND TRIM(phone)        = TRIM(%s)
        ''',
        (name, email, phone)
    )
    count = cursor.fetchone()["cnt"]
    cursor.close()
    conn.close()
    return count > 0


def list_allowed_users():
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('SELECT name, email, phone FROM allowed_users')
    rows = cursor.fetchall()
    cursor.close()
    conn.close()
    return [dict(row) for row in rows]


# ─────────────────────────────────────────────────────────────────
# THREADS TABLE
#
# WHY a separate threads table?
# Right now /chat uses a random session_id (uuid) per conversation.
# That means: no ownership, no names, no way to list "my chats".
# A threads table gives each conversation: an owner (user_id),
# a name (title), and a stable ID to load history from.
#
# FOREIGN KEY user_id → users(id):
# This is a database-level constraint saying "user_id must exist
# in the users table". If you try to insert a thread for a
# user_id that doesn't exist, PostgreSQL will reject it.
# ON DELETE CASCADE: if the user row is deleted, all their
# threads are automatically deleted too. No orphan rows.
# ─────────────────────────────────────────────────────────────────
def create_threads_table():
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS threads (
            id         SERIAL PRIMARY KEY,
            user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            title      TEXT NOT NULL DEFAULT 'New Chat',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    conn.commit()
    cursor.close()
    conn.close()


def create_thread(user_id: int, title: str = "New Chat") -> dict:
    """
    Creates a new thread for a user. Returns the created thread as a dict.
    Called when the user clicks "New Chat" in the frontend sidebar.
    """
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute(
        '''
        INSERT INTO threads (user_id, title)
        VALUES (%s, %s)
        RETURNING *
        ''',
        (user_id, title)
    )
    thread = dict(cursor.fetchone())
    conn.commit()
    cursor.close()
    conn.close()
    return thread


def get_threads_by_user(user_id: int) -> list:
    """
    Returns all threads belonging to a user, newest first.
    This populates the sidebar thread list in the chat page.
    """
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute(
        '''
        SELECT id, user_id, title, created_at
        FROM threads
        WHERE user_id = %s
        ORDER BY created_at DESC
        ''',
        (user_id,)
    )
    threads = [dict(row) for row in cursor.fetchall()]
    cursor.close()
    conn.close()
    return threads


def get_thread_by_id(thread_id: int, user_id: int) -> dict | None:
    """
    Fetches a single thread — but ONLY if it belongs to the given user.
    This is the ownership check: user A cannot access user B's thread
    even if they know the thread_id.
    Returns None if thread doesn't exist OR doesn't belong to user.
    """
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute(
        'SELECT * FROM threads WHERE id = %s AND user_id = %s',
        (thread_id, user_id)
    )
    row = cursor.fetchone()
    cursor.close()
    conn.close()
    return dict(row) if row else None


def update_thread_title(thread_id: int, user_id: int, title: str) -> bool:
    """
    Updates a thread's title. Used for auto-titling from first message.
    WHY pass user_id? So a user can only rename their own threads.
    Returns True if a row was actually updated, False if not found/unauthorized.
    """
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute(
        'UPDATE threads SET title = %s WHERE id = %s AND user_id = %s',
        (title, thread_id, user_id)
    )
    updated = cursor.rowcount > 0  # rowcount = number of rows affected
    conn.commit()
    cursor.close()
    conn.close()
    return updated


def delete_thread(thread_id: int, user_id: int) -> bool:
    """
    Deletes a thread — but only if it belongs to the user.
    Note: chat history in application_logs is NOT deleted here (MVP scope).
    Returns True if a row was actually deleted.
    """
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute(
        'DELETE FROM threads WHERE id = %s AND user_id = %s',
        (thread_id, user_id)
    )
    deleted = cursor.rowcount > 0
    conn.commit()
    cursor.close()
    conn.close()
    return deleted


# ═════════════════════════════════════════════════════════════════
# INIT ALL TABLES — runs when this module is imported
# Order matters: users table first (other tables may reference it later)
# threads table after users (it has a FK → users)
# ═════════════════════════════════════════════════════════════════
create_users_table()
create_threads_table()
create_application_logs()
create_document_store()
create_feedback_logs()
create_user_login_table()
create_allowed_users_table()
