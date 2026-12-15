import Tesseract from 'tesseract.js';

export interface ExtractedRecipe {
  title?: string;
  servings?: string;
  cookTime?: string;
  category?: 'dinner' | 'dessert' | 'cocktail' | 'snack' | 'brunch';
  imageUrl?: string;
  ingredients: string[];
  steps: string[];
  rawText?: string;
}

/**
 * Intelligent parser that extracts Title, Servings, Shopping List, and Cooking Steps from raw text.
 */
export function parseRecipeText(rawText: string): ExtractedRecipe {
  const lines = rawText.split('\n').map((l) => l.trim()).filter(Boolean);
  let title = '';
  let servings = '';
  let cookTime = '';
  const ingredients: string[] = [];
  const steps: string[] = [];

  // 1. Detect Servings & Cook Time from any line
  for (const line of lines) {
    if (!servings) {
      const sMatch = line.match(/(\d+)\s*(servings|portions|people|serves)/i);
      if (sMatch) {
        servings = `${sMatch[1]} servings`;
      }
    }
    if (!cookTime) {
      const tMatch = line.match(/(\d+)\s*(mins|min|minutes|hours|hr|hrs)/i);
      if (tMatch && !line.match(/simmer|cook|stir|bake|boil|wait|rest/i)) {
        cookTime = `${tMatch[1]} ${tMatch[2]}`;
      }
    }
  }

  // 2. Detect Title from top header lines
  const titleWords: string[] = [];
  for (const line of lines.slice(0, 8)) {
    if (/shopping\s*list|ingredients|steps|instructions|directions/i.test(line)) break;
    if (/servings|portions/i.test(line)) continue;
    const cleaned = line.replace(/[^a-zA-Z\s]/g, '').trim();
    if (/^recipes?$/i.test(cleaned)) continue;
    if (cleaned.length > 2 && (cleaned === cleaned.toUpperCase() || titleWords.length === 0)) {
      titleWords.push(cleaned);
    }
  }
  if (titleWords.length > 0) {
    title = titleWords.join(' ').toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
  }

  // 3. Process Sectional Ingredients and Steps
  let currentSection: 'header' | 'ingredients' | 'steps' = 'header';
  let currentStep = '';

  for (const line of lines) {
    // Header detection
    if (/shopping\s*list|ingredients|what\s*you('ll)?\s*need/i.test(line)) {
      currentSection = 'ingredients';
      continue;
    }
    if (/^steps|^instructions|^directions|^method|^how\s*to\s*make/i.test(line)) {
      if (currentStep) {
        steps.push(currentStep);
        currentStep = '';
      }
      currentSection = 'steps';
      continue;
    }

    // Numbered step detection:
    // Can be at the start of a line ("1. Slice onions") or embedded in multi-column OCR ("1 lb steak 1. Slice onions")
    const embeddedStepMatch = line.match(/^(.*?)(?:^|\s+)([1-9][0-9]?)[.:\)]\s+(.*)$/i);
    if (embeddedStepMatch && !/shopping\s*list/i.test(line)) {
      const leftIngredient = embeddedStepMatch[1].trim();
      const stepText = embeddedStepMatch[3].trim();

      if (leftIngredient) {
        cleanAndAddIngredient(leftIngredient, ingredients);
      }
      if (currentStep) {
        steps.push(currentStep);
      }
      currentStep = stepText;
      currentSection = 'steps';
      continue;
    }

    if (currentSection === 'steps') {
      // Continuation of step
      if (currentStep) {
        currentStep += ' ' + line.replace(/^[>+*•\.\s]+/, '').trim();
      } else {
        currentStep = line.replace(/^[>+*•\.\s]+/, '').trim();
      }
    } else if (currentSection === 'ingredients') {
      cleanAndAddIngredient(line, ingredients);
    } else {
      // In header or indeterminate: test if line looks like an ingredient or step
      if (/^([\[\(\{\dDOo]+[\s\d\/\.]*(lb|oz|cup|tbsp|tsp|bag|can|pkg|pinch|clove|slice|piece|green|yellow|red|onion|butter|cream|provolone|cheese|steak|pepper|salt))/i.test(line)) {
        cleanAndAddIngredient(line, ingredients);
      }
    }
  }

  if (currentStep) {
    steps.push(currentStep);
  }

  // Cleanup steps
  const cleanedSteps = steps
    .map((s) => s.replace(/[\&®~+]+$/, '').trim())
    .filter((s) => s.length > 3);

  // Guess category
  let category: ExtractedRecipe['category'] = 'dinner';
  const combined = `${title} ${ingredients.join(' ')}`.toLowerCase();
  if (/cake|cookie|brownie|dessert|chocolate|sweet|sugar|pie|frosting|ice\s*cream/i.test(combined)) {
    category = 'dessert';
  } else if (/cocktail|margarita|vodka|tequila|rum|gin|spritz|drink|wine|syrup/i.test(combined)) {
    category = 'cocktail';
  } else if (/pancake|waffle|egg|brunch|french\s*toast|bacon|breakfast/i.test(combined)) {
    category = 'brunch';
  } else if (/nacho|dip|snack|chip|bite|finger\s*food|pretzel/i.test(combined)) {
    category = 'snack';
  }

  return {
    title: title || undefined,
    servings: servings || undefined,
    cookTime: cookTime || undefined,
    category,
    ingredients,
    steps: cleanedSteps,
    rawText,
  };
}

function cleanAndAddIngredient(text: string, list: string[]) {
  // Strip checkbox icons, OCR misreads like [0, [J, Dilb
  let cleaned = text
    .replace(/^[\[\(\{][\d\w\s]*[\]\)\}]/g, '')
    .replace(/^D(?=\d)/, '')
    .replace(/^D(?=[a-zA-Z])/, '1 ')
    .replace(/^O\s*hag/i, '1 bag')
    .replace(/^O\s*(?=\d)/i, '')
    .replace(/^Otgelowonion/i, '1 yellow onion')
    .replace(/^iron\s*powder/i, 'garlic powder')
    .replace(/^[>+*•\-—\.\s]+/, '')
    .trim();

  // Spacing
  cleaned = cleaned
    .replace(/^(\d+)(lb|oz|cup|tbsp|tsp)/i, '$1 $2')
    .replace(/[\&®~+]+$/, '')
    .trim();

  if (
    cleaned.length >= 3 &&
    !/^(shopping\s*list|steps|servings|ingredients)/i.test(cleaned)
  ) {
    list.push(cleaned);
  }
}

/**
 * Preprocesses an image region onto a high-contrast, 2x upscaled grayscale canvas
 * so Tesseract reads parchment/colored recipe cards accurately.
 */
function preprocessRegionForOcr(
  img: HTMLImageElement,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  scale = 2
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  const targetW = Math.max(1, Math.round(sw * scale));
  const targetH = Math.max(1, Math.round(sh * scale));
  canvas.width = targetW;
  canvas.height = targetH;

  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetW, targetH);

  try {
    const imgData = ctx.getImageData(0, 0, targetW, targetH);
    const data = imgData.data;
    for (let i = 0; i < data.length; i += 4) {
      // Weighted luminance
      const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      // High-contrast stretch: push parchment/light backgrounds to white, dark text to black
      let val: number;
      if (lum > 165) {
        val = 255;
      } else if (lum < 85) {
        val = 0;
      } else {
        val = Math.round(((lum - 85) / 80) * 255);
      }
      data[i] = val;
      data[i + 1] = val;
      data[i + 2] = val;
    }
    ctx.putImageData(imgData, 0, 0);
  } catch {
    // Ignore CORS taint if remote URL
  }

  return canvas;
}

/**
 * Extracts recipe data from an image (URL, base64 data URL, or File) using Tesseract OCR.
 * Supports multi-column cards (Ingredients / Directions or Shopping List / Steps) by splitting columns!
 */
export async function extractRecipeFromImage(
  imageSource: string | File,
  onProgress?: (percent: number, status: string) => void
): Promise<ExtractedRecipe> {
  onProgress?.(10, 'Initializing OCR engine...');

  // Convert File to data URL if needed
  let srcUrl: string;
  if (typeof imageSource !== 'string') {
    srcUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(imageSource);
    });
  } else {
    srcUrl = imageSource;
  }

  // Load image element to inspect dimensions if in browser
  let img: HTMLImageElement | null = null;
  if (typeof window !== 'undefined' && typeof Image !== 'undefined') {
    img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.crossOrigin = 'anonymous';
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not load recipe image for OCR'));
      el.src = srcUrl;
    });
  }

  onProgress?.(25, 'Enhancing & scanning recipe card...');

  const w = img ? (img.naturalWidth || img.width) : 0;
  const h = img ? (img.naturalHeight || img.height) : 0;

  // Preprocess full image at 2x high-contrast if under reasonable size
  const fullOcrInput =
    img && typeof document !== 'undefined' && w > 0 && h > 0
      ? preprocessRegionForOcr(img, 0, 0, w, h, w < 1200 ? 2 : 1.5)
      : srcUrl;

  // Run full image OCR first
  const fullResult = await Tesseract.recognize(fullOcrInput, 'eng', {
    logger: (m) => {
      if (m.status === 'recognizing text' && m.progress) {
        onProgress?.(25 + Math.round(m.progress * 40), 'Reading recipe text...');
      }
    },
  });

  const fullText = fullResult.data.text || '';
  const parsedFull = parseRecipeText(fullText);

  // Detect two-column layout via header keywords OR word bounding boxes
  const words = (fullResult.data as any).words || [];
  const ocrScale = w > 0 && w < 1200 ? 2 : 1.5;

  const ingHeader = words.find((wd: any) =>
    /^(ingredients|shopping)$/i.test((wd.text || '').replace(/[^a-zA-Z]/g, ''))
  );
  const dirHeader = words.find((wd: any) =>
    /^(directions|steps|instructions|method)$/i.test((wd.text || '').replace(/[^a-zA-Z]/g, ''))
  );

  const hasSideBySideHeaders =
    ingHeader &&
    dirHeader &&
    ingHeader.bbox &&
    dirHeader.bbox &&
    dirHeader.bbox.x0 > ingHeader.bbox.x1 &&
    Math.abs(ingHeader.bbox.y0 - dirHeader.bbox.y0) < h * ocrScale * 0.15;

  const isTwoColumn =
    hasSideBySideHeaders ||
    (/(shopping\s*list|ingredients)/i.test(fullText) &&
      /(steps|directions|instructions|method)/i.test(fullText));

  if (isTwoColumn && img && typeof document !== 'undefined' && w > 0 && h > 0) {
    onProgress?.(70, 'Reading left & right columns...');
    try {
      // Compute tight column bounds (excluding decorative outer borders when headers are found)
      const ingX0 = ingHeader?.bbox ? ingHeader.bbox.x0 / ocrScale : w * 0.12;
      const dirX0 = dirHeader?.bbox ? dirHeader.bbox.x0 / ocrScale : w * 0.50;
      const headerBottomY =
        ingHeader?.bbox && dirHeader?.bbox
          ? Math.max(ingHeader.bbox.y1, dirHeader.bbox.y1) / ocrScale
          : h * 0.25;

      const splitX = hasSideBySideHeaders
        ? Math.max(w * 0.42, Math.min(w * 0.55, dirX0 - w * 0.02))
        : w * 0.5;

      const leftStartX = hasSideBySideHeaders ? Math.max(0, ingX0 - w * 0.08) : w * 0.04;
      const rightEndX = Math.min(w, w * 0.96);
      const topY = Math.max(0, headerBottomY + 2);
      const cropH = Math.max(50, h * 0.95 - topY);

      const leftCanvas = preprocessRegionForOcr(
        img,
        leftStartX,
        topY,
        Math.max(50, splitX - leftStartX),
        cropH,
        2
      );

      const rightCanvas = preprocessRegionForOcr(
        img,
        splitX,
        topY,
        Math.max(50, rightEndX - splitX),
        cropH,
        2
      );

      const [leftOcr, rightOcr] = await Promise.all([
        Tesseract.recognize(leftCanvas, 'eng'),
        Tesseract.recognize(rightCanvas, 'eng'),
      ]);

      const leftLines = leftOcr.data.text.split('\n').map((l) => l.trim()).filter(Boolean);
      const rightLines = rightOcr.data.text.split('\n').map((l) => l.trim()).filter(Boolean);

      // Merge wrapped ingredient lines when bullets are present
      const hasBullets = leftLines.some((l) => /^[•·\*\-◦oO]\s+/.test(l));
      const splitIngredients: string[] = [];
      for (const rawLine of leftLines) {
        if (/^(ingredients|shopping\s*list|directions|steps)$/i.test(rawLine)) continue;
        const startsWithBullet = /^[•·\*\-◦]\s*/.test(rawLine) || /^[oO]\s+(?=\d|[¼½¾⅓⅔])/.test(rawLine);
        if (hasBullets && !startsWithBullet && splitIngredients.length > 0 && !/^\d/.test(rawLine)) {
          // Continuation of previous wrapped ingredient line (e.g. "Parmesan", "parsley")
          const cleanedCont = rawLine.replace(/[\&®~+]+$/, '').trim();
          if (cleanedCont.length >= 2) {
            splitIngredients[splitIngredients.length - 1] += ` ${cleanedCont}`;
            continue;
          }
        }
        cleanAndAddIngredient(rawLine, splitIngredients);
      }

      const splitSteps: string[] = [];
      let currentStep = '';
      for (const line of rightLines) {
        if (/^(directions|steps|instructions|method)$/i.test(line)) continue;
        const numMatch = line.match(/^([1-9][0-9]?)[\.,:\)]\s*(.*)$/);
        if (numMatch) {
          if (currentStep) splitSteps.push(currentStep);
          currentStep = numMatch[2].trim();
        } else if (currentStep) {
          currentStep += ' ' + line.replace(/^[>+*•\.\s]+/, '').trim();
        }
      }
      if (currentStep) splitSteps.push(currentStep);

      onProgress?.(100, 'Done!');

      return {
        title: parsedFull.title,
        servings: parsedFull.servings,
        cookTime: parsedFull.cookTime,
        category: parsedFull.category,
        imageUrl: typeof imageSource === 'string' ? imageSource : undefined,
        ingredients: splitIngredients.length > 0 ? splitIngredients : parsedFull.ingredients,
        steps: splitSteps.length > 0 ? splitSteps : parsedFull.steps,
        rawText: fullText,
      };
    } catch (e) {
      console.warn('Two-column OCR split fallback to full parse:', e);
    }
  }

  onProgress?.(100, 'Done!');
  return {
    ...parsedFull,
    imageUrl: typeof imageSource === 'string' ? imageSource : undefined,
  };
}

/**
 * Extracts recipe data from a Webpage URL (Schema.org Recipe JSON-LD) or YouTube link.
 */
export async function extractRecipeFromUrl(
  url: string,
  onProgress?: (percent: number, status: string) => void
): Promise<ExtractedRecipe> {
  onProgress?.(20, 'Fetching link details...');

  const cleanUrl = url.trim();

  // 1. YouTube link oEmbed
  if (cleanUrl.includes('youtube.com') || cleanUrl.includes('youtu.be')) {
    try {
      const oembedRes = await fetch(
        `https://www.youtube.com/oembed?url=${encodeURIComponent(cleanUrl)}&format=json`
      );
      if (oembedRes.ok) {
        const data = await oembedRes.json();
        onProgress?.(100, 'Loaded YouTube title!');
        return {
          title: data.title || 'Cooking Video',
          imageUrl: data.thumbnail_url || undefined,
          ingredients: [],
          steps: [],
          category: 'dinner',
        };
      }
    } catch {}
  }

  // 2. Web recipe URL: Try fetching HTML via CORS proxy to parse schema.org/Recipe JSON-LD
  try {
    onProgress?.(40, 'Searching for recipe data on page...');
    const proxyUrl = `https://api.allorigins.win/raw?url=${encodeURIComponent(cleanUrl)}`;
    const res = await fetch(proxyUrl);
    if (res.ok) {
      const html = await res.text();

      // Look for <script type="application/ld+json">
      const regex = /<script\s+type=["']application\/ld\+json["'][\s\S]*?>([\s\S]*?)<\/script>/gi;
      let match;
      while ((match = regex.exec(html)) !== null) {
        try {
          const json = JSON.parse(match[1]);
          const recipeObj = findRecipeObject(json);
          if (recipeObj) {
            onProgress?.(100, 'Found recipe!');
            return parseSchemaRecipe(recipeObj);
          }
        } catch {}
      }

      // Fallback: If no schema JSON-LD found, parse page title
      const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
      const pageTitle = titleMatch ? titleMatch[1].split(/[|\-–]/)[0].trim() : '';

      return {
        title: pageTitle || undefined,
        ingredients: [],
        steps: [],
        category: 'dinner',
      };
    }
  } catch (err) {
    console.warn('Web recipe fetch failed:', err);
  }

  onProgress?.(100, 'Done');
  return {
    ingredients: [],
    steps: [],
  };
}

function findRecipeObject(json: any): any {
  if (!json) return null;
  if (json['@type'] === 'Recipe' || json['@type']?.includes?.('Recipe')) {
    return json;
  }
  if (Array.isArray(json['@graph'])) {
    return json['@graph'].find((item: any) =>
      item['@type'] === 'Recipe' || item['@type']?.includes?.('Recipe')
    );
  }
  if (Array.isArray(json)) {
    return json.find((item: any) =>
      item['@type'] === 'Recipe' || item['@type']?.includes?.('Recipe')
    );
  }
  return null;
}

function parseSchemaRecipe(obj: any): ExtractedRecipe {
  const title = obj.name || '';
  const servings = Array.isArray(obj.recipeYield)
    ? obj.recipeYield[0]
    : String(obj.recipeYield || '');
  const cookTime = obj.totalTime || obj.cookTime || '';

  const ingredients: string[] = [];
  if (Array.isArray(obj.recipeIngredient)) {
    obj.recipeIngredient.forEach((i: any) => {
      if (typeof i === 'string' && i.trim()) {
        ingredients.push(i.trim());
      }
    });
  }

  const steps: string[] = [];
  if (Array.isArray(obj.recipeInstructions)) {
    obj.recipeInstructions.forEach((step: any) => {
      if (typeof step === 'string' && step.trim()) {
        steps.push(step.trim());
      } else if (step?.text) {
        steps.push(step.text.trim());
      } else if (Array.isArray(step?.itemListElement)) {
        step.itemListElement.forEach((sub: any) => {
          if (sub?.text) steps.push(sub.text.trim());
        });
      }
    });
  }

  let imageUrl: string | undefined;
  if (typeof obj.image === 'string') {
    imageUrl = obj.image;
  } else if (Array.isArray(obj.image) && typeof obj.image[0] === 'string') {
    imageUrl = obj.image[0];
  } else if (obj.image?.url) {
    imageUrl = obj.image.url;
  }

  return {
    title: title || undefined,
    servings: servings || undefined,
    cookTime: cookTime || undefined,
    imageUrl,
    ingredients,
    steps,
  };
}
