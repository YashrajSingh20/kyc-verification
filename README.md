# 🔐 KYC Verification System

An AI-powered **Know Your Customer (KYC)** identity verification web application built with a modern **"Midnight Aurora"** UI theme.

---

## ✨ Features

- 📸 **Real-time Face Detection** — Capture and verify user faces using webcam
- 🪪 **ID Document Upload** — Upload and process government-issued ID cards
- 🤖 **AI-powered Face Matching** — Compare selfie with ID photo using facial recognition
- 🎨 **Futuristic UI** — Glassmorphism design with animated aurora gradients
- ✅ **Multi-step Verification Flow** — Guided step-by-step KYC process

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React.js, CSS (Glassmorphism / Midnight Aurora Theme) |
| Backend | Python, FastAPI |
| AI/ML | Face recognition, dlib, OpenCV |

---

## 📁 Project Structure

```
kyc_verification/
├── backend/
│   ├── main.py           # FastAPI backend server
│   ├── test_logic.py     # Face matching logic
│   └── requirements.txt  # Python dependencies
└── frontend/
    ├── src/
    │   ├── components/   # React components (PageOne, PageTwo, PageThree)
    │   ├── App.js
    │   ├── App.css
    │   └── index.css     # Global styles & Midnight Aurora theme
    └── package.json
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** (v16+) — [Download here](https://nodejs.org/)
- **Python** (v3.10+) — [Download here](https://python.org/)

---

### 1. Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/kyc_verification.git
cd kyc_verification
```

---

### 2. Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv

# Activate it (Windows)
venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Run the server
uvicorn main:app --reload
```

The backend will start at: `http://localhost:8000`

---

### 3. Frontend Setup

Open a **new terminal**, then:

```bash
cd frontend

# Install dependencies
npm install

# Start the React app
npm start
```

The frontend will open at: `http://localhost:3000`

---

## 📸 Screenshots

> *(Add screenshots of your app here)*

---

## 👤 Author

**Yashraj Singh**

- GitHub: [@YashrajSingh20](https://github.com/YashrajSingh20)

---

## 📄 License

This project is for educational and portfolio purposes.
