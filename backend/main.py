import json
import os
import requests
import re
from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from datetime import timedelta

import models
import schemas
import auth
from database import engine, get_db, Base

# Create tables if they don't exist
Base.metadata.create_all(bind=engine)

app = FastAPI(title="AI Quiz Generator API")

# Update CORS to allow React frontend (running on port 3000)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_origin_regex=r"http://(localhost|127\.0\.0\.1|10(?:\.\d{1,3}){3}|192\.168(?:\.\d{1,3}){2}|172\.(?:1[6-9]|2\d|3[01])(?:\.\d{1,3}){2}):3000",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.post("/auth/register", response_model=schemas.UserResponse)
def register(user: schemas.UserCreate, db: Session = Depends(get_db)):
    db_user = (
        db.query(models.User)
        .filter(
            (models.User.email == user.email) | (models.User.username == user.username)
        )
        .first()
    )
    if db_user:
        raise HTTPException(
            status_code=400, detail="Email or username already registered"
        )

    hashed_pwd = auth.get_password_hash(user.password)
    new_user = models.User(
        email=user.email, username=user.username, hashed_password=hashed_pwd
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return new_user


@app.post("/auth/login", response_model=schemas.Token)
def login(user_credentials: schemas.UserCreate, db: Session = Depends(get_db)):
    user = (
        db.query(models.User)
        .filter(
            (models.User.email == user_credentials.email)
            | (models.User.username == user_credentials.username)
        )
        .first()
    )
    if not user or not auth.verify_password(
        user_credentials.password, user.hashed_password
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )

    access_token_expires = timedelta(minutes=auth.ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = auth.create_access_token(
        data={"sub": user.username}, expires_delta=access_token_expires
    )
    return {"access_token": access_token, "token_type": "bearer"}


@app.get("/users/me", response_model=schemas.UserResponse)
def read_users_me(current_user: models.User = Depends(auth.get_current_user)):
    return current_user


@app.put("/users/me/onboarding", response_model=schemas.UserResponse)
def onboard_user(
    data: schemas.UserOnboard,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db),
):
    current_user.study_background = data.study_background
    current_user.interests = json.dumps(data.interests)
    db.commit()
    db.refresh(current_user)
    return current_user


OLLAMA_URL = "http://localhost:11434/api/generate"
OLLAMA_MODEL = "llama3.2:latest"


def _evaluate_coding_answer(
    question_text: str, expected_answer: str, user_answer: str
) -> tuple[bool, str]:
    prompt = f"""
        You are grading a coding answer.
        Question:
        {question_text}

        Expected reference answer:
        {expected_answer}

        Student answer:
        {user_answer}

        Judge whether the student answer is correct enough to satisfy the question.
        Return STRICT JSON with exactly these keys:
        {{
            "correct": true or false,
            "feedback": "one short sentence explaining the decision"
        }}
        Consider the answer correct if it solves the task even if formatting differs.
        Do not return markdown or extra text.
        """

    payload = {
        "model": OLLAMA_MODEL,
        "prompt": prompt,
        "format": "json",
        "stream": False,
    }

    response = requests.post(OLLAMA_URL, json=payload, timeout=120)
    response.raise_for_status()
    data = response.json()
    raw_json_str = data.get("response", "{}")
    print("RAW CODING EVAL RESPONSE:", raw_json_str)
    report = json.loads(raw_json_str)
    correct = bool(report.get("correct", False))
    feedback = str(report.get("feedback", "")) or "AI evaluation complete."
    return correct, feedback


@app.post("/quizzes/generate", response_model=schemas.QuizResponse)
def generate_quiz(
    req: schemas.QuizCreateRequest,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db),
):
    past_quizzes = (
        db.query(models.Quiz)
        .filter(models.Quiz.topic == req.topic, models.Quiz.owner_id == current_user.id)
        .all()
    )
    past_context = ""
    if past_quizzes and any(q.weaknesses for q in past_quizzes):
        weaknesses = ", ".join(q.weaknesses for q in past_quizzes if q.weaknesses)
        past_context = f"The user has previously struggled with these areas in {req.topic}: {weaknesses}. Focus some questions on improving these areas."

    prompt = f"""
    You are an expert quiz generator. Generate a 5-question quiz on the topic "{req.topic}" at a "{req.difficulty}" level.
    {past_context}
    The quiz MUST contain exactly:
    - 2 Multiple choice questions. (type: "mcq", options: an array of 4 choices, correct_answer must be exactly one of the choices)
    - 2 Fill in the blank questions. (type: "fill_in_the_blank", options: null, correct_answer should be a single word/phrase)
    - 1 Coding question. (type: "coding", options: null, correct_answer MUST be exactly a single Python assert statement that tests the requested function, e.g. "assert my_func(2) == 4")
    
    Respond STRICTLY with valid JSON matching this schema:
    {{
      "questions": [
        {{
          "text": "What is the capital of France?",
          "type": "mcq",
          "options": ["Paris", "London", "Berlin", "Madrid"],
          "correct_answer": "Paris"
        }},
        {{
          "text": "Write a Python function add(a, b) that returns their sum.",
          "type": "coding",
          "options": null,
          "correct_answer": "assert add(2, 3) == 5"
        }}
      ]
    }}
    Do NOT include any explanations, markdown wrapping, or extra text. Only return the final JSON.
    """

    payload = {
        "model": OLLAMA_MODEL,
        "prompt": prompt,
        "format": "json",
        "stream": False,
    }

    try:
        response = requests.post(OLLAMA_URL, json=payload)
        response.raise_for_status()
        data = response.json()
        raw_json_str = data.get("response", "")
        quiz_data = json.loads(raw_json_str)
        print("RAW OLLAMA RESPONSE:", raw_json_str)
        parsed_questions = []
        if isinstance(quiz_data, dict):
            if "questions" in quiz_data:
                parsed_questions = quiz_data["questions"]
            else:
                parsed_questions = [quiz_data]
        elif isinstance(quiz_data, list):
            parsed_questions = quiz_data

        if not parsed_questions or len(parsed_questions) == 0:
            raise ValueError("No questions generated by LLM")

    except Exception as e:
        raise HTTPException(
            status_code=500, detail=f"Failed to generate quiz from Ollama: {str(e)}"
        )

    # Save to db
    new_quiz = models.Quiz(
        topic=req.topic,
        difficulty=req.difficulty,
        total_questions=len(parsed_questions),
        owner_id=current_user.id,
    )
    db.add(new_quiz)
    db.commit()
    db.refresh(new_quiz)

    # Save questions
    for q in parsed_questions:
        options_str = json.dumps(q.get("options")) if q.get("options") else None
        new_q = models.Question(
            quiz_id=new_quiz.id,
            text=q.get("text"),
            type=q.get("type"),
            options=options_str,
            correct_answer=q.get("correct_answer"),
        )
        db.add(new_q)

    db.commit()
    db.refresh(new_quiz)
    print(f"Quiz generated and saved with ID: {new_quiz}")
    return new_quiz


@app.post("/quizzes/submit")
def submit_answer(
    req: schemas.SubmitAnswerRequest,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db),
):
    question = (
        db.query(models.Question).filter(models.Question.id == req.question_id).first()
    )
    if not question:
        raise HTTPException(status_code=404, detail="Question not found")

    question.user_answer = req.answer
    if question.type == "coding":
        try:
            is_correct, feedback = _evaluate_coding_answer(
                question.text,
                question.correct_answer,
                req.answer,
            )
            print("Coding evaluation feedback:", feedback)
        except Exception as e:
            print("Coding evaluation failed:", str(e))
            is_correct = False
            feedback = "AI evaluation failed, so the answer was marked incorrect."
    else:
        is_correct = (
            str(req.answer).strip().lower()
            == str(question.correct_answer).strip().lower()
        )
        feedback = None

    # Update quiz score
    if is_correct:
        quiz = db.query(models.Quiz).filter(models.Quiz.id == question.quiz_id).first()
        quiz.score += 1

    db.commit()
    response = {"correct": is_correct, "correct_answer": question.correct_answer}
    if feedback:
        response["feedback"] = feedback
    return response


@app.get("/quizzes", response_model=list[schemas.QuizResponse])
def get_user_quizzes(
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db),
):
    return current_user.quizzes


@app.post("/quizzes/{quiz_id}/evaluate", response_model=schemas.QuizResponse)
def evaluate_quiz(
    quiz_id: int,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db),
):
    quiz = (
        db.query(models.Quiz)
        .filter(models.Quiz.id == quiz_id, models.Quiz.owner_id == current_user.id)
        .first()
    )
    if not quiz:
        raise HTTPException(status_code=404, detail="Quiz not found")

    if quiz.strengths:
        return quiz  # Already evaluated

    qna_list = []
    for q in quiz.questions:
        qna_list.append(
            f"Q: {q.text} | User Answer: {q.user_answer} | Correct: {q.correct_answer}"
        )

    qna_text = "\n".join(qna_list)
    prompt = f"""
    Analyze the user's performance on this quiz about '{quiz.topic}':
    {qna_text}
    
    Overall Score: {quiz.score}/{quiz.total_questions}
    
    Provide a detailed JSON report with exactly these keys:
    "strengths": (string, 1 sentence summary of what they did well)
    "weaknesses": (string, 1 sentence summary of gaps)
    "improvements": (string, 1 sentence on how to improve)
    "recommended_topic": (string, the next sub-topic or related topic to learn)
    "recommended_links": (string, 1 or 2 comma separated YouTube search queries like 'Python Array Tutorial')
    
    Respond STRICTLY with valid JSON containing only the keys above. Do not wrap in markdown quotes.
    """

    payload = {
        "model": OLLAMA_MODEL,
        "prompt": prompt,
        "format": "json",
        "stream": False,
    }

    try:
        response = requests.post(OLLAMA_URL, json=payload)
        response.raise_for_status()
        data = response.json()
        raw_json_str = data.get("response", "{}")
        print("RAW EVAL REPSONSE:", raw_json_str)
        report = json.loads(raw_json_str)

        quiz.strengths = report.get("strengths", "Good effort.")
        quiz.weaknesses = report.get("weaknesses", "Keep practicing.")
        quiz.improvements = report.get("improvements", "Review the basics.")
        quiz.recommended_topic = report.get("recommended_topic", quiz.topic)
        quiz.recommended_links = report.get(
            "recommended_links", quiz.topic + " tutorial"
        )

        db.commit()
        db.refresh(quiz)
    except Exception as e:
        print("Evaluation failed:", str(e))

    return quiz
