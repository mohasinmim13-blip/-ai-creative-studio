const $ = (id) => document.getElementById(id);
let currentImage = null;
let currentSvg = null;

const imageExamples = [
  "A luxurious editorial still life of a sculptural glass vase with a single white magnolia branch, soft morning light, warm limestone backdrop, subtle shadows, premium art direction, tactile natural textures, refined minimal composition, no text, no watermark.",
  "A cinematic fantasy landscape with an ancient stone bridge crossing a misty alpine river, distant snow-covered mountains, dramatic clouds, soft golden sunrise, atmospheric depth, ultra-detailed environment concept art, no text.",
  "A premium product photograph of a matte black perfume bottle on dark volcanic stone, delicate water droplets, dramatic side lighting, subtle amber reflections, luxury fragrance campaign, crisp material detail, no text, no watermark."
];

function showMessage(id, text, success = false) {
  const el = $(id);
  el.textContent = text;
  el.hidden = false;
  el.classList.toggle("success", success);
}
function clearMessage(id) { $(id).hidden = true; }
function setBusy(buttonId, busy, label) {
  const btn = $(buttonId);
  btn.disabled = busy;
  btn.dataset.original ||= btn.innerHTML;
  btn.innerHTML = busy ? `<span>◌</span> ${label || "Working..."}` : btn.dataset.original;
}
function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
function downloadDataUrl(dataUrl, filename) {
  const a = document.createElement("a");
  a.href = dataUrl; a.download = filename; a.click();
}
function addStyle(prompt, style) {
  return `${prompt.trim()}\nVisual direction: ${style}.`;
}

$("imagePrompt").addEventListener("input", () => $("promptCount").textContent = `${$("imagePrompt").value.length} / 3000`);
$("svgPrompt").addEventListener("input", () => $("svgCount").textContent = `${$("svgPrompt").value.length} / 2000`);
$("imageExample").addEventListener("click", () => {
  const sample = imageExamples[Math.floor(Math.random() * imageExamples.length)];
  $("imagePrompt").value = sample;
  $("promptCount").textContent = `${sample.length} / 3000`;
});
$("clearImagePrompt").addEventListener("click", () => { $("imagePrompt").value = ""; $("promptCount").textContent = "0 / 3000"; });
$("svgExample").addEventListener("click", () => {
  $("svgPrompt").value = "Create a refined botanical emblem for a premium tea brand: a delicate tea leaf inside a circular seal, elegant serif lettering reading 'THE QUIET LEAF', muted sage green and warm ivory palette, balanced symmetrical layout, clean editable vector shapes, no raster images.";
  $("svgCount").textContent = `${$("svgPrompt").value.length} / 2000`;
});
$("clearSvgPrompt").addEventListener("click", () => { $("svgPrompt").value = ""; $("svgCount").textContent = "0 / 2000"; });

$("generateImage").addEventListener("click", async () => {
  clearMessage("imageMessage");
  const prompt = $("imagePrompt").value.trim();
  if (prompt.length < 5) return showMessage("imageMessage", "Please write a more detailed prompt first.");
  setBusy("generateImage", true, "Generating image...");
  try {
    const response = await fetch("/api/generate-image", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        prompt: addStyle(prompt, $("imageStyle").value),
        negativePrompt: $("negativePrompt").value,
        ratio: $("imageRatio").value,
        quality: "1080"
      })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Image generation failed.");
    currentImage = data.image;
    $("imageStage").innerHTML = "";
    const img = document.createElement("img");
    img.src = currentImage; img.alt = "Generated AI artwork";
    $("imageStage").appendChild(img);
    $("imageDimensions").textContent = `${data.width} × ${data.height} px · ${data.quality}`;
    $("exportHelp").textContent = "Choose resolution and format";
    $("openDownload").disabled = false;
    showMessage("imageMessage", "Image generated successfully. You can now choose your download size.", true);
  } catch (err) {
    showMessage("imageMessage", err.message);
  } finally { setBusy("generateImage", false); }
});

$("openDownload").addEventListener("click", () => $("downloadModal").hidden = false);
$("closeDownload").addEventListener("click", () => $("downloadModal").hidden = true);
$("downloadModal").addEventListener("click", e => { if (e.target === $("downloadModal")) $("downloadModal").hidden = true; });
$("confirmDownload").addEventListener("click", async () => {
  if (!currentImage) return;
  const size = $("downloadSize").value;
  const format = $("downloadFormat").value;
  const [base64Header, base64Body] = currentImage.split(",");
  const source = await fetch(currentImage).then(r => r.blob());
  let bitmap;
  try { bitmap = await createImageBitmap(source); } catch { return; }
  const [rw, rh] = $("imageRatio").value.split(":").map(Number);
  const [maxW, maxH] = size === "720" ? [1280,720] : size === "1080" ? [1920,1080] : size === "2k" ? [2560,1440] : [3840,2160];
  const ratio = rw / rh;
  const width = ratio >= 1 ? maxW : Math.round(maxH * ratio);
  const height = ratio >= 1 ? Math.round(maxW / ratio) : maxH;
  const canvas = document.createElement("canvas");
  canvas.width = width; canvas.height = height;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = $("upscaleCheck").checked ? "high" : "medium";
  if (format === "jpg") { ctx.fillStyle = "#ffffff"; ctx.fillRect(0,0,width,height); }
  ctx.drawImage(bitmap, 0, 0, width, height);
  const mime = format === "jpg" ? "image/jpeg" : "image/png";
  canvas.toBlob(blob => {
    if (blob) downloadBlob(blob, `canvasai-${size}p.${format}`);
    $("downloadModal").hidden = true;
  }, mime, .94);
});

$("generateSvg").addEventListener("click", async () => {
  clearMessage("svgMessage");
  const prompt = $("svgPrompt").value.trim();
  if (prompt.length < 5) return showMessage("svgMessage", "Please describe the vector artwork first.");
  setBusy("generateSvg", true, "Creating SVG...");
  try {
    const response = await fetch("/api/generate-svg", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt, style: $("svgStyle").value, ratio: $("svgRatio").value })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "SVG generation failed.");
    currentSvg = data.svg;
    $("svgStage").innerHTML = currentSvg;
    $("svgDimensions").textContent = `${data.width} × ${data.height} px · SVG`;
    $("svgExportHelp").textContent = "Download scalable vector artwork";
    $("downloadSvg").disabled = false;
    showMessage("svgMessage", "SVG created successfully. Download your editable vector file.", true);
  } catch (err) {
    showMessage("svgMessage", err.message);
  } finally { setBusy("generateSvg", false); }
});
$("downloadSvg").addEventListener("click", () => {
  if (!currentSvg) return;
  downloadBlob(new Blob([currentSvg], { type: "image/svg+xml;charset=utf-8" }), "canvasai-artwork.svg");
});

fetch("/api/status").then(r => r.json()).then(data => {
  $("statusText").textContent = data.imageConfigured ? "AI provider connected" : "Token needed";
  document.querySelector(".status").classList.toggle("online", data.imageConfigured);
}).catch(() => { $("statusText").textContent = "Server unavailable"; });
