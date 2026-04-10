from pydantic import BaseModel, Field
from enum import Enum
from datetime import datetime

# ── AUDIO FEATURE: Optional import for type hint only ──────────────────────────
# The Optional type allows fields to be None by default.
# This is needed because audio is not always requested — it's an opt-in feature.
from typing import Optional
# ───────────────────────────────────────────────────────────────────────────────

class ModelName(str, Enum):
    GPT4_O = "gpt-4o"
    GPT4_O_MINI = "gpt-4o-mini"

class QueryInput(BaseModel):
    question: str
    session_id: str = Field(default=None)   # kept for backward-compat with Streamlit
    thread_id: Optional[int] = Field(default=None)  # new: used by Next.js frontend
    model: ModelName = Field(default=ModelName.GPT4_O_MINI)

    # ── AUDIO FEATURE: New field added to QueryInput ───────────────────────────
    # When the frontend sends enable_audio=True, the backend will call OpenAI TTS.
    # Default is False so existing behaviour is completely unchanged if not sent.
    # TO DISABLE: remove this field and the audio logic in main.py /chat endpoint.
    enable_audio: bool = Field(default=False)
    # ──────────────────────────────────────────────────────────────────────────

class QueryResponse(BaseModel):
    answer: str
    session_id: str
    model: ModelName

    # ── AUDIO FEATURE: New field added to QueryResponse ───────────────────────
    # Returns base64-encoded MP3 audio string when audio was requested.
    # Returns None when audio was not requested (enable_audio=False).
    # Frontend checks: if audio_base64 is present → play it, else → text only.
    # TO DISABLE: remove this field and nothing breaks — field is Optional.
    audio_base64: Optional[str] = Field(default=None)
    # ──────────────────────────────────────────────────────────────────────────

class DocumentInfo(BaseModel):
    id: int
    filename: str
    upload_timestamp: datetime

class DeleteFileRequest(BaseModel):
    file_id: int

class FeedbackModel(BaseModel):
    session_id: str
    user_query: str
    model_response: str
    feedback: str  


class UserLogin(BaseModel):
    name: str
    email: str
    phone: str

from pydantic import BaseModel
from typing import List

class AllowedUser(BaseModel):
    name: str
    email: str
    phone: str

class AllowedUserList(BaseModel):
    users: List[AllowedUser]


# ─────────────────────────────────────────────────────────────────
# JWT AUTH MODELS
# ─────────────────────────────────────────────────────────────────

class SignupRequest(BaseModel):
    """
    Data the frontend sends when a new user registers.
    password: plain text — we hash it immediately in the endpoint.
    We NEVER store this plain value anywhere.
    """
    name: str
    email: str
    phone: str
    password: str


class LoginRequest(BaseModel):
    """
    Data the frontend sends at login.
    We look up the user by email, then verify password against stored hash.
    """
    email: str
    password: str


class TokenResponse(BaseModel):
    """
    What we send back after successful signup or login.
    access_token: the JWT string — frontend stores this and sends it
                  in every future request header as:
                  Authorization: Bearer <access_token>
    token_type: always "bearer" — this is the HTTP auth standard name.
    """
    access_token: str
    token_type: str = "bearer"


# ─────────────────────────────────────────────────────────────────
# THREAD MODELS
# ─────────────────────────────────────────────────────────────────

class ThreadCreate(BaseModel):
    """
    Body sent when creating a new thread.
    title is optional — defaults to "New Chat".
    The frontend can send a title immediately, or we auto-title
    from the first message later and update it.
    """
    title: str = "New Chat"


class ThreadResponse(BaseModel):
    """
    Shape of a thread returned to the frontend.
    id: used by frontend to send messages to the correct thread.
    created_at: used to sort threads in sidebar (newest first).
    """
    id: int
    user_id: int
    title: str
    created_at: datetime

