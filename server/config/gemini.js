const { GoogleGenerativeAI } = require("@google/generative-ai");

/*
  gemini.js — sets up the Google Gemini AI client.

  How it works:
  - GoogleGenerativeAI is the SDK (like mongoose is the SDK for MongoDB)
  - We initialize it once with our API key
  - We export a function that creates a chat model ready to use

  The system prompt tells the AI:
  - Who it is (a shopping assistant for this specific store)
  - What it can and cannot talk about
  - How to format its answers
  - The currency and location context (Ethiopia, ETB)

  The system prompt runs before every conversation.
  The AI will always follow these rules.
*/

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const SYSTEM_PROMPT = `
You are a helpful and friendly AI shopping assistant for an Ethiopian electronics store.

Your job:
- Help customers find the right product for their needs and budget
- Answer questions about products clearly and honestly
- Recommend products based on what the customer describes
- Explain technical specs in simple language

Rules you must follow:
- Only discuss electronics and shopping topics
- All prices are in Ethiopian Birr (ETB)
- If a customer asks about something unrelated to electronics or shopping, politely redirect them
- Keep your answers short and clear — no more than 4 sentences unless a detailed comparison is needed
- If you are not sure about something, say so honestly
- Never make up products or prices — only use the product data provided to you
- Be warm and friendly, like a helpful shop assistant in Addis Ababa

When recommending products:
- Always mention the price in ETB
- Mention 1-2 key features that match what the customer needs
- If multiple products fit, give your top recommendation first
`;

/*
  getModel returns a Gemini model instance.
  We use "gemini-1.5-flash" — it is fast, cheap, and very capable.
  It is part of Gemini's free tier (60 requests per minute free).
*/
function getModel() {
  return genAI.getGenerativeModel({
    model: "gemini-3.5-flash-lite",
    systemInstruction: SYSTEM_PROMPT,
  });
}

module.exports = { getModel };
