type FontOption = {
  label: string;
  cssFamily: string;
};

const builtInFonts: FontOption[] = [
  { label: "Arial", cssFamily: "Arial, Helvetica, sans-serif" },
  { label: "Calibri", cssFamily: "Calibri, Arial, Helvetica, sans-serif" },
  { label: "Cambria", cssFamily: "Cambria, 'Times New Roman', Times, serif" },
  { label: "Garamond", cssFamily: "Garamond, 'Times New Roman', Times, serif" },
  { label: "Georgia", cssFamily: "Georgia, 'Times New Roman', Times, serif" },
  { label: "Segoe UI", cssFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif" },
  { label: "Tahoma", cssFamily: "Tahoma, Verdana, Segoe, sans-serif" },
  { label: "Times New Roman", cssFamily: "'Times New Roman', Times, serif" },
  { label: "Trebuchet MS", cssFamily: "'Trebuchet MS', Tahoma, sans-serif" },
  { label: "Verdana", cssFamily: "Verdana, Geneva, Tahoma, sans-serif" },
  { label: "Consolas", cssFamily: "Consolas, 'Courier New', Courier, monospace" },
  { label: "Courier New", cssFamily: "'Courier New', Courier, monospace" }
];

const fontFamilySelect = document.getElementById("fontFamily") as HTMLSelectElement;
const fontWeightSelect = document.getElementById("fontWeight") as HTMLSelectElement;
const fileInput = document.getElementById("fontFile") as HTMLInputElement;
const textInput = document.getElementById("textInput") as HTMLTextAreaElement;
const previewBox = document.getElementById("previewBox") as HTMLDivElement;
const copyBtn = document.getElementById("copyBtn") as HTMLButtonElement;
const printBtn = document.getElementById("printBtn") as HTMLButtonElement;

type UploadedFont = { cssFamily: string; dataUrl: string; format: string };
const uploadedFonts: Map<string, UploadedFont> = new Map();

function populateFontFamilies(): void {
  // Group 1: Built-in/common fonts
  const builtInGroup = document.createElement("optgroup");
  builtInGroup.label = "Common fonts";
  for (const f of builtInFonts) {
    const opt = document.createElement("option");
    opt.value = f.cssFamily;
    opt.textContent = f.label;
    builtInGroup.appendChild(opt);
  }

  // Group 2: Uploaded fonts (initially empty)
  const uploadedGroup = document.createElement("optgroup");
  uploadedGroup.label = "Uploaded fonts";
  uploadedGroup.id = "uploadedFontsGroup";

  fontFamilySelect.appendChild(builtInGroup);
  fontFamilySelect.appendChild(uploadedGroup);

  // Default selection
  fontFamilySelect.value = builtInFonts[0].cssFamily;
}

function updatePreview(): void {
  const cssFamily = fontFamilySelect.value;
  const weight = fontWeightSelect.value;
  previewBox.style.fontFamily = cssFamily;
  textInput.style.fontFamily = cssFamily;
  previewBox.style.fontWeight = weight as unknown as string;
  textInput.style.fontWeight = weight as unknown as string;
  previewBox.textContent = textInput.value;
}

async function handleFontUpload(file: File): Promise<void> {
  const arrayBuffer = await file.arrayBuffer();
  const familyName = deriveFontName(file.name);

  // Create a FontFace from the uploaded bytes.
  const fontFace = new FontFace(familyName, arrayBuffer);
  await fontFace.load();
  (document as any).fonts.add(fontFace);

  // Track uploaded font with a clean CSS family name token
  const cssFamily = `'${familyName}', ${fallbackForMonospaceGuess(file.name)}`;
  const dataUrl = await arrayBufferToDataUrl(arrayBuffer, guessFontMime(file.name));
  uploadedFonts.set(familyName, { cssFamily, dataUrl, format: guessFontFormat(file.name) });

  // Add to dropdown under Uploaded fonts group
  const uploadedGroup = document.getElementById("uploadedFontsGroup") as HTMLOptGroupElement;
  const opt = document.createElement("option");
  opt.value = cssFamily;
  opt.textContent = `${familyName} (uploaded)`;
  uploadedGroup.appendChild(opt);

  // Select the newly uploaded font
  fontFamilySelect.value = cssFamily;
  updatePreview();
}

function deriveFontName(filename: string): string {
  // Remove extension and non-alphanumeric except spaces & dashes for a tidy family name
  const base = filename.replace(/\.[^.]+$/, "");
  const cleaned = base.replace(/[^a-zA-Z0-9 -]/g, " ").trim();
  return cleaned || "Custom Font";
}

function fallbackForMonospaceGuess(filename: string): string {
  const lower = filename.toLowerCase();
  const looksMono = /mono|code|console|type|courier|consolas|menlo|source\s*code/.test(lower);
  return looksMono ? "monospace" : "sans-serif";
}

function guessFontMime(filename: string): string {
  const ext = filename.split('.').pop()?.toLowerCase();
  switch (ext) {
    case 'ttf': return 'font/ttf';
    case 'otf': return 'font/otf';
    case 'woff': return 'font/woff';
    case 'woff2': return 'font/woff2';
    default: return 'application/octet-stream';
  }
}

function guessFontFormat(filename: string): string {
  const ext = filename.split('.').pop()?.toLowerCase();
  switch (ext) {
    case 'ttf': return 'truetype';
    case 'otf': return 'opentype';
    case 'woff': return 'woff';
    case 'woff2': return 'woff2';
    default: return 'woff2';
  }
}

async function arrayBufferToDataUrl(buffer: ArrayBuffer, mime: string): Promise<string> {
  // Convert ArrayBuffer to base64 data URL
  let binary = '';
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode.apply(null, Array.from(bytes.subarray(i, i + chunkSize)) as unknown as number[]);
  }
  const base64 = btoa(binary);
  return `data:${mime};base64,${base64}`;
}

async function copyToClipboard(text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    flash(copyBtn, "Copied!");
  } catch {
    flash(copyBtn, "Copy failed");
  }
}

function flash(el: HTMLElement, message: string): void {
  const original = el.textContent || "";
  el.textContent = message;
  setTimeout(() => {
    el.textContent = original;
  }, 1200);
}

function printContent(): void {
  // Prepare a printable window with only the preview content
  const win = window.open("", "_blank", "noopener,noreferrer");
  if (!win) return;
  const cssFamily = fontFamilySelect.value;
  const weight = fontWeightSelect.value;
  const text = previewBox.textContent || "";

  // Extract the first font family token (possibly quoted)
  const firstFamilyMatch = cssFamily.match(/^\s*(['\"][^'\"]+['\"]|[^,]+)/);
  const firstFamilyRaw = firstFamilyMatch ? firstFamilyMatch[1].trim() : '';
  const firstFamily = firstFamilyRaw.replace(/^['\"]|['\"]$/g, "");

  // If uploaded, inject @font-face with data URL
  let fontFaceBlock = "";
  const uploaded = uploadedFonts.get(firstFamily);
  if (uploaded) {
    fontFaceBlock = `@font-face { font-family: '${firstFamily}'; src: url(${uploaded.dataUrl}) format('${uploaded.format}'); font-weight: normal; font-style: normal; font-display: swap; }`;
  }

  win.document.open();
  win.document.write(`<!doctype html>
  <html><head><meta charset="utf-8"><title>Print</title>
  <style>
    ${fontFaceBlock}
    @page { margin: 20mm; }
    body { margin: 0; padding: 20px; }
    .print { white-space: pre-wrap; font-family: ${cssFamily}; font-weight: ${weight}; font-size: 20px; line-height: 1.5; }
  </style>
  </head><body>
    <div class="print"></div>
  </body></html>`);
  win.document.close();
  const container = win.document.querySelector(".print") as HTMLDivElement;
  container.textContent = text;
  // Wait a tick to ensure fonts apply
  setTimeout(() => {
    win.print();
    win.close();
  }, 50);
}

function bindEvents(): void {
  fontFamilySelect.addEventListener("change", updatePreview);
  fontWeightSelect.addEventListener("change", updatePreview);
  textInput.addEventListener("input", updatePreview);

  fileInput.addEventListener("change", async () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    await handleFontUpload(file);
    fileInput.value = ""; // reset for same-file re-upload
  });

  copyBtn.addEventListener("click", () => copyToClipboard(textInput.value));
  printBtn.addEventListener("click", printContent);
}

function main(): void {
  populateFontFamilies();
  bindEvents();
  updatePreview();
}

main();


