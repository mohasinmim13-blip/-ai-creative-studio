import express from "express";
import dotenv from "dotenv";
import { InferenceClient } from "@huggingface/inference";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;
const __dirname = path.dirname(fileURLToPath(import.meta.url));

app.use(express.json({ limit: "2mb" }));

// Serve the website files from the repository root
app.get("/", (_req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

app.get("/style.css", (_req, res) => {
  res.sendFile(path.join(__dirname, "style.css"));
});

app.get("/app.js", (_req, res) => {
  res.sendFile(path.join(__dirname, "app.js"));
});

// Check AI connection
app.get("/api/status", (_req, res) => {
  res.json({
    imageAIConfigured: Boolean(process.env.HF_TOKEN)
  });
});

// Generate an AI image
app.post("/api/generate", async (req, res) => {
  try {
    const prompt = String(req.body?.prompt || "").trim();
    const style = String(req.body?.style || "").trim();

    if (!prompt) {
      return res.status(400).json({
        error: "Please enter an image prompt."
      });
    }

    if (!process.env.HF_TOKEN) {
      return res.status(503).json({
        error: "AI is not connected. HF_TOKEN is missing."
      });
    }

    const client = new InferenceClient(process.env.HF_TOKEN);

    const imageBlob = await client.textToImage({
      model: "black-forest-labs/FLUX.1-schnell",
      inputs: style ? `${prompt}, ${style}` : prompt,
      provider: "auto"
    });

    const buffer = Buffer.from(
      await imageBlob.arrayBuffer()
    );

    res.json({
      image: `data:${imageBlob.type || "image/png"};base64,${buffer.toString("base64")}`
    });

  } catch (error) {
    console.error("Image generation error:", error);

    res.status(502).json({
      error: "Image generation failed. Check your AI token and provider availability."
    });
  }
});

app.listen(PORT, () => {
  console.log(`AI Creative Studio running on port ${PORT}`);
});
