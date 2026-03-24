import os
import shutil
import uuid
import logging
import base64                         # AUDIO FEATURE: needed to encode MP3 bytes → string for JSON transport
from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.responses import JSONResponse

# ── AUDIO FEATURE: OpenAI client import ───────────────────────────────────────
# OpenAI's Python SDK (>=1.0.0) has a built-in TTS method: client.audio.speech.create()
# We import OpenAI here to use it for Text-to-Speech after the RAG answer is ready.
# No new package needed — already installed via langchain-openai which pulls openai in.
# TO DISABLE: remove this import and the audio block in the /chat endpoint below.
from openai import OpenAI
# ─────────────────────────────────────────────────────────────────────────────

from pydantic_model import (
    QueryInput, QueryResponse, DocumentInfo, DeleteFileRequest,
    UserLogin, FeedbackModel, AllowedUser, AllowedUserList
)
from db_utils import (
    insert_application_logs, get_chat_history, get_all_documents,
    insert_document_record, delete_document_record,
    insert_feedback_log, insert_user_login, get_all_logged_users,
    insert_allowed_users, delete_allowed_user, list_allowed_users
)
from chroma_utils import index_document_to_chroma, delete_doc_from_chroma
from langchain_utils import get_rag_chain

# ——— Logging ———————————————————————————————————————————————————————————
logging.basicConfig(filename='app.log', level=logging.INFO)

# ——— App Init ——————————————————————————————————————————————————————————
app = FastAPI()

# ── AUDIO FEATURE: Shared OpenAI client instance ──────────────────────────────
# Reads OPENAI_API_KEY from environment (already in your .env via langchain setup).
# Created once at startup — reused for every TTS call, efficient and thread-safe.
# TO DISABLE: remove this line and the audio block in /chat below.
openai_client = OpenAI()
# ─────────────────────────────────────────────────────────────────────────────


# ——— 1) Chat Endpoint —————————————————————————————————————————————————————
@app.post("/chat", response_model=QueryResponse)
def chat(query_input: QueryInput):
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
