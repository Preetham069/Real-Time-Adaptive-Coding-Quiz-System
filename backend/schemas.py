from pydantic import BaseModel, EmailStr
from typing import Optional, List, Dict, Any

# User Schemas
class UserCreate(BaseModel):
    email: EmailStr
    username: str
    password: str

class UserOnboard(BaseModel):
    study_background: str
    interests: List[str]

class UserResponse(BaseModel):
    id: int
    email: EmailStr
    username: str
    study_background: Optional[str] = None
    interests: Optional[str] = None

    class Config:
        from_attributes = True

# Token Schemas
class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    username: Optional[str] = None

# Question Schemas
class QuestionBase(BaseModel):
    text: str
    type: str
    options: Optional[str] = None
    correct_answer: str

class QuestionCreate(QuestionBase):
    pass

class QuestionResponse(QuestionBase):
    id: int
    quiz_id: int
    user_answer: Optional[str] = None

    class Config:
        from_attributes = True

# Quiz Schemas
class QuizCreateRequest(BaseModel):
    topic: str
    difficulty: str

class QuizResponse(BaseModel):
    id: int
    topic: str
    difficulty: str
    score: int
    total_questions: int
    strengths: Optional[str] = None
    weaknesses: Optional[str] = None
    improvements: Optional[str] = None
    recommended_topic: Optional[str] = None
    recommended_links: Optional[str] = None
    questions: List[QuestionResponse] = []

    class Config:
        from_attributes = True

class SubmitAnswerRequest(BaseModel):
    question_id: int
    answer: str
