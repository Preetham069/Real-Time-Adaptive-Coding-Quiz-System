"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { ThemeToggle } from "@/components/theme-toggle";
import { Check } from "lucide-react";

const INTEREST_OPTIONS = [
  "Technology", "History", "Science", "Mathematics", 
  "Literature", "Art", "Geography", "Music", 
  "Philosophy", "Economics"
];

const BACKGROUND_OPTIONS = [
  "High School Student",
  "Undergraduate",
  "Graduate / PhD",
  "Professional",
  "Lifelong Learner"
];

export default function OnboardingPage() {
  const [background, setBackground] = useState("");
  const [interests, setInterests] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      router.push("/");
    }
  }, [router]);

  const toggleInterest = (interest: string) => {
    setInterests(prev => 
      prev.includes(interest) 
        ? prev.filter(i => i !== interest)
        : [...prev, interest]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!background || interests.length === 0) return;
    
    setLoading(true);
    const token = localStorage.getItem("token");
    
    try {
      const res = await fetch("/users/me/onboarding", {
        method: "PUT",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ study_background: background, interests }),
      });
      
      if (res.ok) {
        router.push("/dashboard");
      }
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4 relative overflow-hidden">
      <div className="absolute top-4 right-4 z-50">
        <ThemeToggle />
      </div>

      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-2xl w-full bg-card/80 backdrop-blur-xl border border-border p-8 rounded-2xl shadow-2xl relative z-10"
      >
        <h1 className="text-3xl font-bold mb-2">Personalize your experience</h1>
        <p className="text-foreground/60 mb-8 border-b border-border pb-4">
          Tell us a bit about yourself to tailor your quizzes.
        </p>

        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Background Selection */}
          <section>
            <h2 className="text-lg font-semibold mb-4">What is your study background?</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {BACKGROUND_OPTIONS.map(opt => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setBackground(opt)}
                  className={`p-4 rounded-xl border text-left transition-all ${
                    background === opt 
                      ? "border-primary bg-primary/10 ring-2 ring-primary/20" 
                      : "border-border hover:border-primary/50 bg-input/20"
                  }`}
                >
                  <div className="flex justify-between items-center">
                    <span className="font-medium">{opt}</span>
                    {background === opt && <Check className="w-5 h-5 text-primary" />}
                  </div>
                </button>
              ))}
            </div>
          </section>

          {/* Interests Selection */}
          <section>
            <h2 className="text-lg font-semibold mb-4">Select your interests</h2>
            <div className="flex flex-wrap gap-2">
              {INTEREST_OPTIONS.map(interest => {
                const isSelected = interests.includes(interest);
                return (
                  <button
                    key={interest}
                    type="button"
                    onClick={() => toggleInterest(interest)}
                    className={`px-4 py-2 rounded-full border text-sm transition-colors ${
                      isSelected 
                        ? "bg-primary text-primary-foreground border-primary" 
                        : "bg-input/20 hover:bg-input/40 border-border text-foreground"
                    }`}
                  >
                    {interest}
                  </button>
                )
              })}
            </div>
          </section>

          <div className="pt-4 border-t border-border flex justify-end">
            <button
              type="submit"
              disabled={loading || !background || interests.length === 0}
              className="px-8 py-3 bg-primary text-primary-foreground font-semibold rounded-lg hover:opacity-90 disabled:opacity-50 transition-opacity"
            >
              {loading ? "Saving..." : "Continue to Dashboard"}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
