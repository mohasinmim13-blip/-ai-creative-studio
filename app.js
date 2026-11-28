const $ = (id) => document.getElementById(id);
let currentImageUrl = null;
let currentSvgMarkup = null;

const promptEl = $("prompt");
const notice = $("notice");
const resultImage = $("resultImage");
const svgPreview = $("svgPreview");
const emptyState = $("emptyState");
const loadingState = $("loadingState");
const generateBtn = $("generateBtn");

promptEl.addEventListener("input", () => $("charCount").textContent = `${promptEl.value.length} / 1800`);
$("sampleBtn").addEventListener("click", () => {
  promptEl.value = "An elegant Christmas botanical illustration with hand-painted pine branches, antique gold ornaments, tiny stars and warm candlelight on textured cream paper, refined vintage storybook style, beautiful detailed composition";
  promptEl.dispatchEvent(new Event("input"));
});

function setNotice(message, error=false) {
  notice.textContent = message;
  notice.style.color = error ? "#f0aaaa" : "#a5d6c2";
  notice.style.background = error ? "#251719" : "#101d1d";
  notice.style.borderColor = error ? "#63363c" : "#26433d";
}
function showLoading(on) {
  loadingState.hidden = !on;
  if (on) { emptyState.hidden = true; resultImage.hidden = true; svgPreview.hidden = true; }
  generateBtn.disabled = on;
}
function setExportEnabled(on) {
  ["pngBtn","jpgBtn","svgBtn"].forEach(id => $(id).disabled = !on);
}
function ratioSize(ratio) {
  const map = {"1:1":[1024,1024],"16:9":[1536,864],"9:16":[864,1536],"4:5":[1024,1280],"3:2":[1536,1024]};
  return map[ratio] || [1024,1024];
}
async function generateImage() {
  const prompt = promptEl.value.trim();
  if (!prompt) { setNotice("Please write a prompt first.", true); promptEl.focus(); return; }
  showLoading(true);
  setNotice("Sending your prompt to the image server...");
  const [width,height] = ratioSize($("ratio").value);
  try {
    const response = await fetch("/api/generate", {
      method:"POST", headers:{"Content-Type":"application/json"},
      body:JSON.stringify({prompt, style:$("style").value, aspectRatio:$("ratio").value, width, height})
    });
    if (!response.ok) {
      let detail = "";
      try { const data = await response.json(); detail = data.error || data.message || ""; } catch {}
      throw new Error(detail || `Server returned ${response.status}.`);
    }
    const contentType = response.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      const data = await response.json();
      if (!data.imageUrl && !data.image && !data.url) throw new Error("Server response did not include an image URL.");
      currentImageUrl = data.imageUrl || data.url || (data.image.startsWith("data:") ? data.image : `data:image/png;base64,${data.image}`);
    } else {
      const blob = await response.blob();
      currentImageUrl = URL.createObjectURL(blob);
    }
    resultImage.src = currentImageUrl;
    resultImage.hidden = false; emptyState.hidden = true; svgPreview.hidden = true;
    resultImage.onload = () => { $("previewMeta").textContent = `${resultImage.naturalWidth} × ${resultImage.naturalHeight}`; };
    currentSvgMarkup = null;
    setExportEnabled(true);
    setNotice("Image received successfully. You can now export it.");
  } catch (err) {
    emptyState.hidden = false;
    setNotice(`Image generation is not connected yet: ${err.message} Check that your server is running and its /api/generate route is configured.`, true);
  } finally { showLoading(false); }
}
generateBtn.addEventListener("click", generateImage);

function escapeXml(value) {
  return String(value).replace(/[<>&'"]/g, c => ({"<":"&lt;",">":"&gt;","&":"&amp;","'":"&apos;",'"':"&quot;"}[c]));
}
function createSvg() {
  const title = $("svgTitle").value.trim() || "CREATE SOMETHING";
  const subtitle = $("svgSubtitle").value.trim();
  const bg = $("bgColor").value;
  const fg = $("textColor").value;
  const titleSize = title.length > 22 ? 56 : 70;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1000" viewBox="0 0 1600 1000">
  <defs>
    <linearGradient id="wash" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${bg}"/><stop offset="1" stop-color="#34304b"/></linearGradient>
    <radialGradient id="glow"><stop offset="0" stop-color="#e7bd8b" stop-opacity=".34"/><stop offset="1" stop-color="#e7bd8b" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="1600" height="1000" fill="url(#wash)"/>
  <circle cx="1280" cy="180" r="390" fill="url(#glow)"/>
  <circle cx="1280" cy="180" r="245" fill="none" stroke="#e9c99c" stroke-opacity=".55" stroke-width="2"/>
  <circle cx="1280" cy="180" r="215" fill="none" stroke="#e9c99c" stroke-opacity=".2" stroke-width="1"/>
  <path d="M110 180 H390 M110 820 H390" stroke="${fg}" stroke-opacity=".35" stroke-width="2"/>
  <text x="110" y="145" fill="${fg}" opacity=".72" font-family="Arial,sans-serif" font-size="24" letter-spacing="9">A CREATIVE MOMENT</text>
  <text x="110" y="500" fill="${fg}" font-family="Georgia,serif" font-size="${titleSize}" font-weight="bold">${escapeXml(title)}</text>
  <text x="112" y="565" fill="${fg}" opacity=".78" font-family="Arial,sans-serif" font-size="27">${escapeXml(subtitle)}</text>
  <text x="110" y="870" fill="${fg}" opacity=".6" font-family="Arial,sans-serif" font-size="18" letter-spacing="7">IMAGINE · MAKE · SHARE</text>
  <path d="M1390 720 l18 42 42 18 -42 18 -18 42 -18 -42 -42 -18 42 -18z" fill="#e9c99c" opacity=".85"/>
  </svg>`;
  currentSvgMarkup = svg;
  currentImageUrl = null;
  resultImage.hidden = true; emptyState.hidden = true;
  svgPreview.innerHTML = svg; svgPreview.hidden = false;
  $("previewMeta").textContent = "1600 × 1000 · SVG";
  $("vectorPreview").innerHTML = svg;
  setExportEnabled(true);
  setNotice("Your vector design is ready. Download it as SVG, PNG or JPG.");
}
$("makeSvgBtn").addEventListener("click", createSvg);

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a"); a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1500);
}
function downloadSvg() {
  if (currentSvgMarkup) { downloadBlob(new Blob([currentSvgMarkup],{type:"image/svg+xml;charset=utf-8"}),"canvasai-design.svg"); return; }
  setNotice("SVG export is available for designs made with the Quick SVG Creator.", true);
}
async function exportRaster(format) {
  let source;
  if (currentSvgMarkup) {
    const blob = new Blob([currentSvgMarkup],{type:"image/svg+xml;charset=utf-8"});
    source = URL.createObjectURL(blob);
  } else if (currentImageUrl) source = currentImageUrl;
  else return;
  const img = new Image();
  img.onload = () => {
    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth || 1600; canvas.height = img.naturalHeight || 1000;
    const ctx = canvas.getContext("2d");
    if (format === "image/jpeg") { ctx.fillStyle="#ffffff"; ctx.fillRect(0,0,canvas.width,canvas.height); }
    ctx.drawImage(img,0,0,canvas.width,canvas.height);
    canvas.toBlob(blob => { if(blob) downloadBlob(blob,format==="image/png"?"canvasai-image.png":"canvasai-image.jpg"); },format,0.94);
    if (currentSvgMarkup) URL.revokeObjectURL(source);
  };
  img.onerror = () => setNotice("Could not prepare this image for export.",true);
  img.src = source;
}
$("pngBtn").addEventListener("click",()=>exportRaster("image/png"));
$("jpgBtn").addEventListener("click",()=>exportRaster("image/jpeg"));
$("svgBtn").addEventListener("click",downloadSvg);

$("helpBtn").addEventListener("click",()=> $("helpModal").hidden=false);
$("closeHelp").addEventListener("click",()=> $("helpModal").hidden=true);
$("helpModal").addEventListener("click",e=>{if(e.target === $("helpModal")) $("helpModal").hidden=true;});
setExportEnabled(false);
createSvg();
setNotice("SVG creator is ready. AI image generation needs the server connection to be configured.");
