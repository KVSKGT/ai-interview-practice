import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";

const apiKey = process.env.GEMINI_API_KEY;
const genAI = new GoogleGenerativeAI(apiKey || "");

export async function POST(req: NextRequest) {
  if (!apiKey) {
    return NextResponse.json({ error: "Gemini API key not configured" }, { status: 500 });
  }

  try {
    const { input, sessionContext } = await req.json();
    
    if (!input || !sessionContext) {
      return NextResponse.json({ error: "Missing input or session context" }, { status: 400 });
    }

    const { role_title, job_description, prep_notes } = sessionContext;

    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

    const prompt = `
You are an AI assistant for an interview practice application.
Context about the interview:
Role: ${role_title}
Job Description: ${job_description || "Not provided"}
User's Prep Notes & Resume: ${prep_notes || "Not provided"}

The user has spoken or typed the following input during the practice session:
"${input}"

Task 1: Determine the INTENT of this input.
Is it an "interviewer_question" (the user typed a question they want to practice answering) or an "interviewee_answer" (the user is answering a question)?

Task 2: Based on the intent, generate the appropriate response.
If INTENT is "interviewer_question":
Provide "suggested_points" - 3 to 5 bullet points suggesting how the user should answer this question, using their Prep Notes as a primary source.

If INTENT is "interviewee_answer":
Provide "feedback" evaluating their answer. Include:
- "clarity_score" (1-10)
- "structure_score" (1-10)
- "feedback_text" (a short paragraph of constructive feedback)
- "missing_points" (what they forgot to mention)
- "better_wording" (an example of how to phrase it better)

You MUST respond ONLY with a valid JSON object in the following format. Do NOT wrap it in markdown block quotes.
{
  "intent": "interviewer_question" | "interviewee_answer",
  "suggested_points": ["point 1", "point 2"] (ONLY if intent is interviewer_question, else null),
  "feedback": {
    "clarity_score": number,
    "structure_score": number,
    "feedback_text": "string",
    "missing_points": ["point 1", "point 2"],
    "better_wording": "string"
  } (ONLY if intent is interviewee_answer, else null)
}
`;

    const result = await model.generateContent(prompt);
    const responseText = result.response.text().trim();
    
    // Clean up markdown if the model wrapped it in ```json
    const cleanedText = responseText.replace(/^```json\s*/, '').replace(/```\s*$/, '');
    
    const parsedResponse = JSON.parse(cleanedText);

    return NextResponse.json(parsedResponse);
  } catch (error: any) {
    console.error("Gemini API Error:", error);
    return NextResponse.json({ error: error.message || "Failed to process input" }, { status: 500 });
  }
}
