import express from "express";
import dotenv from "dotenv";
import { InferenceClient } from "@huggingface/inference";
import sharp from "sharp";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.use(express.json({ limit: "25mb" }));
app.use(express.static(__dirname));

const hf = process.env.HF_TOKEN
  ? new InferenceClient(process.env.HF_TOKEN)
  : null;

const IMAGE_MODEL = process.env.IMAGE_MODEL || "black-forest-labs/FLUX.1-schnell";
const SVG_MODEL = process.env.SVG_MODEL || "Qwen/Qwen2.5-7B-Instruct";

const sizes = {
  "720": [1280, 720],
  "1080": [1920, 1080],
  "2k": [2560, 1440],
  "4k": [3840, 2160]
};

function dimensionsFor(ratio, quality) {
  const [w, h] = sizes[quality] || sizes["1080"];
  const [rw, rh] = (ratio || "16:9").split(":").map(Number);
  const aspect = rw / rh;
  if (aspect >= 1) return [w, Math.round(w / aspect)];
  return [Math.round(h * aspect), h];
}

function dataUrl(buffer, mime = "image/png") {
  return `data:${mime};base64,${buffer.toString("base64")}`;
}

app.get("/api/status", (_req, res) => {
  res.json({
    server: "online",
    imageConfigured: Boolean(hf),
    svgConfigured: Boolean(hf),
    imageModel: IMAGE_MODEL,
    message: hf ? "AI provider token detected." : "HF_TOKEN is missing."
  });
});

app.post("/api/generate-image", async (req, res) => {
  try {
    if (!hf) return res.status(503).json({ error: "Server token is not configured. Add HF_TOKEN in Render Environment." });

    const { prompt, negativePrompt = "", ratio = "16:9", quality = "1080", upscale = false } = req.body || {};
    if (!prompt || prompt.trim().length < 3) return res.status(400).json({ error: "Please enter a detailed image prompt." });

    // FLUX.1-schnell is commonly used at 1024px-class dimensions.
    const [targetW, targetH] = dimensionsFor(ratio, quality);
    const genW = Math.min(1024, Math.round(1024 * Math.sqrt(targetW / targetH) / 16) * 16);
    const genH = Math.min(1024, Math.round(genW / (targetW / targetH) / 16) * 16);
    const fullPrompt = negativePrompt.trim()
      ? `${prompt.trim()}\nAvoid: ${negativePrompt.trim()}`
      : prompt.trim();

    const generated = await hf.textToImage({
      model: IMAGE_MODEL,
      inputs: fullPrompt,
      parameters: { width: genW, height: genH, num_inference_steps: 4 }
    });

    const inputBuffer = Buffer.from(await generated.arrayBuffer());
    const outputBuffer = await sharp(inputBuffer)
      .resize(targetW, targetH, { fit: "cover", position: "centre", kernel: sharp.kernel.lanczos3 })
      .png()
      .toBuffer();

    res.json({
      image: dataUrl(outputBuffer),
      width: targetW,
      height: targetH,
      quality,
      upscale: Boolean(upscale),
      upscaleNote: upscale
        ? "4K/selected-size enlargement completed with high-quality Lanczos resizing. This is not AI detail reconstruction."
        : "Image resized to the selected output dimensions."
    });
  } catch (error) {
    console.error("Image generation error:", error);
    res.status(500).json({ error: error.message || "Image generation failed. Check your Hugging Face token, model access, and provider availability." });
  }
});

function extractSvg(text) {
  const match = String(text || "").match(/<svg[\s\S]*?<\/svg>/i);
  if (!match) return null;
  let svg = match[0]
    .replace(/```(?:svg|xml|html)?/gi, "")
    .replace(/```/g, "")
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*')/gi, "")
    .replace(/javascript:/gi, "");
  if (!/xmlns=/.test(svg)) svg = svg.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"');
  return svg;
}

app.post("/api/generate-svg", async (req, res) => {
  try {
    if (!hf) return res.status(503).json({ error: "Server token is not configured. Add HF_TOKEN in Render Environment." });
    const { prompt, style = "Premium vector", ratio = "16:9" } = req.body || {};
    if (!prompt || prompt.trim().length < 3) return res.status(400).json({ error: "Please describe the SVG artwork you want." });

    const [w, h] = dimensionsFor(ratio, "1080");
    const completion = await hf.chatCompletion({
      model: SVG_MODEL,
      messages: [
        {
          role: "system",
          content: "You are an expert SVG vector designer. Return ONLY one complete, valid, self-contained SVG document. No markdown fences, no explanation. Use clean editable vector shapes, gradients where useful, balanced composition, and a viewBox matching the requested canvas. Do not use external images, scripts, event handlers, or foreignObject."
        },
        {
          role: "user",
          content: `Create a professional ${style} SVG design. Canvas ${w} by ${h}. User brief: ${prompt.trim()}. Return only SVG code.`
        }
      ],
      max_tokens: 1800,
      temperature: 0.7
    });

    const raw = completion.choices?.[0]?.message?.content || "";
    const svg = extractSvg(raw);
    if (!svg) throw new Error("The SVG model did not return valid SVG markup. Try a simpler prompt or another attempt.");
    res.json({ svg, width: w, height: h });
  } catch (error) {
    console.error("SVG generation error:", error);
    res.status(500).json({ error: error.message || "SVG generation failed. Check model availability." });
  }
});

app.listen(PORT, () => {
  console.log(`CanvasAI Studio running on port ${PORT}`);
});
