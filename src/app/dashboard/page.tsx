"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { BookOpen, CheckCircle, TrendingUp, Clock } from "lucide-react";
import Link from "next/link";

interface Quiz {
  id: number;
  topic: string;
  difficulty: string;
  score: number;
  total_questions: number;
}

export default function DashboardPage() {
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchQuizzes = async () => {
      const token = localStorage.getItem("token");
      try {
        const res = await fetch("/quizzes", {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store"
        });
        if (res.ok) {
          const data = await res.json();
          setQuizzes(data);
        }
      } catch (err) {
        console.error(err);
      }
      setLoading(false);
    };
    fetchQuizzes();
  }, []);

  const totalQuizzes = quizzes.length;
  const averageScore = totalQuizzes > 0 
    ? Math.round(quizzes.reduce((acc, q) => acc + (q.score / q.total_questions) * 100, 0) / totalQuizzes)
    : 0;

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold mb-2">My Dashboard</h1>
        <p className="text-foreground/60">Overview of your learning progress and quiz history.</p>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <motion.div 
          initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
          className="p-6 rounded-2xl bg-card border border-border shadow-sm flex items-center gap-4"
        >
          <div className="p-4 bg-primary/10 text-primary rounded-xl"><BookOpen className="w-8 h-8" /></div>
          <div>
            <p className="text-sm text-foreground/60">Quizzes Taken</p>
            <p className="text-3xl font-bold">{loading ? "-" : totalQuizzes}</p>
          </div>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
          className="p-6 rounded-2xl bg-card border border-border shadow-sm flex items-center gap-4"
        >
          <div className="p-4 bg-green-500/10 text-green-500 rounded-xl"><TrendingUp className="w-8 h-8" /></div>
          <div>
            <p className="text-sm text-foreground/60">Average Score</p>
            <p className="text-3xl font-bold">{loading ? "-" : `${averageScore}%`}</p>
          </div>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
          className="p-6 rounded-2xl bg-card border border-border shadow-sm flex items-center gap-4"
        >
          <div className="p-4 bg-indigo-500/10 text-indigo-500 rounded-xl"><CheckCircle className="w-8 h-8" /></div>
          <div>
            <p className="text-sm text-foreground/60">Questions Answered</p>
            <p className="text-3xl font-bold">
              {loading ? "-" : quizzes.reduce((acc, q) => acc + q.total_questions, 0)}
            </p>
          </div>
        </motion.div>
      </div>

      {/* Recent Quizzes */}
      <div>
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold">Recent Quizzes</h2>
          <Link href="/dashboard/generate" className="px-4 py-2 bg-primary text-primary-foreground font-medium rounded-lg hover:opacity-90 transition-opacity text-sm">
            Generate New
          </Link>
        </div>

        {loading ? (
          <div className="h-40 flex items-center justify-center"><span className="animate-pulse">Loading...</span></div>
        ) : quizzes.length === 0 ? (
          <div className="p-12 text-center bg-card border border-border rounded-2xl border-dashed">
            <h3 className="text-lg font-medium mb-2">No quizzes yet</h3>
            <p className="text-foreground/60 mb-6">You haven't generated any quizzes. Let AI build one for you!</p>
            <Link href="/dashboard/generate" className="px-6 py-3 bg-primary text-primary-foreground font-medium rounded-lg hover:opacity-90">
              Start Learning
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {quizzes.slice().reverse().map(({ id, topic, difficulty, score, total_questions }) => (
              <div key={id} className="p-6 rounded-2xl bg-card border border-border hover:border-primary/50 transition-colors group">
                <div className="flex justify-between items-start mb-4">
                  <h3 className="font-bold text-lg truncate pr-2 capitalize">{topic}</h3>
                  <span className="text-xs px-2 py-1 rounded-full bg-input/50 text-foreground/70 uppercase font-semibold">
                    {difficulty}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-sm text-foreground/60 mb-4">
                  <Clock className="w-4 h-4" /> Completed
                </div>
                <div className="flex items-end justify-between mt-auto">
                  <div>
                    <p className="text-sm text-foreground/60 mb-1">Score</p>
                    <p className="text-2xl font-bold text-primary">{score} <span className="text-base text-foreground/40">/ {total_questions}</span></p>
                  </div>
                  <div className={`text-sm font-bold ${score/total_questions >= 0.7 ? "text-green-500" : "text-yellow-500"}`}>
                    {Math.round((score/total_questions)*100)}%
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
