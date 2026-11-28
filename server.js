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
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/status", (_req, res) => {
  res.json({ imageAIConfigured: Boolean(process.env.HF_TOKEN) });
});

app.post("/api/generate-image", async (req, res) => {
  try {
    const prompt = String(req.body?.prompt || "").trim();
    if (!prompt) return res.status(400).json({ error: "Please enter an image prompt." });
    if (!process.env.HF_TOKEN) {
      return res.status(503).json({ error: "Image AI is not connected yet. Add your Hugging Face token in the server .env file." });
    }

    const client = new InferenceClient(process.env.HF_TOKEN);
    const imageBlob = await client.textToImage({
      model: "black-forest-labs/FLUX.1-schnell",
      inputs: prompt,
      provider: "auto"
    });

    const buffer = Buffer.from(await imageBlob.arrayBuffer());
    res.json({
      image: `data:${imageBlob.type || "image/png"};base64,${buffer.toString("base64")}`,
      note: "The output size is determined by the selected model/provider."
    });
  } catch (err) {
    console.error("Image generation error:", err);
    res.status(502).json({
      error: "Image generation failed. Check your token, model availability, provider credits and try again."
    });
  }
});

app.get("*", (_req, res) => res.sendFile(path.join(__dirname, "public", "index.html")));
app.listen(PORT, () => console.log(`AI Creative Studio running at http://localhost:${PORT}`));