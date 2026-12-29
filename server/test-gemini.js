/*
  Quick test — sends a real message to Gemini and prints the response.
  Usage: node test-gemini.js
*/

require("dotenv").config();
const { GoogleGenerativeAI } = require("@google/generative-ai");

async function test() {
  const key = process.env.GEMINI_API_KEY;

  if (!key) {
    console.log("❌ GEMINI_API_KEY is empty in your .env file");
    return;
  }

  console.log("✅ Key is set. Sending test message to gemini-2.5-flash...\n");

  try {
    const genAI = new GoogleGenerativeAI(key);
    const model = genAI.getGenerativeModel({ model: "gemini-3.5-flash-lite" });
    const result = await model.generateContent("Say hello in one sentence.");
    console.log("✅ Gemini replied:", result.response.text());
  } catch (err) {
    console.log("❌ Error:", err.message);
  }
}

test();
