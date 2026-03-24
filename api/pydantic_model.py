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
    session_id: str = Field(default=None)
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

