"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Trophy, Book, Target, Award } from "lucide-react";

export default function ProfilePage() {
  const [user, setUser] = useState<any>(null);
  const [quizzes, setQuizzes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      const token = localStorage.getItem("token");
      try {
        const [userRes, quizRes] = await Promise.all([
          fetch("/users/me", { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" }),
          fetch("/quizzes", { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" })
        ]);
        
        if (userRes.ok && quizRes.ok) {
          setUser(await userRes.json());
          setQuizzes(await quizRes.json());
        }
      } catch (err) {
        console.error(err);
      }
      setLoading(false);
    };
    fetchData();
  }, []);

  if (loading) {
    return <div className="min-h-[50vh] flex items-center justify-center animate-pulse">Loading Profile...</div>;
  }

  const totalQuestions = quizzes.reduce((acc, q) => acc + q.total_questions, 0);
  const totalScore = quizzes.reduce((acc, q) => acc + q.score, 0);
  const overallRanking = totalQuestions > 0 ? ((totalScore / totalQuestions) * 10).toFixed(1) : "0.0";
  
  // Compute strong topics vs weak topics conceptually
  const topicsMap: Record<string, {score: number, total: number}> = {};
  quizzes.forEach(q => {
    if (!topicsMap[q.topic]) topicsMap[q.topic] = { score: 0, total: 0 };
    topicsMap[q.topic].score += q.score;
    topicsMap[q.topic].total += q.total_questions;
  });

  const topicsPerf = Object.keys(topicsMap).map(t => ({
    topic: t,
    perf: topicsMap[t].score / topicsMap[t].total
  })).sort((a,b) => b.perf - a.perf);

  const strongTopics = topicsPerf.filter(t => t.perf >= 0.7).map(t => t.topic);
  const weakTopics = topicsPerf.filter(t => t.perf < 0.7).map(t => t.topic);

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold mb-2">My Profile</h1>
        <p className="text-foreground/60">Your educational background and overall performance</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <motion.div 
          initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
          className="col-span-1 md:col-span-2 p-8 rounded-2xl bg-card border border-border flex items-center gap-6"
        >
          <div className="w-24 h-24 rounded-full bg-primary/20 flex flex-col items-center justify-center text-primary font-bold text-4xl">
            {user?.username?.charAt(0).toUpperCase()}
          </div>
          <div>
            <h2 className="text-2xl font-bold">{user?.username}</h2>
            <p className="text-foreground/60 flex items-center gap-2 mt-1">
              <Book className="w-4 h-4" /> {user?.study_background || "Lifelong Learner"}
            </p>
            <p className="text-foreground/60 flex items-center gap-2 mt-1">
              <Target className="w-4 h-4" /> Interests: {user?.interests ? JSON.parse(user?.interests).join(", ") : "Various"}
            </p>
          </div>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
          className="p-8 rounded-2xl bg-gradient-to-br from-primary/10 to-indigo-500/10 border border-primary/20 flex flex-col justify-center items-center text-center"
        >
          <Award className="w-12 h-12 text-primary mb-2" />
          <p className="text-sm text-foreground/60 uppercase tracking-widest font-bold">Overall Ranking</p>
          <div className="text-5xl font-black text-primary mt-2">
            {overallRanking} <span className="text-xl text-foreground/40">/ 10</span>
          </div>
        </motion.div>
      </div>

      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="space-y-6">
        <h3 className="text-xl font-bold">Performance Insights</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-6 rounded-2xl bg-card border border-border shadow-sm">
            <h4 className="font-bold text-green-500 flex items-center gap-2 mb-4">
               Strengths (Top Topics)
            </h4>
            {strongTopics.length > 0 ? (
              <ul className="space-y-2">
                {strongTopics.map((t, i) => (
                  <li key={i} className="flex items-center gap-2 capitalize">
                    <div className="w-2 h-2 rounded-full bg-green-500" /> {t}
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm text-foreground/60">Keep taking quizzes to build your strengths.</p>}
          </div>

          <div className="p-6 rounded-2xl bg-card border border-border shadow-sm">
            <h4 className="font-bold text-yellow-500 flex items-center gap-2 mb-4">
              Areas to Improve
            </h4>
            {weakTopics.length > 0 ? (
              <ul className="space-y-2">
                {weakTopics.map((t, i) => (
                  <li key={i} className="flex items-center gap-2 capitalize">
                    <div className="w-2 h-2 rounded-full bg-yellow-500" /> {t}
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm text-foreground/60">You are doing perfectly, or haven't taken enough quizzes.</p>}
          </div>
        </div>
      </motion.div>

    </div>
  );
}
