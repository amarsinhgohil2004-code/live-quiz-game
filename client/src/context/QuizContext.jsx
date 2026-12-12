import { createContext, useContext, useState } from "react";
const QuizContext = createContext(null);
export function QuizProvider({ children }) {
  const [session, setSession] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem("qa-session") || localStorage.getItem("qa-session")) || null;
    } catch {
      return null;
    }
  });
  const saveSession = (v) => {
    setSession(v);
    const serialized = JSON.stringify(v);
    try { sessionStorage.setItem("qa-session", serialized); } catch {}
    try { localStorage.setItem("qa-session", serialized); } catch {}
  };
  return (
    <QuizContext.Provider value={{ session, saveSession }}>
      {children}
    </QuizContext.Provider>
  );
}
export const useQuiz = () => useContext(QuizContext);
