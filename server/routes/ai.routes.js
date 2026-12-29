const express = require("express");
const Product = require("../models/Product");
const { protect } = require("../middleware/auth");
const { getModel } = require("../config/gemini");
const { rateLimit } = require("express-rate-limit");

const router = express.Router();

/*
  AI-specific rate limit: 20 requests per 15 minutes per IP.
  AI calls cost money (tokens) so we protect them more strictly
  than regular API routes.
*/
const aiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { message: "Too many AI requests. Please wait a moment." },
  standardHeaders: true,
  legacyHeaders: false,
});

router.use(aiLimiter);

// ─── Helper ───────────────────────────────────────────────────────────────────

/*
  formatProductsForAI takes the MongoDB product array and converts it
  into a simple text list that the AI can understand.

  We do NOT send the entire MongoDB document to the AI.
  We only send the fields the AI needs: name, category, price, stock, description.

  Why limit the fields?
  - Fewer tokens = lower cost
  - The AI does not need _id, createdAt, updatedAt, etc.
  - Smaller prompt = faster response
*/
function formatProductsForAI(products) {
  return products
    .map(
      (p) =>
        `- ${p.name} | Category: ${p.category} | Price: ETB ${p.price.toLocaleString()} | Stock: ${p.stock > 0 ? "Available" : "Out of stock"} | ${p.description}`
    )
    .join("\n");
}

// ─── POST /api/ai/chat ────────────────────────────────────────────────────────
/*
  The main chat endpoint. This is what the chat widget calls.

  How it works:
  1. Receive the user's message and conversation history from the browser
  2. Fetch all available products from MongoDB
  3. Build a context message that includes the product list
  4. Send the full conversation + context to Gemini
  5. Return Gemini's response to the browser

  Conversation history:
  The browser sends the full history of the conversation so far.
  This lets the AI remember what was said earlier in the same chat.
  Example: User asks "what laptops do you have?" then "which is cheapest?"
  The AI understands "which" refers to laptops because it has the history.
*/
router.post("/chat", async (req, res) => {
  const { message, history = [] } = req.body;

  if (!message || typeof message !== "string") {
    return res.status(400).json({ message: "Message is required" });
  }

  if (message.trim().length > 500) {
    return res.status(400).json({ message: "Message is too long. Keep it under 500 characters." });
  }

  // Fetch products from database to give the AI current information
  const products = await Product.find({ stock: { $gt: 0 } })
    .select("name category price stock description")
    .lean(); // .lean() returns plain JS objects instead of Mongoose documents (faster)

  // Build the context — this is injected as a system message
  const productContext = `
Current available products in our store:
${formatProductsForAI(products)}

The customer's question: ${message}
`;

  const model = getModel();

  /*
    Start a chat session with the conversation history.
    history is an array like:
    [
      { role: "user",  parts: [{ text: "what laptops do you have?" }] },
      { role: "model", parts: [{ text: "We have 3 laptops..." }] },
    ]
    Gemini uses this to maintain context across messages.
  */
  const chat = model.startChat({
    history: history.map((msg) => ({
      role: msg.role,
      parts: [{ text: msg.text }],
    })),
  });

  // Send the message with product context to Gemini
  const result = await chat.sendMessage(productContext);
  const aiResponse = result.response.text();

  res.json({ reply: aiResponse });
});

// ─── POST /api/ai/search ──────────────────────────────────────────────────────
/*
  Smart search endpoint.
  Regular search only matches exact words in product names.
  AI search understands intent and meaning.

  Example:
  Regular search "good for gaming" → no results (no product named that)
  AI search "good for gaming" → recommends high-spec laptops and explains why

  How it works:
  1. Get the search query from the browser
  2. Fetch ALL products from MongoDB
  3. Ask Gemini: "which of these products match this query and why?"
  4. Gemini returns product names that match
  5. We filter our products array to those names
  6. Return both the matched products AND the AI's explanation
*/
router.post("/search", async (req, res) => {
  const { query } = req.body;

  if (!query || typeof query !== "string") {
    return res.status(400).json({ message: "Search query is required" });
  }

  const products = await Product.find({}).select("name category price stock description").lean();

  const prompt = `
A customer is searching for: "${query}"

Here are all available products:
${formatProductsForAI(products)}

Task:
1. Identify which products best match what the customer is looking for
2. Return ONLY a JSON array of product names that match, ordered by relevance
3. Then write one short sentence explaining why these match
4. Format your response exactly like this:
PRODUCTS: ["Product Name 1", "Product Name 2"]
REASON: Your explanation here.

If nothing matches, return:
PRODUCTS: []
REASON: No products match this search.
`;

  const model = getModel();
  const result = await model.generateContent(prompt);
  const aiText = result.response.text();

  // Parse the AI's structured response
  const productsMatch = aiText.match(/PRODUCTS:\s*(\[.*?\])/s);
  const reasonMatch = aiText.match(/REASON:\s*(.+)/);

  let matchedNames = [];
  let reason = "";

  try {
    matchedNames = productsMatch ? JSON.parse(productsMatch[1]) : [];
    reason = reasonMatch ? reasonMatch[1].trim() : "";
  } catch {
    matchedNames = [];
    reason = "Could not process search results.";
  }

  // Filter original products to only the matched ones (preserves full product data)
  const matchedProducts = products.filter((p) =>
    matchedNames.some((name) =>
      p.name.toLowerCase().includes(name.toLowerCase())
    )
  );

  res.json({
    products: matchedProducts,
    reason,
    query,
  });
});

// ─── POST /api/ai/describe ────────────────────────────────────────────────────
/*
  Admin tool: generate a professional product description automatically.
  Admin types basic specs, AI writes a full description.

  Example input:  "Samsung 55 inch 4K TV, HDR, smart TV, 3 HDMI ports"
  Example output: "Experience stunning 4K clarity with the Samsung 55-inch
                   Smart TV. With HDR technology, every scene comes alive..."
*/
router.post("/describe", async (req, res) => {
  const { specs } = req.body;

  if (!specs || typeof specs !== "string") {
    return res.status(400).json({ message: "Product specs are required" });
  }

  const prompt = `
Write a professional and compelling product description for an Ethiopian electronics store.

Product specs provided by the admin:
${specs}

Requirements:
- Write 2-3 sentences only
- Highlight the most important benefits, not just features
- Mention the key specs naturally
- Write in English
- Do not include price
- Do not use exclamation marks more than once
`;

  const model = getModel();
  const result = await model.generateContent(prompt);
  const description = result.response.text().trim();

  res.json({ description });
});

// ─── POST /api/ai/recommend ───────────────────────────────────────────────────
/*
  Product recommendations based on what a user is currently viewing.
  Called from the ProductDetails page.

  Example: User is viewing "HP Laptop"
  AI recommends: "Samsung USB Hub", "HP Laptop Bag", "Logitech Mouse"

  How it works:
  1. Receive the current product the user is viewing
  2. Fetch all other available products
  3. Ask Gemini which ones a customer who wants this product might also want
  4. Return up to 4 recommended products
*/
router.post("/recommend", async (req, res) => {
  const { productName, category } = req.body;

  if (!productName) {
    return res.status(400).json({ message: "Product name is required" });
  }

  // Get other products (not the current one)
  const products = await Product.find({
    stock: { $gt: 0 },
    name: { $ne: productName },
  })
    .select("name category price stock description")
    .lean();

  const prompt = `
A customer is viewing: "${productName}" (Category: ${category})

Other available products:
${formatProductsForAI(products)}

Task: Which 3-4 products from the list would this customer most likely also want to buy?
Think about accessories, complementary products, or useful additions.

Return ONLY a JSON array of product names. Nothing else.
Example: ["Product A", "Product B", "Product C"]
`;

  const model = getModel();
  const result = await model.generateContent(prompt);
  const aiText = result.response.text().trim();

  let recommendedNames = [];
  try {
    // Extract JSON array from AI response
    const match = aiText.match(/\[.*?\]/s);
    recommendedNames = match ? JSON.parse(match[0]) : [];
  } catch {
    recommendedNames = [];
  }

  // Return full product objects for the matched names
  const recommended = products.filter((p) =>
    recommendedNames.some((name) =>
      p.name.toLowerCase().includes(name.toLowerCase())
    )
  );

  res.json({ recommended });
});

module.exports = router;
