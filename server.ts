import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Helper to fetch bible verses
  async function fetchBiblePassage(reference: string) {
    try {
      const response = await fetch(`https://bible-api.com/${encodeURIComponent(reference)}`);
      if (!response.ok) return null;
      const data = await response.json();
      return data;
    } catch (e) {
      console.error("Bible API error", e);
      return null;
    }
  }

  app.post("/api/chat", async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(500).json({ error: "Gemini API Key missing" });
      }

      const { messages } = req.body;
      if (!messages || !Array.isArray(messages) || messages.length === 0) {
        return res.status(400).json({ error: "Invalid messages" });
      }

      const ai = new GoogleGenAI({ apiKey, httpOptions: { headers: { 'User-Agent': 'aistudio-build' } } });
      const latestMessage = messages[messages.length - 1].content;
      const historyText = messages.map((m: any) => `${m.role}: ${m.content}`).join('\n');

      // Step 1: Find relevant passages
      const searchPrompt = `Given the following conversation history, identify the biblical topic, question, or specific verse the user is asking about in their latest message.
Find 3 to 8 highly relevant Bible passages that address this.
Return ONLY a JSON array of string references (e.g., ["John 3:16", "Psalm 23:1-4"]). If no passages apply, return [].
Conversation:
${historyText}`;

      const searchResponse = await ai.models.generateContent({
        model: "gemini-3.6-flash",
        contents: searchPrompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: { type: Type.STRING }
          }
        }
      });

      let references: string[] = [];
      try {
        const text = searchResponse.text;
        if (text) {
          references = JSON.parse(text);
        }
      } catch (e) {
        console.error("Error parsing references", e);
      }

      // Step 2: Fetch the passages
      const passagesText: string[] = [];
      const fetchedPassages = [];
      for (const ref of references) {
        const data = await fetchBiblePassage(ref);
        if (data && data.text) {
          passagesText.push(`${data.reference}: ${data.text.trim()}`);
          fetchedPassages.push({ reference: data.reference, text: data.text.trim() });
        }
      }

      // Step 3: Generate the final answer
      const systemInstruction = `You are BibleGuide AI, a friendly AI Bible assistant.
Users will ask questions about the Bible, Christianity, faith, prayer, difficult life situations, etc.
You must answer from a biblical and spiritually encouraging perspective, using relevant Bible passages as your foundation.
IMPORTANT:
- Never invent Bible verses or attribute statements incorrectly.
- If the Bible does not directly answer a question, clearly say so.
- Keep normal answers concise and readable.
- Provide a "📖 Biblical Answer", "Understanding the Passage", and "🌿 Spiritual Encouragement" where appropriate.
- If the user asks for prayer, provide a short prayer based on biblical principles.
- Use the provided Scripture Context to ground your answer. Do not just paste the context, integrate it naturally and explain it.
- Format Bible references in your answer as clickable markdown links using "#verse" as the URL (e.g., [John 3:16](#verse)).`;

      const finalPrompt = `Scripture Context (Use this to answer the user):
${passagesText.join('\n\n')}

Conversation History:
${historyText}

Please provide your helpful, friendly, and biblically grounded answer to the latest user message.`;

      const responseStream = await ai.models.generateContentStream({
        model: "gemini-3.6-flash",
        contents: finalPrompt,
        config: { systemInstruction }
      });

      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache");
      res.setHeader("Connection", "keep-alive");

      // Send the fetched passages first as metadata
      res.write(`data: ${JSON.stringify({ type: 'passages', data: fetchedPassages })}\n\n`);

      for await (const chunk of responseStream) {
        if (chunk.text) {
           res.write(`data: ${JSON.stringify({ type: 'text', data: chunk.text })}\n\n`);
        }
      }
      res.write(`data: ${JSON.stringify({ type: 'done' })}\n\n`);
      res.end();
    } catch (error: any) {
      console.error("Chat Error:", error);
      res.status(500).json({ error: "Failed to process chat" });
    }
  });

  // Basic search API for the Bible reader
  app.get("/api/bible/search", async (req, res) => {
    const q = req.query.q as string;
    if (!q) return res.status(400).json({ error: "Missing query" });
    
    // Instead of using Gemini for exact text search, we can use bible-api.com search
    try {
      const response = await fetch(`https://bible-api.com/?search=${encodeURIComponent(q)}`);
      if (!response.ok) return res.status(response.status).json({ error: "Search failed" });
      const data = await response.json();
      res.json(data);
    } catch (e) {
      res.status(500).json({ error: "Internal error" });
    }
  });
  
  // Concept search API (using Gemini)
  app.post("/api/bible/concept-search", async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(500).json({ error: "Gemini API Key missing" });
      }
      const { query } = req.body;
      const ai = new GoogleGenAI({ apiKey, httpOptions: { headers: { 'User-Agent': 'aistudio-build' } } });
      const searchPrompt = `The user is searching the Bible for a concept: "${query}".
Find 3 to 8 highly relevant Bible passages that address this concept.
Return ONLY a JSON array of string references (e.g., ["John 3:16", "Psalm 23:1-4"]).`;

      const searchResponse = await ai.models.generateContent({
        model: "gemini-3.6-flash",
        contents: searchPrompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: { type: Type.STRING }
          }
        }
      });
      let references: string[] = [];
      try {
        const text = searchResponse.text;
        if (text) {
          references = JSON.parse(text);
        }
      } catch (e) {}

      const fetchedPassages = [];
      for (const ref of references) {
        const data = await fetchBiblePassage(ref);
        if (data && data.text) {
          fetchedPassages.push({ reference: data.reference, text: data.text.trim() });
        }
      }
      res.json({ passages: fetchedPassages });
    } catch (e) {
      res.status(500).json({ error: "Internal error" });
    }
  });

  // Chapter fetch API
  app.get("/api/bible/passage", async (req, res) => {
    const ref = req.query.ref as string;
    if (!ref) return res.status(400).json({ error: "Missing reference" });
    try {
      const data = await fetchBiblePassage(ref);
      res.json(data || { error: "Not found" });
    } catch (e) {
      res.status(500).json({ error: "Internal error" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
