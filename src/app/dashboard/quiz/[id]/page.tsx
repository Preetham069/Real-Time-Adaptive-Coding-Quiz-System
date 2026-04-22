"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle2, XCircle } from "lucide-react";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000";

interface Question {
  id: number;
  text: string;
  type: string;
  options: string; // JSON string
  correct_answer: string;
}

interface SubmitFeedback {
  correct: boolean;
  correct_answer: string;
  feedback?: string;
}

export default function QuizTakingPage() {
  const router = useRouter();
  const params = useParams();
  const { id } = params;

  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<SubmitFeedback | null>(null);
  const [score, setScore] = useState(0);

  useEffect(() => {
    const fetchQuiz = async () => {
      const token = localStorage.getItem("token");
      try {
        const res = await fetch(`${API_BASE_URL}/quizzes`, {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store"
        });
        const all = await res.json();
        const active = all.find((q: any) => String(q.id) === String(id));
        if (active) {
          setQuestions(active.questions);
          setScore(active.score);
        } else {
          router.push("/dashboard");
        }
      } catch (err) {
        console.error(err);
      }
    };
    fetchQuiz();
  }, [id, router]);

  const handleSubmit = async () => {
    if (!selectedAnswer) return;
    setIsSubmitting(true);
    const q = questions[currentIdx];
    const token = localStorage.getItem("token");

    try {
      const res = await fetch(`${API_BASE_URL}/quizzes/submit`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ question_id: q.id, answer: selectedAnswer }),
      });
      const data = await res.json();
      setFeedback(data);
      if (data.correct) setScore(s => s + 1);
    } catch (err) {
      console.error(err);
    }
    setIsSubmitting(false);
  };

  const nextQuestion = () => {
    setFeedback(null);
    setSelectedAnswer("");
    if (currentIdx < questions.length - 1) {
      setCurrentIdx(i => i + 1);
    } else {
      router.push("/dashboard");
    }
  };

  if (questions.length === 0) {
    return <div className="min-h-[50vh] flex items-center justify-center">Loading quiz...</div>;
  }

  const currentQ = questions[currentIdx];
  const isLast = currentIdx === questions.length - 1;
  const isMcq = currentQ.type === "mcq";
  const isCoding = currentQ.type === "coding";
  const options = currentQ.options ? JSON.parse(currentQ.options) : [];

  return (
    <div className="max-w-3xl mx-auto py-8">
      {/* Progress Bar */}
      <div className="mb-8">
        <div className="flex justify-between text-sm font-medium mb-2">
          <span>Question {currentIdx + 1} of {questions.length}</span>
          <span>Score: {score}</span>
        </div>
        <div className="h-2 w-full bg-input/50 rounded-full overflow-hidden">
          <div className="flex h-full w-full gap-1">
            {Array.from({ length: questions.length }).map((_, index) => (
              <div
                key={index}
                className={`h-full flex-1 rounded-full transition-colors duration-500 ease-out ${index <= currentIdx ? "bg-primary" : "bg-transparent"}`}
              />
            ))}
          </div>
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={currentIdx}
          initial={{ x: 50, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: -50, opacity: 0 }}
          transition={{ duration: 0.3 }}
          className="bg-card p-6 md:p-8 rounded-2xl border border-border shadow-xl min-h-[400px] flex flex-col"
        >
          <h2 className="text-2xl font-bold mb-8 leading-relaxed">
            {currentQ.text}
          </h2>

          <div className="flex-1">
            {isMcq ? (
              <div className="space-y-3">
                {options.map((opt: string, i: number) => {
                  let btnColor = "bg-input/20 border-border hover:border-primary/50";
                  if (selectedAnswer === opt) btnColor = "bg-primary/20 border-primary shadow-sm";

                  if (feedback) {
                    if (opt === feedback.correct_answer) btnColor = "bg-green-500/20 border-green-500 text-green-700 dark:text-green-400";
                    else if (selectedAnswer === opt) btnColor = "bg-red-500/20 border-red-500 text-red-700 dark:text-red-400";
                    else btnColor = "opacity-50 border-transparent bg-transparent";
                  }

                  return (
                    <button
                      key={i}
                      disabled={!!feedback}
                      onClick={() => setSelectedAnswer(opt)}
                      className={`w-full text-left p-4 rounded-xl border transition-all ${btnColor}`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div>
                {isCoding ? (
                  <textarea
                    disabled={!!feedback}
                    value={selectedAnswer}
                    onChange={(e) => setSelectedAnswer(e.target.value)}
                    placeholder="def add(a, b):\n    return a + b"
                    rows={8}
                    className={`w-full p-4 text-base font-mono rounded-xl border bg-input/50 focus:outline-none focus:ring-2 focus:ring-primary ${feedback && (feedback.correct ? 'border-green-500 bg-green-500/10' : 'border-red-500 bg-red-500/10')}`}
                  />
                ) : (
                  <input
                    type="text"
                    disabled={!!feedback}
                    value={selectedAnswer}
                    onChange={(e) => setSelectedAnswer(e.target.value)}
                    placeholder="Type your answer here..."
                    className={`w-full p-4 text-lg rounded-xl border bg-input/50 focus:outline-none focus:ring-2 focus:ring-primary ${feedback && (feedback.correct ? 'border-green-500 bg-green-500/10' : 'border-red-500 bg-red-500/10')}`}
                  />
                )}

                {feedback && !feedback.correct && (
                  <p className="mt-4 text-sm font-medium text-red-500 flex items-center gap-2">
                    <XCircle className="w-5 h-5" />
                    {feedback.feedback || `Test failed, or incorrect answer. Example solution: ${feedback.correct_answer}`}
                  </p>
                )}
                {feedback && feedback.correct && (
                  <p className="mt-4 text-sm font-medium text-green-500 flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5" />
                    {feedback.feedback || "Correct!"}
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="mt-8 pt-6 border-t border-border flex justify-end">
            {!feedback ? (
              <button
                onClick={handleSubmit}
                disabled={!selectedAnswer || isSubmitting}
                className="px-8 py-3 bg-primary text-primary-foreground font-semibold rounded-lg hover:opacity-90 disabled:opacity-50"
              >
                Submit Answer
              </button>
            ) : (
              <button
                onClick={async () => {
                  if (isLast) {
                    // trigger evaluate to generate strengths/weaknesses and go to results
                    router.push(`/dashboard/quiz/${id}/results`);
                  } else {
                    nextQuestion();
                  }
                }}
                className="px-8 py-3 bg-foreground text-background font-semibold rounded-lg hover:opacity-90"
              >
                {isLast ? "View Full Report" : "Next Question"}
              </button>
            )}
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
