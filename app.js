const presets = [
  { id: "square", label: "Square", ratio: "1:1", width: 1080, height: 1080 },
  { id: "portrait", label: "Portrait", ratio: "4:5", width: 1080, height: 1350 },
  { id: "story", label: "Story/Reel", ratio: "9:16", width: 1080, height: 1920 },
  { id: "landscape", label: "Landscape", ratio: "1.91:1", width: 1080, height: 566 },
  { id: "wide", label: "Wide", ratio: "16:9", width: 1920, height: 1080 },
  { id: "classic", label: "Classic", ratio: "4:3", width: 1600, height: 1200 },
];

const baseSwatchColors = ["#ffffff", "#000000", "#f3f4f6", "#111827"];

const state = {
  image: null,
  imageName: "aspectico-export",
  imageWidth: 0,
  imageHeight: 0,
  exifSegment: null,
  imageSwatches: [],
  outputWidth: 1080,
  outputHeight: 1080,
  targetRatioWidth: 1,
  targetRatioHeight: 1,
  backgroundColor: "#ffffff",
  format: "image/jpeg",
  quality: 0.94,
  preserveExif: false,
  activePreset: "square",
  useSourceResolution: true,
};

const els = {
  dropZone: document.querySelector("#dropZone"),
  fileInput: document.querySelector("#fileInput"),
  replaceButton: document.querySelector("#replaceButton"),
  emptyState: document.querySelector("#emptyState"),
  previewCanvas: document.querySelector("#previewCanvas"),
  imageMeta: document.querySelector("#imageMeta"),
  presetGrid: document.querySelector("#presetGrid"),
  sourceSizeInput: document.querySelector("#sourceSizeInput"),
  widthInput: document.querySelector("#widthInput"),
  heightInput: document.querySelector("#heightInput"),
  colorInput: document.querySelector("#colorInput"),
  hexInput: document.querySelector("#hexInput"),
  paletteNote: document.querySelector("#paletteNote"),
  swatches: document.querySelector("#swatches"),
  formatInput: document.querySelector("#formatInput"),
  qualityControl: document.querySelector("#qualityControl"),
  qualityInput: document.querySelector("#qualityInput"),
  qualityValue: document.querySelector("#qualityValue"),
  exifControl: document.querySelector("#exifControl"),
  exifNote: document.querySelector("#exifNote"),
  preserveExifInput: document.querySelector("#preserveExifInput"),
  downloadButton: document.querySelector("#downloadButton"),
  buildMeta: document.querySelector("#buildMeta"),
};

function init() {
  renderPresets();
  renderSwatches();
  syncControls();
  bindEvents();
  renderPreview();
  loadBuildMetadata();
  registerServiceWorker();
}

function bindEvents() {
  els.replaceButton.addEventListener("click", () => els.fileInput.click());
  els.dropZone.addEventListener("click", (event) => {
    if (!state.image && event.target !== els.fileInput) {
      els.fileInput.click();
    }
  });
  els.dropZone.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      els.fileInput.click();
    }
  });
  els.fileInput.addEventListener("change", () => {
    const [file] = els.fileInput.files;
    if (file) {
      loadImageFile(file);
    }
  });

  ["dragenter", "dragover"].forEach((eventName) => {
    els.dropZone.addEventListener(eventName, (event) => {
      event.preventDefault();
      els.dropZone.classList.add("is-dragging");
    });
  });

  ["dragleave", "drop"].forEach((eventName) => {
    els.dropZone.addEventListener(eventName, (event) => {
      event.preventDefault();
      els.dropZone.classList.remove("is-dragging");
    });
  });

  els.dropZone.addEventListener("drop", (event) => {
    const file = [...event.dataTransfer.files].find((item) => item.type.startsWith("image/"));
    if (file) {
      loadImageFile(file);
    }
  });

  els.sourceSizeInput.addEventListener("change", () => {
    state.useSourceResolution = els.sourceSizeInput.checked;
    if (state.useSourceResolution) {
      updateSizeFromSourceOrPreset();
    }
    syncControls();
    renderPreview();
    updateMeta();
  });
  els.widthInput.addEventListener("input", () => updateCustomSize("width"));
  els.heightInput.addEventListener("input", () => updateCustomSize("height"));
  els.colorInput.addEventListener("input", () => updateBackground(els.colorInput.value));
  els.hexInput.addEventListener("input", () => {
    const normalized = normalizeHex(els.hexInput.value);
    if (normalized) {
      updateBackground(normalized);
    }
  });
  els.formatInput.addEventListener("change", () => {
    state.format = els.formatInput.value;
    syncExportControls();
  });
  els.qualityInput.addEventListener("input", () => {
    state.quality = Number(els.qualityInput.value);
    els.qualityValue.textContent = `${Math.round(state.quality * 100)}%`;
  });
  els.preserveExifInput.addEventListener("change", () => {
    state.preserveExif = els.preserveExifInput.checked;
  });
  els.downloadButton.addEventListener("click", downloadImage);
}

function renderPresets() {
  els.presetGrid.innerHTML = "";
  presets.forEach((preset) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "preset-button";
    button.dataset.id = preset.id;
    button.setAttribute("role", "radio");
    button.innerHTML = `<strong>${preset.label}</strong><span>${preset.ratio} · ${preset.width}×${preset.height}</span>`;
    button.addEventListener("click", () => applyPreset(preset));
    els.presetGrid.append(button);
  });
}

function renderSwatches(message) {
  els.swatches.innerHTML = "";
  els.paletteNote.textContent = message || (state.imageSwatches.length
    ? `${state.imageSwatches.length} sampled colors from this photo.`
    : state.image
      ? "No sampled colors found for this photo."
      : "Load a photo to see sampled colors.");
  getVisibleSwatches().forEach((color) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "swatch";
    button.style.background = color;
    button.setAttribute("aria-label", `Use ${color}`);
    button.addEventListener("click", () => updateBackground(color));
    els.swatches.append(button);
  });
}

async function loadImageFile(file) {
  revokeCurrentImage();
  state.imageSwatches = [];
  renderSwatches();
  state.imageName = file.name.replace(/\.[^.]+$/, "") || "aspectico-export";
  state.exifSegment = await safelyGetExifSegment(file);
  state.preserveExif = Boolean(state.exifSegment);

  const url = URL.createObjectURL(file);
  try {
    if ("createImageBitmap" in window) {
      state.image = await createImageBitmap(file, { imageOrientation: "from-image" });
      URL.revokeObjectURL(url);
    } else {
      state.image = await loadHtmlImage(url);
    }
    state.imageWidth = state.image.width;
    state.imageHeight = state.image.height;
    updateSizeFromSourceOrPreset();
    els.emptyState.hidden = true;
    els.previewCanvas.hidden = false;
    els.replaceButton.hidden = false;
    els.dropZone.classList.add("has-image");
    els.downloadButton.disabled = false;
    syncExportControls();
    renderPreview();
    updateImageSwatches();
    updateMeta();
  } catch {
    URL.revokeObjectURL(url);
    els.imageMeta.textContent = "That image could not be loaded.";
  }
}

async function safelyGetExifSegment(file) {
  try {
    return await getExifSegmentFromFile(file);
  } catch {
    return null;
  }
}

function updateImageSwatches() {
  try {
    state.imageSwatches = createImageSwatchesFromCanvas(els.previewCanvas, state.backgroundColor);
    renderSwatches();
  } catch {
    state.imageSwatches = [];
    renderSwatches("Could not sample colors from this photo.");
  }
}

function loadHtmlImage(url) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = url;
  });
}

function revokeCurrentImage() {
  if (state.image && typeof state.image.close === "function") {
    state.image.close();
  }
}

function applyPreset(preset) {
  state.activePreset = preset.id;
  state.targetRatioWidth = preset.width;
  state.targetRatioHeight = preset.height;
  updateSizeFromSourceOrPreset(preset);
  syncControls();
  renderPreview();
  updateMeta();
}

function updateCustomSize(changedDimension) {
  const nextWidth = clampInteger(Number(els.widthInput.value), 64, 8192);
  const nextHeight = clampInteger(Number(els.heightInput.value), 64, 8192);

  if (!nextWidth || !nextHeight) {
    return;
  }

  state.outputWidth = nextWidth;
  state.outputHeight = nextHeight;
  state.targetRatioWidth = nextWidth;
  state.targetRatioHeight = nextHeight;
  state.activePreset = findMatchingPreset(nextWidth, nextHeight)?.id || "custom";
  state.useSourceResolution = false;
  syncPresetButtons();
  syncSourceSizeControl();
  renderPreview();
  updateMeta();

  if (changedDimension === "width") {
    els.widthInput.value = String(nextWidth);
  } else {
    els.heightInput.value = String(nextHeight);
  }
}

function updateBackground(color) {
  state.backgroundColor = color;
  els.colorInput.value = color;
  els.hexInput.value = color;
  renderPreview();
}

function getVisibleSwatches() {
  return uniqueColors([
    baseSwatchColors[0],
    baseSwatchColors[1],
    ...state.imageSwatches,
    ...baseSwatchColors.slice(2),
  ]).slice(0, 10);
}

function createImageSwatchesFromCanvas(canvas, ignoredColor) {
  const sample = sampleCanvasColors(canvas, ignoredColor);
  if (!sample) {
    return [];
  }

  const edgeColor = getAverageColor(sample.edgePixels);
  const sampledColors = getRepresentativeColors(sample.allPixels, 8);
  const seed = edgeColor || sampledColors[0];

  if (!seed) {
    return [];
  }

  const seedHsl = rgbToHsl(seed);

  const sampledHexColors = [
    edgeColor,
    ...sampledColors,
  ].filter(Boolean).map(rgbToHex);

  return uniqueColorsWithDistance([
    ...sampledHexColors,
    hslToHex({ ...seedHsl, s: seedHsl.s * 0.45, l: clamp(seedHsl.l + 0.16, 0, 1) }),
    hslToHex({ ...seedHsl, l: clamp(seedHsl.l + 0.28, 0, 1) }),
    hslToHex({ ...seedHsl, l: clamp(seedHsl.l - 0.18, 0, 1) }),
  ], 28).slice(0, 8);
}

function sampleCanvasColors(sourceCanvas, ignoredColor) {
  const size = 72;
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context || !sourceCanvas.width || !sourceCanvas.height) {
    return null;
  }

  const scale = Math.min(size / sourceCanvas.width, size / sourceCanvas.height);
  const width = Math.max(1, Math.round(sourceCanvas.width * scale));
  const height = Math.max(1, Math.round(sourceCanvas.height * scale));

  canvas.width = width;
  canvas.height = height;
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  context.drawImage(sourceCanvas, 0, 0, width, height);

  let data;
  try {
    data = context.getImageData(0, 0, width, height).data;
  } catch {
    return null;
  }
  const allPixels = [];
  const edgePixels = [];
  const relaxedAllPixels = [];
  const relaxedEdgePixels = [];
  const edgeSize = Math.max(1, Math.round(Math.min(width, height) * 0.12));
  const ignoredRgb = hexToRgb(ignoredColor);

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const index = (y * width + x) * 4;
      const pixel = {
        r: data[index],
        g: data[index + 1],
        b: data[index + 2],
        a: data[index + 3],
      };

      if (isIgnoredPalettePixel(pixel, ignoredRgb)) {
        continue;
      }

      if (!isUsefulColorPixel(pixel)) {
        if (isVisiblePixel(pixel)) {
          relaxedAllPixels.push(pixel);
          if (x < edgeSize || y < edgeSize || x >= width - edgeSize || y >= height - edgeSize) {
            relaxedEdgePixels.push(pixel);
          }
        }
        continue;
      }

      allPixels.push(pixel);
      if (x < edgeSize || y < edgeSize || x >= width - edgeSize || y >= height - edgeSize) {
        edgePixels.push(pixel);
      }
    }
  }

  return {
    allPixels: allPixels.length ? allPixels : relaxedAllPixels,
    edgePixels: edgePixels.length ? edgePixels : relaxedEdgePixels,
  };
}

function isIgnoredPalettePixel(pixel, ignoredRgb) {
  return ignoredRgb && getRgbDistance(pixel, ignoredRgb) < 8;
}

function isUsefulColorPixel(pixel) {
  if (!isVisiblePixel(pixel)) {
    return false;
  }

  const max = Math.max(pixel.r, pixel.g, pixel.b);
  const min = Math.min(pixel.r, pixel.g, pixel.b);
  const brightness = (pixel.r + pixel.g + pixel.b) / 3;
  const saturation = max - min;

  return !(brightness > 245 || brightness < 10 || saturation < 6);
}

function isVisiblePixel(pixel) {
  return pixel.a >= 180;
}

function getAverageColor(pixels) {
  if (!pixels.length) {
    return null;
  }

  const totals = pixels.reduce((sum, pixel) => ({
    r: sum.r + pixel.r,
    g: sum.g + pixel.g,
    b: sum.b + pixel.b,
  }), { r: 0, g: 0, b: 0 });

  return {
    r: Math.round(totals.r / pixels.length),
    g: Math.round(totals.g / pixels.length),
    b: Math.round(totals.b / pixels.length),
  };
}

function getRepresentativeColors(pixels, limit) {
  if (!pixels.length) {
    return [];
  }

  const buckets = new Map();
  pixels.forEach((pixel) => {
    const key = `${quantizeColorChannel(pixel.r)},${quantizeColorChannel(pixel.g)},${quantizeColorChannel(pixel.b)}`;
    const bucket = buckets.get(key) || { count: 0, r: 0, g: 0, b: 0 };
    bucket.count += 1;
    bucket.r += pixel.r;
    bucket.g += pixel.g;
    bucket.b += pixel.b;
    buckets.set(key, bucket);
  });

  const ranked = [...buckets.values()]
    .map((bucket) => ({
      r: Math.round(bucket.r / bucket.count),
      g: Math.round(bucket.g / bucket.count),
      b: Math.round(bucket.b / bucket.count),
      count: bucket.count,
    }))
    .sort((a, b) => getColorRank(b) - getColorRank(a));

  return ranked.reduce((colors, color) => {
    if (colors.length >= limit) {
      return colors;
    }

    if (colors.every((existing) => getRgbDistance(existing, color) >= 34)) {
      colors.push({ r: color.r, g: color.g, b: color.b });
    }

    return colors;
  }, []);
}

function quantizeColorChannel(value) {
  return Math.min(255, Math.round(value / 32) * 32);
}

function getColorRank(color) {
  const max = Math.max(color.r, color.g, color.b);
  const min = Math.min(color.r, color.g, color.b);
  const saturation = max - min;
  const brightness = (color.r + color.g + color.b) / 3;
  const midtoneWeight = 1 - Math.abs(brightness - 128) / 128;

  return color.count * (1 + saturation / 255) * (0.55 + midtoneWeight * 0.45);
}

function uniqueColors(colors) {
  return [...new Set(colors.filter(Boolean).map((color) => color.toLowerCase()))];
}

function uniqueColorsWithDistance(colors, minDistance) {
  return colors.filter(Boolean).reduce((result, color) => {
    const normalized = color.toLowerCase();
    const rgb = hexToRgb(normalized);

    if (!rgb || result.some((existing) => getRgbDistance(hexToRgb(existing), rgb) < minDistance)) {
      return result;
    }

    result.push(normalized);
    return result;
  }, []);
}

function rgbToHex(color) {
  return `#${toHexChannel(color.r)}${toHexChannel(color.g)}${toHexChannel(color.b)}`;
}

function toHexChannel(value) {
  return Math.round(clamp(value, 0, 255)).toString(16).padStart(2, "0");
}

function hexToRgb(hex) {
  const match = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!match) {
    return null;
  }

  const value = Number.parseInt(match[1], 16);
  return {
    r: (value >> 16) & 255,
    g: (value >> 8) & 255,
    b: value & 255,
  };
}

function getRgbDistance(first, second) {
  if (!first || !second) {
    return Infinity;
  }

  return Math.hypot(first.r - second.r, first.g - second.g, first.b - second.b);
}

function rgbToHsl(color) {
  const r = color.r / 255;
  const g = color.g / 255;
  const b = color.b / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;

  if (max === min) {
    return { h: 0, s: 0, l };
  }

  const delta = max - min;
  const s = l > 0.5 ? delta / (2 - max - min) : delta / (max + min);
  let h;

  if (max === r) {
    h = ((g - b) / delta + (g < b ? 6 : 0)) * 60;
  } else if (max === g) {
    h = ((b - r) / delta + 2) * 60;
  } else {
    h = ((r - g) / delta + 4) * 60;
  }

  return { h, s, l };
}

function hslToHex(color) {
  const h = color.h / 360;
  const s = clamp(color.s, 0, 1);
  const l = clamp(color.l, 0, 1);

  if (s === 0) {
    const channel = l * 255;
    return rgbToHex({ r: channel, g: channel, b: channel });
  }

  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;

  return rgbToHex({
    r: hueToRgb(p, q, h + 1 / 3) * 255,
    g: hueToRgb(p, q, h) * 255,
    b: hueToRgb(p, q, h - 1 / 3) * 255,
  });
}

function hueToRgb(p, q, t) {
  let next = t;
  if (next < 0) {
    next += 1;
  }
  if (next > 1) {
    next -= 1;
  }
  if (next < 1 / 6) {
    return p + (q - p) * 6 * next;
  }
  if (next < 1 / 2) {
    return q;
  }
  if (next < 2 / 3) {
    return p + (q - p) * (2 / 3 - next) * 6;
  }
  return p;
}

function renderPreview() {
  const canvas = els.previewCanvas;
  const context = canvas.getContext("2d");
  const previewSize = getPreviewSize(state.outputWidth, state.outputHeight);
  const pixelRatio = Math.max(1, Math.min(window.devicePixelRatio || 1, 3));
  const backingWidth = Math.round(previewSize.width * pixelRatio);
  const backingHeight = Math.round(previewSize.height * pixelRatio);

  canvas.width = backingWidth;
  canvas.height = backingHeight;
  canvas.style.width = `${previewSize.width}px`;
  canvas.style.height = `${previewSize.height}px`;
  drawRefit(context, backingWidth, backingHeight, state.image, state.backgroundColor);
}

function drawExportCanvas() {
  const canvas = document.createElement("canvas");
  canvas.width = state.outputWidth;
  canvas.height = state.outputHeight;
  const context = canvas.getContext("2d");
  drawRefit(context, canvas.width, canvas.height, state.image, state.backgroundColor);
  return canvas;
}

function updateSizeFromSourceOrPreset(preset = getActivePreset()) {
  if (!state.useSourceResolution || !state.image) {
    if (preset) {
      state.outputWidth = preset.width;
      state.outputHeight = preset.height;
    }
    return;
  }

  const size = getSourceResolutionCanvasSize(
    state.imageWidth,
    state.imageHeight,
    state.targetRatioWidth,
    state.targetRatioHeight,
  );
  state.outputWidth = size.width;
  state.outputHeight = size.height;
}

function getSourceResolutionCanvasSize(imageWidth, imageHeight, ratioWidth, ratioHeight) {
  const imageRatio = imageWidth / imageHeight;
  const targetRatio = ratioWidth / ratioHeight;

  if (imageRatio > targetRatio) {
    return {
      width: imageWidth,
      height: Math.ceil(imageWidth / targetRatio),
    };
  }

  return {
    width: Math.ceil(imageHeight * targetRatio),
    height: imageHeight,
  };
}

function drawRefit(context, canvasWidth, canvasHeight, image, backgroundColor) {
  context.clearRect(0, 0, canvasWidth, canvasHeight);
  context.fillStyle = backgroundColor;
  context.fillRect(0, 0, canvasWidth, canvasHeight);

  if (!image) {
    return;
  }

  const imageRatio = image.width / image.height;
  const targetRatio = canvasWidth / canvasHeight;
  let drawWidth;
  let drawHeight;

  if (imageRatio > targetRatio) {
    drawWidth = canvasWidth;
    drawHeight = canvasWidth / imageRatio;
  } else {
    drawHeight = canvasHeight;
    drawWidth = canvasHeight * imageRatio;
  }

  const x = (canvasWidth - drawWidth) / 2;
  const y = (canvasHeight - drawHeight) / 2;

  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  context.drawImage(image, x, y, drawWidth, drawHeight);
}

async function downloadImage() {
  if (!state.image) {
    return;
  }

  const canvas = drawExportCanvas();
  const extension = getExtension(state.format);
  const quality = state.format === "image/png" ? undefined : state.quality;
  const blob = await canvasToBlob(canvas, state.format, quality);
  const outputBlob = shouldPreserveExif() ? await addExifToJpegBlob(blob, state.exifSegment) : blob;
  const url = URL.createObjectURL(outputBlob);
  const link = document.createElement("a");
  link.download = `${state.imageName}-${state.outputWidth}x${state.outputHeight}.${extension}`;
  link.href = url;
  link.click();
  URL.revokeObjectURL(url);
}

function getPreviewSize(width, height) {
  const bounds = getPreviewBounds();
  const availableWidth = bounds.width;
  const availableHeight = bounds.height;
  const scale = Math.min(availableWidth / width, availableHeight / height, 1);

  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

function getPreviewBounds() {
  const rect = els.dropZone.getBoundingClientRect();
  const styles = window.getComputedStyle(els.dropZone);
  const horizontalPadding = parseFloat(styles.paddingLeft) + parseFloat(styles.paddingRight);
  const verticalPadding = parseFloat(styles.paddingTop) + parseFloat(styles.paddingBottom);
  const width = rect.width - horizontalPadding;
  const height = rect.height - verticalPadding;

  return {
    width: Math.max(1, width || window.innerWidth - 48),
    height: Math.max(1, height || window.innerHeight - 220),
  };
}

function syncControls() {
  els.sourceSizeInput.checked = state.useSourceResolution;
  els.widthInput.value = String(state.outputWidth);
  els.heightInput.value = String(state.outputHeight);
  els.colorInput.value = state.backgroundColor;
  els.hexInput.value = state.backgroundColor;
  els.formatInput.value = state.format;
  els.qualityInput.value = String(state.quality);
  els.qualityValue.textContent = `${Math.round(state.quality * 100)}%`;
  syncPresetButtons();
  syncSourceSizeControl();
  syncExportControls();
}

function syncPresetButtons() {
  els.presetGrid.querySelectorAll(".preset-button").forEach((button) => {
    const isActive = button.dataset.id === state.activePreset;
    button.classList.toggle("is-active", isActive);
    button.setAttribute("aria-checked", String(isActive));
  });
}

function syncExportControls() {
  els.qualityControl.hidden = state.format === "image/png";
  const canPreserveExif = Boolean(state.exifSegment) && state.format === "image/jpeg";
  els.exifControl.hidden = !canPreserveExif;
  els.exifNote.hidden = !canPreserveExif;
  els.preserveExifInput.disabled = !canPreserveExif;
  els.preserveExifInput.checked = canPreserveExif && state.preserveExif;
}

function syncSourceSizeControl() {
  els.sourceSizeInput.checked = state.useSourceResolution;
  els.widthInput.disabled = state.useSourceResolution && Boolean(state.image);
  els.heightInput.disabled = state.useSourceResolution && Boolean(state.image);
}

function updateMeta() {
  if (!state.image) {
    els.imageMeta.textContent = "No image selected";
    return;
  }

  const source = `${state.imageWidth}×${state.imageHeight}`;
  const output = `${state.outputWidth}×${state.outputHeight}`;
  const ratio = formatRatio(state.outputWidth, state.outputHeight);
  els.imageMeta.textContent = `${source} source · ${output} export · ${ratio}`;
}

function findMatchingPreset(width, height) {
  return presets.find((preset) => preset.width * height === preset.height * width);
}

function getActivePreset() {
  return presets.find((preset) => preset.id === state.activePreset);
}

function normalizeHex(value) {
  const trimmed = value.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) {
    return trimmed.toLowerCase();
  }
  return null;
}

function clampInteger(value, min, max) {
  if (!Number.isFinite(value)) {
    return null;
  }
  return Math.min(max, Math.max(min, Math.round(value)));
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function formatRatio(width, height) {
  const divisor = gcd(width, height);
  return `${width / divisor}:${height / divisor}`;
}

function gcd(a, b) {
  return b === 0 ? a : gcd(b, a % b);
}

function getExtension(mimeType) {
  if (mimeType === "image/png") {
    return "png";
  }
  if (mimeType === "image/webp") {
    return "webp";
  }
  return "jpg";
}

async function loadBuildMetadata() {
  try {
    const response = await fetch("version.json", { cache: "no-store" });
    if (!response.ok) {
      throw new Error("No build metadata");
    }

    const metadata = await response.json();
    renderBuildMetadata(metadata);
  } catch {
    renderBuildMetadata({ version: "local", commit: "dev" });
  }
}

function renderBuildMetadata(metadata) {
  const version = metadata.version || "local";
  const commit = metadata.commit ? metadata.commit.slice(0, 12) : "dev";
  els.buildMeta.textContent = `Version ${version} · ${commit}`;
}

function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) {
    return;
  }

  window.addEventListener("load", () => {
    navigator.serviceWorker.register("service-worker.js").catch(() => {
      // Offline support is optional; the app still works without service workers.
    });
  });
}

function shouldPreserveExif() {
  return state.preserveExif && Boolean(state.exifSegment) && state.format === "image/jpeg";
}

function canvasToBlob(canvas, type, quality) {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), type, quality);
  });
}

async function getExifSegmentFromFile(file) {
  if (file.type !== "image/jpeg") {
    return null;
  }

  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  return normalizeExifOrientation(extractExifSegment(bytes));
}

function extractExifSegment(bytes) {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) {
    return null;
  }

  let offset = 2;
  while (offset + 4 < bytes.length && bytes[offset] === 0xff) {
    const marker = bytes[offset + 1];
    const length = (bytes[offset + 2] << 8) + bytes[offset + 3];
    const segmentEnd = offset + 2 + length;
    if (length < 2 || segmentEnd > bytes.length) {
      break;
    }

    if (marker === 0xe1 && hasExifHeader(bytes, offset + 4)) {
      return bytes.slice(offset, segmentEnd);
    }

    if (marker === 0xda) {
      break;
    }
    offset = segmentEnd;
  }

  return null;
}

function hasExifHeader(bytes, offset) {
  return (
    bytes[offset] === 0x45 &&
    bytes[offset + 1] === 0x78 &&
    bytes[offset + 2] === 0x69 &&
    bytes[offset + 3] === 0x66 &&
    bytes[offset + 4] === 0x00 &&
    bytes[offset + 5] === 0x00
  );
}

function normalizeExifOrientation(segment) {
  if (!segment) {
    return null;
  }

  const exif = new Uint8Array(segment);
  const tiffOffset = 10;
  const littleEndian = exif[tiffOffset] === 0x49 && exif[tiffOffset + 1] === 0x49;
  const bigEndian = exif[tiffOffset] === 0x4d && exif[tiffOffset + 1] === 0x4d;

  if (!littleEndian && !bigEndian) {
    return exif;
  }

  const read16 = (offset) => littleEndian ? exif[offset] + (exif[offset + 1] << 8) : (exif[offset] << 8) + exif[offset + 1];
  const read32 = (offset) => littleEndian
    ? exif[offset] + (exif[offset + 1] << 8) + (exif[offset + 2] << 16) + (exif[offset + 3] << 24)
    : (exif[offset] << 24) + (exif[offset + 1] << 16) + (exif[offset + 2] << 8) + exif[offset + 3];
  const writeOrientationOne = (offset) => {
    if (littleEndian) {
      exif[offset] = 1;
      exif[offset + 1] = 0;
    } else {
      exif[offset] = 0;
      exif[offset + 1] = 1;
    }
  };

  const firstIfdOffset = tiffOffset + read32(tiffOffset + 4);
  if (firstIfdOffset + 2 >= exif.length) {
    return exif;
  }

  const entryCount = read16(firstIfdOffset);
  for (let index = 0; index < entryCount; index += 1) {
    const entryOffset = firstIfdOffset + 2 + index * 12;
    if (entryOffset + 12 > exif.length) {
      break;
    }

    const tag = read16(entryOffset);
    const type = read16(entryOffset + 2);
    const count = read32(entryOffset + 4);
    if (tag === 0x0112 && type === 3 && count === 1) {
      writeOrientationOne(entryOffset + 8);
      break;
    }
  }

  return exif;
}

async function addExifToJpegBlob(blob, exifSegment) {
  const buffer = await blob.arrayBuffer();
  const jpegBytes = new Uint8Array(buffer);
  if (!exifSegment || jpegBytes[0] !== 0xff || jpegBytes[1] !== 0xd8) {
    return blob;
  }

  const output = new Uint8Array(jpegBytes.length + exifSegment.length);
  output.set(jpegBytes.slice(0, 2), 0);
  output.set(exifSegment, 2);
  output.set(jpegBytes.slice(2), 2 + exifSegment.length);
  return new Blob([output], { type: "image/jpeg" });
}

init();
window.addEventListener("resize", renderPreview);

if ("ResizeObserver" in window) {
  const previewObserver = new ResizeObserver(() => renderPreview());
  previewObserver.observe(els.dropZone);
}
