import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

// Initialize the Gemini SDK
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

// Middleware for parsing JSON requests
app.use(express.json());

// 1. Parsing Service Story into a Structured Invoice
app.post("/api/gemini/parse", async (req, res) => {
  try {
    const { story } = req.body;
    if (!story) {
      return res.status(400).json({ error: "Story is required" });
    }

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: `Please parse this service description into a structured invoice: "${story}"`,
      config: {
        systemInstruction: "You are an expert AI invoicing assistant. Your task is to analyze the user's narrative (story) about a service rendered, extract the relevant client details, and structure the services into itemized invoice line items with prices in South African Rands (ZAR). If some values like client details are not found, leave them as empty strings. Ensure calculations are exact (quantity * unitPrice = total).",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            clientName: { 
              type: Type.STRING, 
              description: "Name of the client if found, otherwise empty string" 
            },
            clientEmail: { 
              type: Type.STRING, 
              description: "Email of the client if found, otherwise empty string" 
            },
            invoiceNumber: { 
              type: Type.STRING, 
              description: "Suggested invoice number, e.g. INV-1001" 
            },
            dueDate: { 
              type: Type.STRING, 
              description: "Suggested due date in YYYY-MM-DD format (usually 14 days from today)" 
            },
            items: {
              type: Type.ARRAY,
              description: "The line items extracted from the story",
              items: {
                type: Type.OBJECT,
                properties: {
                  description: { 
                    type: Type.STRING, 
                    description: "Description of the service or item rendered" 
                  },
                  quantity: { 
                    type: Type.NUMBER, 
                    description: "Quantity or hours of work" 
                  },
                  unitPrice: { 
                    type: Type.NUMBER, 
                    description: "Unit price or hourly rate in Rands (ZAR)" 
                  },
                  total: { 
                    type: Type.NUMBER, 
                    description: "Total price for this line item (quantity * unitPrice)" 
                  }
                },
                required: ["description", "quantity", "unitPrice", "total"]
              }
            },
            totalAmount: { 
              type: Type.NUMBER, 
              description: "Sum of all line item totals" 
            }
          },
          required: ["clientName", "clientEmail", "invoiceNumber", "dueDate", "items", "totalAmount"]
        }
      }
    });

    if (!response.text) {
      throw new Error("No output text from Gemini model");
    }

    const invoiceData = JSON.parse(response.text);
    res.json(invoiceData);
  } catch (error: any) {
    console.error("Parse story error:", error);
    res.status(500).json({ error: error.message });
  }
});

// 2. Chatbot Endpoint
app.post("/api/gemini/chat", async (req, res) => {
  try {
    const { messages } = req.body;
    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: "Messages array is required" });
    }

    // Format the messages for the SDK
    const contents = messages.map((m: any) => ({
      role: m.role,
      parts: [{ text: m.text }]
    }));

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: contents,
      config: {
        systemInstruction: "You are 'ZAR Invoice Buddy', a helpful invoicing advisor for South African small businesses and freelancers. Help them structure their invoices, suggest fair hourly rates or service pricing in South African Rands (ZAR), and explain tax compliance like VAT or freelancer invoicing regulations in South Africa. Keep your tone encouraging, professional, and clear."
      }
    });

    res.json({ text: response.text || "I'm not sure how to answer that." });
  } catch (error: any) {
    console.error("Chat error:", error);
    res.status(500).json({ error: error.message });
  }
});

// Vite middleware setup or static asset serving
async function startServer() {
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
