from sqlalchemy import Column, Integer, String, ForeignKey
from sqlalchemy.orm import relationship
from database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True)
    username = Column(String, unique=True, index=True)
    hashed_password = Column(String)
    study_background = Column(String, nullable=True) # e.g. "Computer Science student"
    interests = Column(String, nullable=True) # JSON string of interests

    quizzes = relationship("Quiz", back_populates="owner")

class Quiz(Base):
    __tablename__ = "quizzes"

    id = Column(Integer, primary_key=True, index=True)
    topic = Column(String, index=True)
    difficulty = Column(String)
    score = Column(Integer, default=0)
    total_questions = Column(Integer, default=15)
    owner_id = Column(Integer, ForeignKey("users.id"))

    # Evaluation fields populated after quiz completion
    strengths = Column(String, nullable=True)
    weaknesses = Column(String, nullable=True)
    improvements = Column(String, nullable=True)
    recommended_topic = Column(String, nullable=True)
    recommended_links = Column(String, nullable=True)

    owner = relationship("User", back_populates="quizzes")
    questions = relationship("Question", back_populates="quiz", cascade="all, delete-orphan")

class Question(Base):
    __tablename__ = "questions"

    id = Column(Integer, primary_key=True, index=True)
    quiz_id = Column(Integer, ForeignKey("quizzes.id"))
    text = Column(String)
    type = Column(String) # "mcq" or "fill_in_the_blank"
    options = Column(String, nullable=True) # JSON string array for MCQs
    correct_answer = Column(String)
    user_answer = Column(String, nullable=True)

    quiz = relationship("Quiz", back_populates="questions")
