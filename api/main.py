import os
import shutil
import uuid
import logging
import base64                         # AUDIO FEATURE: needed to encode MP3 bytes → string for JSON transport
from fastapi import FastAPI, File, UploadFile, HTTPException, Depends
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

# ── AUDIO FEATURE: OpenAI client import ───────────────────────────────────────
# OpenAI's Python SDK (>=1.0.0) has a built-in TTS method: client.audio.speech.create()
# We import OpenAI here to use it for Text-to-Speech after the RAG answer is ready.
# No new package needed — already installed via langchain-openai which pulls openai in.
# TO DISABLE: remove this import and the audio block in the /chat endpoint below.
from openai import OpenAI
# ─────────────────────────────────────────────────────────────────────────────

from pydantic_model import (
    QueryInput, QueryResponse, DocumentInfo, DeleteFileRequest,
    UserLogin, FeedbackModel, AllowedUser, AllowedUserList,
    SignupRequest, LoginRequest, TokenResponse,
    ThreadCreate, ThreadResponse
)
from db_utils import (
    insert_application_logs, get_chat_history, get_all_documents,
    insert_document_record, delete_document_record,
    insert_feedback_log, insert_user_login, get_all_logged_users,
    insert_allowed_users, delete_allowed_user, list_allowed_users,
    create_user, get_user_by_email,
    create_thread, get_threads_by_user, get_thread_by_id,
    delete_thread, update_thread_title
)
from auth import hash_password, verify_password, create_access_token, decode_access_token
from chroma_utils import index_document_to_chroma, delete_doc_from_chroma
from langchain_utils import get_rag_chain

# ——— Logging ———————————————————————————————————————————————————————————
logging.basicConfig(filename='app.log', level=logging.INFO)

# ——— App Init ——————————————————————————————————————————————————————————
app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── AUDIO FEATURE: Shared OpenAI client instance ──────────────────────────────
# Reads OPENAI_API_KEY from environment (already in your .env via langchain setup).
# Created once at startup — reused for every TTS call, efficient and thread-safe.
# TO DISABLE: remove this line and the audio block in /chat below.
openai_client = OpenAI()
# ─────────────────────────────────────────────────────────────────────────────


# ——— 1) Chat Endpoint —————————————————————————————————————————————————————
@app.post("/chat", response_model=QueryResponse)
def chat(query_input: QueryInput):
    # ── SESSION ID RESOLUTION ──────────────────────────────────────────────────
    # Two callers use this endpoint:
    #   1. Old Streamlit UI → sends session_id (random uuid string)
    #   2. New Next.js frontend → sends thread_id (integer from threads table)
    #
    # If thread_id is provided, we use it as the session_id (converted to string).
    # This way, chat history in application_logs is scoped to the thread.
    # If not provided, fall back to session_id (Streamlit behaviour unchanged).
    # ──────────────────────────────────────────────────────────────────────────
    if query_input.thread_id is not None:
        session_id = str(query_input.thread_id)
    else:
        session_id = query_input.session_id or str(uuid.uuid4())
    logging.info(f"Session {session_id} Q: {query_input.question}")
    history   = get_chat_history(session_id)
    chain     = get_rag_chain(query_input.model.value)
    answer    = chain.invoke({"input": query_input.question, "chat_history": history})["answer"]
    insert_application_logs(session_id, query_input.question, answer, query_input.model.value)

    # ── AUDIO FEATURE: TTS block ───────────────────────────────────────────────
    # This block runs ONLY when the frontend explicitly sends enable_audio=True.
    # If enable_audio is False (default), this entire block is skipped —
    # the endpoint behaves exactly as before and returns text only.
    #
    # What happens here:
    #   1. Call OpenAI TTS API with the answer text.
    #   2. Model: tts-1 (fast & cheap). Switch to tts-1-hd for higher quality.
    #   3. Voice: "nova" — clear, professional female voice. Options: alloy, echo,
    #      fable, onyx, nova, shimmer. Change to your preference.
    #   4. The API returns raw MP3 bytes. We base64-encode them so they can travel
    #      safely inside a JSON response field (JSON can't carry raw binary).
    #   5. On error: log it and continue — the text answer is still returned,
    #      audio_base64 will simply be None. Never block the text response.
    #
    # TO DISABLE THIS ENTIRELY: delete this entire if-block. Nothing else breaks.
    # ──────────────────────────────────────────────────────────────────────────
    audio_base64 = None
    if query_input.enable_audio:
        try:
            tts_response = openai_client.audio.speech.create(
                model="tts-1",       # tts-1 = fast/cheap | tts-1-hd = high quality
                voice="nova",        # nova = clear female voice; change if preferred
                input=answer
            )
            # .content gives raw MP3 bytes; encode to base64 string for JSON
            audio_base64 = base64.b64encode(tts_response.content).decode("utf-8")
            logging.info(f"Session {session_id}: TTS audio generated successfully.")
        except Exception as e:
            # Non-fatal: log the error but still return the text answer
            logging.error(f"Session {session_id}: TTS failed — {e}")
    # ── END AUDIO FEATURE ─────────────────────────────────────────────────────

    return QueryResponse(answer=answer, session_id=session_id, model=query_input.model, audio_base64=audio_base64)


# ——— 2) Upload & Index Document —————————————————————————————————————————————
@app.post("/upload-doc")
def upload_and_index_document(file: UploadFile = File(...)):
    # 2a) Validate extension
    allowed = ['.pdf', '.docx', '.html']
    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in allowed:
        raise HTTPException(400, f"Unsupported file type: {ext}")

    # 2b) Save to temp
    temp_path = f"temp_{uuid.uuid4().hex}{ext}"
    with open(temp_path, "wb") as buf:
        shutil.copyfileobj(file.file, buf)

    # 2c) Record in SQLite
    file_id = insert_document_record(file.filename)

    # 2d) Move to permanent storage
    os.makedirs("uploaded_docs", exist_ok=True)
    perm_path = os.path.join("uploaded_docs", file.filename)
    shutil.move(temp_path, perm_path)

    # 2e) Index into Chroma (persists internally)
    success = index_document_to_chroma(perm_path, file_id)
    if not success:
        delete_document_record(file_id)
        raise HTTPException(500, "Failed to index document.")

    return {"message": "Uploaded & indexed", "file_id": file_id}


# ——— 3) List & Delete Documents —————————————————————————————————————————————
@app.get("/list-docs", response_model=list[DocumentInfo])
def list_documents():
    return get_all_documents()

@app.post("/delete-doc")
def delete_document(request: DeleteFileRequest):
    ok1 = delete_doc_from_chroma(request.file_id)
    ok2 = delete_document_record(request.file_id)
    return {"deleted_in_chroma": ok1, "deleted_in_db": ok2}


# ——— 4) Feedback & User Logging —————————————————————————————————————————————
@app.post("/log-feedback")
def log_feedback(feedback: FeedbackModel):
    insert_feedback_log(
        feedback.session_id,
        feedback.user_query,
        feedback.model_response,
        feedback.feedback
    )
    return {"message": "Feedback logged"}

@app.post("/log-user")
def log_user(user: UserLogin):
    insert_user_login(user.name, user.email, user.phone)
    return {"message": "User login saved"}

@app.get("/list-users")
def list_users():
    return JSONResponse(content={"users": get_all_logged_users()})


# ——— 5) Allowed-Users Management ————————————————————————————————————————————
@app.post("/add-allowed-users")
def add_allowed_users(user_list: AllowedUserList):
    insert_allowed_users([u.dict() for u in user_list.users])
    return {"message": "Allowed users added"}

@app.post("/delete-allowed-user")
def remove_allowed_user(user: AllowedUser):
    delete_allowed_user(user.email)
    return {"message": f"Deleted allowed user {user.email}"}

@app.get("/list-allowed-users")
def get_allowed_users():
    return {"users": list_allowed_users()}


# ═══════════════════════════════════════════════════════════════════
# JWT AUTH ENDPOINTS
# ═══════════════════════════════════════════════════════════════════

# ─────────────────────────────────────────────────────────────────
# HTTPBearer — FastAPI's built-in helper for reading JWT tokens.
# When you add `Depends(security)` to an endpoint, FastAPI will:
#   1. Look for the "Authorization" header in the incoming request
#   2. Expect it to look like: "Bearer xxxxx.yyyyy.zzzzz"
#   3. Extract the token string and pass it to your function
# If the header is missing, FastAPI auto-returns 403 before your
# function even runs. This is called a "guard" pattern.
# ─────────────────────────────────────────────────────────────────
security = HTTPBearer()


def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """
    This is a FastAPI dependency — a reusable function that runs
    before any protected endpoint.

    HOW Depends() WORKS:
    When you write `Depends(get_current_user)` in an endpoint,
    FastAPI calls get_current_user() first. If it raises an
    HTTPException, the endpoint never runs. If it returns a value,
    that value is passed into your endpoint function as a parameter.

    Think of it like a security guard at a door:
      - Guard checks your ID (token)
      - If valid → lets you in and tells the room who you are
      - If invalid → blocks you at the door with 401

    This pattern is called Dependency Injection — very common in
    FastAPI, Django, Spring (Java), Angular (frontend), and more.
    Learning it here means you understand it everywhere.
    """
    token = credentials.credentials
    payload = decode_access_token(token)

    if payload is None:
        raise HTTPException(status_code=401, detail="Invalid or expired token")

    email = payload.get("sub")
    if not email:
        raise HTTPException(status_code=401, detail="Token missing subject")

    user = get_user_by_email(email)
    if not user:
        raise HTTPException(status_code=401, detail="User no longer exists")

    return user


# ─────────────────────────────────────────────────────────────────
# POST /signup
# ─────────────────────────────────────────────────────────────────
@app.post("/signup", response_model=TokenResponse)
def signup(request: SignupRequest):
    """
    1. Check if email is already taken → 400 if yes
    2. Hash the password → store hash (never plain text)
    3. Create user in DB
    4. Issue JWT token immediately (user is logged in after signup)
    5. Return token to frontend
    """
    existing = get_user_by_email(request.email)
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")

    hashed = hash_password(request.password)
    create_user(request.name, request.email, request.phone, hashed)

    token = create_access_token({"sub": request.email})
    return TokenResponse(access_token=token)


# ─────────────────────────────────────────────────────────────────
# POST /login
# ─────────────────────────────────────────────────────────────────
@app.post("/login", response_model=TokenResponse)
def login(request: LoginRequest):
    """
    1. Find user by email
    2. Verify password against stored hash
    3. If both pass → issue JWT token
    4. Return token

    SECURITY NOTE: We return the same error message whether the email
    doesn't exist OR the password is wrong. This is intentional.
    If we said "email not found" vs "wrong password", attackers could
    use that difference to discover which emails are registered.
    This is called "user enumeration" — a real security vulnerability.
    """
    user = get_user_by_email(request.email)
    if not user or not verify_password(request.password, user["hashed_password"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")

    token = create_access_token({"sub": user["email"]})
    return TokenResponse(access_token=token)


# ─────────────────────────────────────────────────────────────────
# GET /me — protected route example
# Any endpoint with `Depends(get_current_user)` requires a valid token.
# The `current_user` parameter is the dict returned by get_current_user().
# ─────────────────────────────────────────────────────────────────
@app.get("/me")
def get_me(current_user: dict = Depends(get_current_user)):
    """
    Returns the logged-in user's profile.
    Frontend calls this to confirm the token is still valid
    and to get user info (name, email) to display in the UI.
    """
    return {
        "id":    current_user["id"],
        "name":  current_user["name"],
        "email": current_user["email"],
        "phone": current_user["phone"]
    }


# ═══════════════════════════════════════════════════════════════════
# THREAD ENDPOINTS
#
# All three are protected — they all have Depends(get_current_user).
# This means:
#   - No token → FastAPI rejects the request before your code runs
#   - Valid token → get_current_user runs, returns the user dict
#   - Your endpoint receives current_user automatically
#
# WHY all thread operations need auth:
#   Threads are personal. You should only see, create, or delete
#   YOUR threads. The user_id filter in every DB call enforces this.
# ═══════════════════════════════════════════════════════════════════

@app.post("/threads", response_model=ThreadResponse)
def create_new_thread(
    body: ThreadCreate,
    current_user: dict = Depends(get_current_user)
):
    """
    Creates a new chat thread for the logged-in user.
    Frontend calls this when user clicks "New Chat".
    Returns the full thread object (id, title, created_at).
    Frontend uses the returned id to route messages to this thread.
    """
    thread = create_thread(user_id=current_user["id"], title=body.title)
    return thread


@app.get("/threads", response_model=list[ThreadResponse])
def list_threads(current_user: dict = Depends(get_current_user)):
    """
    Returns all threads for the logged-in user, newest first.
    Frontend calls this when the chat page loads to populate the sidebar.

    WHY newest first?
    The most recent conversation is what the user most likely wants to
    continue. Showing newest at the top = less scrolling.
    """
    return get_threads_by_user(user_id=current_user["id"])


@app.delete("/threads/{thread_id}")
def remove_thread(
    thread_id: int,
    current_user: dict = Depends(get_current_user)
):
    """
    Deletes a thread. Only works if the thread belongs to the current user.

    NOTE on {thread_id} in the URL:
    This is a "path parameter" — part of the URL itself.
    e.g. DELETE /threads/42  → thread_id = 42
    FastAPI automatically extracts it and passes it to your function.
    This is the REST convention for identifying a specific resource.
    """
    deleted = delete_thread(thread_id=thread_id, user_id=current_user["id"])
    if not deleted:
        raise HTTPException(status_code=404, detail="Thread not found")
    return {"message": "Thread deleted"}


@app.patch("/threads/{thread_id}/title")
def rename_thread(
    thread_id: int,
    body: ThreadCreate,
    current_user: dict = Depends(get_current_user)
):
    """
    Updates a thread's title.
    Called automatically after the first message in a thread —
    we use the first few words of the question as the thread title.
    Also called if user manually renames a thread (post-MVP UI).

    PATCH vs PUT:
    PUT = replace the entire resource.
    PATCH = update only one field.
    We only update title, so PATCH is the correct HTTP verb here.
    """
    updated = update_thread_title(
        thread_id=thread_id,
        user_id=current_user["id"],
        title=body.title
    )
    if not updated:
        raise HTTPException(status_code=404, detail="Thread not found")
    return {"message": "Title updated"}
