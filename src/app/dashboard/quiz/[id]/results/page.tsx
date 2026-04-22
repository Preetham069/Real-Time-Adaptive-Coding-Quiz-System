"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Share2, PlayCircle, ArrowRight, BrainCircuit, Zap, Target } from "lucide-react";
import Link from "next/link";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000";

export default function QuizResultsPage() {
  const { id } = useParams();
  const router = useRouter();
  const [quiz, setQuiz] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const evaluateQuiz = async () => {
      const token = localStorage.getItem("token");
      try {
        const res = await fetch(`${API_BASE_URL}/quizzes/${id}/evaluate`, {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` }
        });

        if (res.ok) {
          const data = await res.json();
          setQuiz(data);
        } else {
          setError("Failed to generate evaluation report");
        }
      } catch (err) {
        setError("Network error evaluating quiz");
      }
      setLoading(false);
    };

    evaluateQuiz();
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center space-y-4">
        <BrainCircuit className="w-16 h-16 text-primary animate-pulse" />
        <h2 className="text-xl font-medium animate-pulse">AI is analyzing your performance...</h2>
        <p className="text-foreground/60 max-w-sm text-center">Finding your strengths and crafting a personalized learning path.</p>
      </div>
    );
  }

  if (error || !quiz) {
    return <div className="text-center p-12 text-red-500">{error || "Quiz not found"}</div>;
  }

  const accuracy = Math.round((quiz.score / quiz.total_questions) * 100);

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-8 duration-700">
      <div className="text-center">
        <h1 className="text-3xl font-black mb-2 uppercase tracking-wide opacity-80">Quiz Completed</h1>
        <h2 className="text-4xl font-bold bg-gradient-to-r from-primary to-indigo-500 bg-clip-text text-transparent capitalize">
          {quiz.topic}
        </h2>
      </div>

      {/* Score overview */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="col-span-2 p-6 rounded-2xl bg-card border border-border shadow-sm flex items-center gap-6 justify-center">
          <div className="w-24 h-24 rounded-full border-8 border-primary/20 border-t-primary flex items-center justify-center">
            <span className="text-2xl font-bold">{accuracy}%</span>
          </div>
          <div>
            <p className="text-foreground/60 font-medium">Final Score</p>
            <p className="text-3xl font-black">{quiz.score} <span className="text-lg opacity-50">/ {quiz.total_questions}</span></p>
          </div>
        </div>
        <div className="col-span-2 p-6 rounded-2xl bg-card border border-border shadow-sm flex flex-col justify-center">
          <p className="text-foreground/60 font-medium uppercase text-xs tracking-wider mb-2 flex items-center gap-2"><Target className="w-4 h-4" /> Adaptive Difficulty</p>
          <div className="text-lg font-bold uppercase">{quiz.difficulty}</div>
          <p className="text-sm opacity-60 mt-1">Difficulty adjusted based on past interactions.</p>
        </div>
      </div>

      {/* AI Analysis */}
      <div className="space-y-6">
        <h3 className="text-2xl font-bold flex items-center gap-2">
          <BrainCircuit className="text-primary w-6 h-6" /> AI Evaluation Report
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <motion.div initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="p-6 bg-green-500/10 border border-green-500/20 rounded-2xl">
            <h4 className="font-bold text-green-600 block mb-3 text-lg flex items-center gap-2"><Zap className="w-5 h-5" /> Strengths</h4>
            <p className="text-foreground/80 leading-relaxed font-medium">{quiz.strengths}</p>
          </motion.div>

          <motion.div initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.1 }} className="p-6 bg-red-500/10 border border-red-500/20 rounded-2xl">
            <h4 className="font-bold text-red-600 block mb-3 text-lg flex items-center gap-2"><Target className="w-5 h-5" /> Area to Improve</h4>
            <p className="text-foreground/80 leading-relaxed font-medium">{quiz.weaknesses}</p>
          </motion.div>
        </div>

        <motion.div initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.2 }} className="p-6 bg-card border border-border rounded-2xl shadow-sm">
          <h4 className="font-bold block mb-3 text-lg">Actionable Feedback</h4>
          <p className="text-foreground/80 leading-relaxed text-lg">{quiz.improvements}</p>
        </motion.div>
      </div>

      {/* Recommendation System */}
      <motion.div initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.3 }} className="p-8 bg-gradient-to-br from-indigo-500/10 to-primary/10 rounded-2xl border border-primary/20">
        <h3 className="text-xl font-bold mb-4">Recommended For You</h3>

        <div className="flex flex-col md:flex-row gap-6 items-center justify-between bg-background/50 p-6 rounded-xl backdrop-blur-sm">
          <div>
            <p className="text-sm text-foreground/60 font-medium uppercase tracking-wider mb-2">Next Concept to Master</p>
            <p className="text-2xl font-black capitalize">{quiz.recommended_topic}</p>
          </div>

          <div className="flex gap-4 w-full md:w-auto">
            {quiz.recommended_links && quiz.recommended_links.split(',').map((link: string, i: number) => (
              <a
                key={i}
                href={`https://www.youtube.com/results?search_query=${encodeURIComponent(link.trim())}`}
                target="_blank"
                rel="noreferrer"
                className="flex-1 md:flex-none flex items-center justify-center gap-2 bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white px-4 py-3 rounded-lg font-bold transition-colors border border-red-500/20"
              >
                <PlayCircle className="w-5 h-5" /> Video {i + 1}
              </a>
            ))}
          </div>
        </div>
      </motion.div>

      <div className="flex gap-4 justify-center pt-8 border-t border-border/50">
        <Link href="/dashboard" className="px-8 py-3 bg-secondary text-secondary-foreground font-semibold rounded-lg hover:opacity-90">
          Back to Dashboard
        </Link>
        <button
          onClick={() => {
            // copy to clipboard summary
            navigator.clipboard.writeText(`I just scored ${accuracy}% on a ${quiz.topic} quiz via AI Quiz Gen!`);
            alert("Score copied to clipboard!");
          }}
          className="px-8 py-3 bg-card border border-border font-semibold rounded-lg hover:bg-input/50 flex items-center gap-2"
        >
          <Share2 className="w-4 h-4" /> Share Score
        </button>
        <Link href="/dashboard/generate" className="px-8 py-3 bg-primary text-primary-foreground font-semibold rounded-lg hover:opacity-90 flex items-center gap-2">
          New Quiz <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}
