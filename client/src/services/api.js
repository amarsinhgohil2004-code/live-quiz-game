const base=import.meta.env.VITE_SERVER_URL||'http://localhost:5000';
export async function createQuiz(data){const r=await fetch(`${base}/api/quizzes`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});const d=await r.json();if(!r.ok)throw Error(d.error||'Could not create quiz.');return d;}
