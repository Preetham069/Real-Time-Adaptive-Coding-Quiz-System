"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Search, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";

const DIFFICULTIES = ["Beginner", "Intermediate", "Advanced"];
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000";

export default function GenerateQuizPage() {
  const [topic, setTopic] = useState("");
  const [difficulty, setDifficulty] = useState("Intermediate");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) return;

    setLoading(true);
    const token = localStorage.getItem("token");

    try {
      const res = await fetch(`${API_BASE_URL}/quizzes/generate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ topic, difficulty: difficulty.toLowerCase() }),
      });

      if (res.ok) {
        const data = await res.json();
        const quizId = data.id;
        router.push(`/dashboard/quiz/${quizId}`);
      } else {
        const errorText = await res.text();
        alert(errorText || "Failed to generate quiz. Please make sure Ollama is running locally and the model is installed.");
      }
    } catch (err) {
      alert("Error contacting the backend. Is your python backend running?");
    }
    setLoading(false);
  };

  return (
    <div className="max-w-3xl mx-auto py-12">
      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold mb-4">What do you want to learn today?</h1>
        <p className="text-foreground/60 text-lg">
          Enter any topic and AI will generate a personalized 15-question quiz for you.
        </p>
      </div>

      <motion.div
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="bg-card p-6 md:p-8 rounded-2xl border border-border shadow-xl"
      >
        <form onSubmit={handleGenerate} className="space-y-8">
          {/* Search bar */}
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
              <Search className="h-6 w-6 text-foreground/40" />
            </div>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g. World War II, Machine Learning, Calculus..."
              className="w-full pl-12 pr-4 py-4 md:text-lg bg-input/50 border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary transition-all"
              required
            />
          </div>

          {/* Difficulty Selection */}
          <div>
            <label className="block text-sm font-medium mb-4">Select Difficulty</label>
            <div className="grid grid-cols-3 gap-3">
              {DIFFICULTIES.map(diff => (
                <button
                  key={diff}
                  type="button"
                  onClick={() => setDifficulty(diff)}
                  className={`py-3 px-2 rounded-xl border text-center transition-all ${difficulty === diff
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-input/20 border-border hover:border-primary/50"
                    }`}
                >
                  {diff}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || !topic}
            className="w-full py-4 text-lg bg-primary text-primary-foreground font-bold rounded-xl hover:opacity-90 disabled:opacity-50 transition-all flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <Loader2 className="w-6 h-6 animate-spin" />
                Generating with AI...
              </>
            ) : (
              "Generate My Quiz"
            )}
          </button>
        </form>
      </motion.div>
    </div>
  );
}
