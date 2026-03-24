import streamlit as st
from api_utils import get_api_response, send_feedback
from PIL import Image

# ── AUDIO FEATURE: base64 import ──────────────────────────────────────────────
# The backend returns audio as a base64-encoded string (safe for JSON transport).
# We decode it back to raw bytes here so st.audio() can play it.
# TO DISABLE: remove this import and the audio playback block below.
import base64
# ─────────────────────────────────────────────────────────────────────────────

# Load avatars
user_avatar = Image.open("query_logo.jpg")           # e.g. a rectangular icon with 'Y' or 'YOU'
assistant_avatar = Image.open("blugo_response.png")  

def display_chat_interface():
    # Show message history
    for message in st.session_state.messages:
        avatar = user_avatar if message["role"] == "user" else assistant_avatar
        with st.chat_message(message["role"], avatar=avatar):
            st.markdown(message["content"])

    # Chat input
    if prompt := st.chat_input("Ask me anything about growing your business..."):
        st.session_state.messages.append({"role": "user", "content": prompt})
        st.session_state.last_query = prompt

        with st.chat_message("user", avatar=user_avatar):
            st.markdown(prompt)

        with st.spinner("Thinking..."):
            # ── AUDIO FEATURE: pass enable_audio flag from session state ──────
            # session_state["enable_audio"] is set by the sidebar toggle in streamlit_app.py.
            # If the toggle doesn't exist yet (e.g. on first load), .get() returns False safely.
            # TO DISABLE: replace this line with the original call without enable_audio.
            enable_audio = st.session_state.get("enable_audio", False)
            response = get_api_response(prompt, st.session_state.session_id, st.session_state.model, enable_audio=enable_audio)
            # ── END AUDIO FEATURE ─────────────────────────────────────────────

            if response:
                st.session_state.session_id = response.get("session_id")
                answer = response["answer"]
                st.session_state.last_answer = answer
                st.session_state.messages.append({"role": "assistant", "content": answer})

                with st.chat_message("assistant", avatar=assistant_avatar):
                    st.markdown(answer)

                    # ── AUDIO FEATURE: audio playback block ───────────────────
                    # Checks if backend returned audio (it only does when enable_audio=True).
                    # Decodes base64 string → raw MP3 bytes → st.audio() plays it inline.
                    # autoplay=True starts playing automatically without user clicking play.
                    # format="audio/mp3" tells the browser the codec so it renders correctly.
                    # The player appears directly under the text response — clean and contextual.
                    #
                    # Why inside the chat message block:
                    #   So the audio player is visually attached to the assistant's bubble,
                    #   not floating separately below. Better UX.
                    #
                    # TO DISABLE: delete this entire if-block. Text response is unaffected.
                    # ──────────────────────────────────────────────────────────
                    audio_b64 = response.get("audio_base64")
                    if audio_b64:
                        audio_bytes = base64.b64decode(audio_b64)
                        st.audio(audio_bytes, format="audio/mp3", autoplay=True)
                    # ── END AUDIO FEATURE ─────────────────────────────────────

    # Feedback form
    if "last_answer" in st.session_state:
        with st.expander("Was this response helpful?"):
            with st.form(key=f"feedback_form_{len(st.session_state.messages)}"):
                feedback = st.radio("Your Feedback", ["Good", "Bad"])
                comments = st.text_area("✍️ Help us improve by sharing your thoughts (required if you select 'Bad')", height=100)
                submit = st.form_submit_button("Submit Feedback")

                if submit:
                    if feedback == "Bad" and len(comments.strip()) < 10:
                        st.warning("⚠️ Please provide some written feedback so we can understand the issue.")
                    else:
                        full_feedback = f"{feedback}: {comments.strip()}" if comments.strip() else feedback
                        success = send_feedback(
                            session_id=st.session_state.session_id,
                            user_query=st.session_state.last_query,
                            model_response=st.session_state.last_answer,
                            feedback=full_feedback
                        )
                        if success:
                            st.success("✅ Thank you! Your feedback has been submitted.")
                        else:
                            st.error("❌ Failed to submit feedback. Please try again.")

