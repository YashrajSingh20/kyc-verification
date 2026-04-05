from fastapi import FastAPI, File, UploadFile, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import shutil
import os
from deepface import DeepFace
import easyocr
from fuzzywuzzy import fuzz
from datetime import datetime

app = FastAPI()

# Enable CORS for React
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Create uploads folder if not exists
UPLOAD_FOLDER = "uploads"
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

# FIX 3: Initialize EasyOCR ONCE at startup (saves 5-15 sec per request)
print("Loading EasyOCR model... (one-time startup cost)")
ocr_reader = easyocr.Reader(['en'], gpu=False)
print("EasyOCR ready.")

# Data Model
class UserUpload(BaseModel):
    name: str
    dob: str
    pan_no: str
    aadhaar_no: str

# FIX 1: Convert DOB to multiple date formats that appear on Indian ID cards
def dob_to_formats(dob_str: str):
    """Returns multiple date format strings to match against OCR text."""
    try:
        dt = datetime.strptime(dob_str, "%Y-%m-%d")
        return [
            dt.strftime("%d/%m/%Y"),   # 01/01/1995 (most common on IDs)
            dt.strftime("%d-%m-%Y"),   # 01-01-1995
            dt.strftime("%d %m %Y"),   # 01 01 1995
            dt.strftime("%Y"),          # 1995 (partial match fallback)
            dob_str,                   # original YYYY-MM-DD
        ]
    except ValueError:
        return [dob_str]

# FIX 1: Score DOB by trying all formats and taking the best match
def best_dob_score(dob_str: str, ocr_text: str) -> int:
    formats = dob_to_formats(dob_str)
    return max(fuzz.partial_ratio(f, ocr_text) for f in formats)

# FIX 2: Clamp face score to [0, 100] — distance can exceed 1 making score negative
def safe_face_score(result: dict) -> float:
    if result['verified']:
        return 100.0
    return max(0.0, 100.0 - result['distance'] * 100.0)

@app.get("/")
def read_root():
    return {"message": "KYC Backend is running!"}

@app.post("/verify")
async def verify_kyc(
    name: str = Form(...),
    dob: str = Form(...),
    pan_no: str = Form(...),
    aadhaar_no: str = Form(...),
    selfie: UploadFile = File(...),
    pan_image: UploadFile = File(...),
    aadhaar_image: UploadFile = File(...)
):
    # 1. Save Files locally
    selfie_path = f"{UPLOAD_FOLDER}/selfie_{selfie.filename}"
    pan_path = f"{UPLOAD_FOLDER}/pan_{pan_image.filename}"
    aadhaar_path = f"{UPLOAD_FOLDER}/aadhaar_{aadhaar_image.filename}"

    with open(selfie_path, "wb") as buffer:
        shutil.copyfileobj(selfie.file, buffer)
    with open(pan_path, "wb") as buffer:
        shutil.copyfileobj(pan_image.file, buffer)
    with open(aadhaar_path, "wb") as buffer:
        shutil.copyfileobj(aadhaar_image.file, buffer)

    try:
        # 2. OCR Text Extraction (using pre-loaded reader)
        pan_text_list = ocr_reader.readtext(pan_path, detail=0)
        aadhaar_text_list = ocr_reader.readtext(aadhaar_path, detail=0)

        pan_text = " ".join(pan_text_list).lower()
        aadhaar_text = " ".join(aadhaar_text_list).lower()

        # 3. Fuzzy Text Matching
        # Name Matching
        name_score_pan = fuzz.partial_ratio(name.lower(), pan_text)
        name_score_aadhaar = fuzz.partial_ratio(name.lower(), aadhaar_text)

        # ID Number Matching
        id_score_pan = fuzz.partial_ratio(pan_no.lower(), pan_text)
        id_score_aadhaar = fuzz.partial_ratio(aadhaar_no.lower(), aadhaar_text)

        # FIX 1: DOB Matching — try all date formats
        dob_score_pan = best_dob_score(dob, pan_text)
        dob_score_aadhaar = best_dob_score(dob, aadhaar_text)

        text_match_avg = (
            name_score_pan + name_score_aadhaar +
            id_score_pan + id_score_aadhaar +
            dob_score_pan + dob_score_aadhaar
        ) / 6

        # 4. Face Verification — FIX 4: use Facenet512 (faster + more accurate than VGG-Face)
        face_match_pan = DeepFace.verify(
            img1_path=selfie_path,
            img2_path=pan_path,
            model_name="Facenet512",
            enforce_detection=False
        )
        face_match_aadhaar = DeepFace.verify(
            img1_path=selfie_path,
            img2_path=aadhaar_path,
            model_name="Facenet512",
            enforce_detection=False
        )

        # FIX 2: Clamp scores to [0, 100]
        face_score_pan = safe_face_score(face_match_pan)
        face_score_aadhaar = safe_face_score(face_match_aadhaar)

        face_match_avg = (face_score_pan + face_score_aadhaar) / 2

        # 5. Final Risk Calculation
        final_score = (text_match_avg * 0.4) + (face_match_avg * 0.6)

        status = "REJECTED"
        if final_score > 65:
            status = "ACCEPTED"
        elif final_score > 50:
            status = "MANUAL_REVIEW"

        return {
            "status": status,
            "risk_score": int(final_score),
            "details": {
                "face_match_avg": int(face_match_avg),
                "text_match_avg": int(text_match_avg),
                "dob_match_score": int((dob_score_pan + dob_score_aadhaar) / 2),
                "name_match_score": int((name_score_pan + name_score_aadhaar) / 2),
                "id_match_score": int((id_score_pan + id_score_aadhaar) / 2),
                "ocr_pan_sample": pan_text[:80]
            }
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))