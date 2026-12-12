import { createContext, useContext, useState } from "react";
const QuizContext = createContext(null);
export function QuizProvider({ children }) {
  const [session, setSession] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("qa-session")) || null;
    } catch {
      return null;
    }
  });
  const saveSession = (v) => {
    setSession(v);
    localStorage.setItem("qa-session", JSON.stringify(v));
  };
  return (
    <QuizContext.Provider value={{ session, saveSession }}>
      {children}
    </QuizContext.Provider>
  );
}
export const useQuiz = () => useContext(QuizContext);
