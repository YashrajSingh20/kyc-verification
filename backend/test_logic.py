"""
Diagnostic test: simulates what the backend does with text/score logic.
Run with: python test_logic.py
"""
from fuzzywuzzy import fuzz

# ---- Simulate realistic OCR output from a PAN card ----
# OCR is messy — it won't output perfectly formatted dates
pan_text = "income tax department govt of india permanent account number abcde1234f john doe 01/01/1995"
aadhaar_text = "government of india john doe dob 01/01/1995 1234 5678 9012"

# ---- What the user types ----
name = "John Doe"
dob = "1995-01-01"     # YYYY-MM-DD format from the HTML date input
pan_no = "ABCDE1234F"
aadhaar_no = "123456789012"

print("=" * 55)
print("CURRENT LOGIC PROBLEMS")
print("=" * 55)

# --- BUG 1: DOB format mismatch ---
# User types 1995-01-01 but IDs show 01/01/1995 or 01-01-1995
dob_score_pan = fuzz.partial_ratio(str(dob), pan_text)
dob_score_aadhaar = fuzz.partial_ratio(str(dob), aadhaar_text)
print(f"\n[BUG 1] DOB format mismatch:")
print(f"  User input DOB:  '{dob}'  (YYYY-MM-DD)")
print(f"  ID card DOB:     '01/01/1995'  (DD/MM/YYYY)")
print(f"  DOB score PAN:     {dob_score_pan}   <-- Should be ~100, is low!")
print(f"  DOB score Aadhaar: {dob_score_aadhaar}")

# --- BUG 2: Face score formula can go negative ---
print(f"\n[BUG 2] Face score can go NEGATIVE:")
fake_distance = 1.5   # distance > 1 is possible in cosine metric
bad_face_score = 100 - fake_distance * 100
print(f"  If DeepFace distance = {fake_distance}, score = {bad_face_score}  <-- NEGATIVE!")

# --- BUG 3: EasyOCR re-initialized on every request (SLOW) ---
print(f"\n[BUG 3] EasyOCR initialized inside request handler:")
print(f"  easyocr.Reader(['en']) loads a neural net model every single request.")
print(f"  This adds ~5-15 seconds of load time per verification.")

# --- BUG 4: Aadhaar stored as 12-digit run-on, ID has spaces ---
id_score_aadhaar = fuzz.partial_ratio(aadhaar_no.lower(), aadhaar_text)
aadhaar_with_spaces = "1234 5678 9012"
id_score_spaced = fuzz.partial_ratio(aadhaar_with_spaces, aadhaar_text)
print(f"\n[BUG 4] Aadhaar number format (no spaces vs spaced):")
print(f"  User inputs: '{aadhaar_no}' (no spaces)")
print(f"  ID shows: '{aadhaar_with_spaces}' (with spaces)")
print(f"  Score without spaces: {id_score_aadhaar}")
print(f"  Score with spaces:    {id_score_spaced}   <-- partial_ratio handles this OK")

print("\n" + "=" * 55)
print("IMPROVED LOGIC")
print("=" * 55)

# Fix DOB: try multiple date formats
from datetime import datetime

def dob_to_formats(dob_str):
    try:
        dt = datetime.strptime(dob_str, "%Y-%m-%d")
        return [
            dt.strftime("%d/%m/%Y"),   # 01/01/1995
            dt.strftime("%d-%m-%Y"),   # 01-01-1995
            dt.strftime("%d %m %Y"),   # 01 01 1995
            dt.strftime("%Y"),          # just year (some IDs)
            dob_str                    # original
        ]
    except:
        return [dob_str]

dob_formats = dob_to_formats(dob)
best_dob_pan = max(fuzz.partial_ratio(f, pan_text) for f in dob_formats)
best_dob_aadhaar = max(fuzz.partial_ratio(f, aadhaar_text) for f in dob_formats)
print(f"\n[FIX 1] DOB multi-format matching:")
print(f"  Formats tried: {dob_formats}")
print(f"  Best PAN score:     {best_dob_pan}   (was {dob_score_pan})")
print(f"  Best Aadhaar score: {best_dob_aadhaar}")

# Fix face score: clamp to 0-100
def safe_face_score(result):
    if result['verified']:
        return 100
    return max(0, 100 - result['distance'] * 100)

print(f"\n[FIX 2] Face score clamped to 0-100 min: max(0, score)")

# Fix EasyOCR: initialize once at startup
print(f"\n[FIX 3] EasyOCR initialized ONCE at app startup (saves 5-15s per request)")

print("\n" + "=" * 55)
print("EXPECTED SPEEDUP")
print("=" * 55)
print("  EasyOCR init move:    saves ~5-15 sec per request")
print("  Face: only 1 model call instead of default VGG-Face (use Facenet512)")
print("  Estimated time: 30-60s → 10-20s per verification")
print("=" * 55)
