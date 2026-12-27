import { DrawingResult } from '../types/alphabet';

/**
 * Evaluates the user's canvas drawing against a target Tamil letter.
 * Uses off-screen rasterization with proportional stroke tolerance,
 * F1 harmonic balance between coverage & precision, and negative-space
 * (interior void fill) detection to reject scribbles and solid blobs.
 */
export function evaluateDrawing(
  userCanvas: HTMLCanvasElement,
  targetLetter: string,
  fontSize: number = 240
): DrawingResult {
  const width = userCanvas.width;
  const height = userCanvas.height;

  // 1. Get user drawing imageData
  const userCtx = userCanvas.getContext('2d');
  if (!userCtx) {
    return defaultResult(0);
  }
  const userImageData = userCtx.getImageData(0, 0, width, height);
  const userPixels = userImageData.data;

  // Count user pixels
  let userPixelCount = 0;
  for (let i = 3; i < userPixels.length; i += 4) {
    if (userPixels[i] > 30) {
      userPixelCount++;
    }
  }

  // If user drew almost nothing
  if (userPixelCount < 80) {
    return {
      accuracy: 0,
      rating: 'try-again',
      feedbackEn: 'Canvas is empty or has too few strokes. Please write the letter!',
      feedbackMl: 'ക്യാൻവാസിൽ ഒന്നും എഴുതിയിട്ടില്ല. ദയവായി അക്ഷരം വരയ്ക്കൂ!',
      coverageRatio: 0,
      overflowRatio: 0,
      matchedPixels: 0
    };
  }

  // 2. Create offscreen canvas for target letter
  const targetCanvas = document.createElement('canvas');
  targetCanvas.width = width;
  targetCanvas.height = height;
  const targetCtx = targetCanvas.getContext('2d');
  if (!targetCtx) {
    return defaultResult(50);
  }

  targetCtx.clearRect(0, 0, width, height);
  targetCtx.font = `bold ${fontSize}px "Noto Sans Tamil", "Mukta Malar", sans-serif`;
  targetCtx.textAlign = 'center';
  targetCtx.textBaseline = 'middle';
  targetCtx.fillStyle = '#000000';
  targetCtx.fillText(targetLetter, width / 2, height / 2);

  const targetImageData = targetCtx.getImageData(0, 0, width, height);
  const targetPixels = targetImageData.data;

  // 3. Count target pixels and find bounding boxes
  let targetPixelCount = 0;
  let targetMinX = width, targetMaxX = 0, targetMinY = height, targetMaxY = 0;
  let userMinX = width, userMaxX = 0, userMinY = height, userMaxY = 0;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4 + 3;
      if (targetPixels[idx] > 30) {
        targetPixelCount++;
        if (x < targetMinX) targetMinX = x;
        if (x > targetMaxX) targetMaxX = x;
        if (y < targetMinY) targetMinY = y;
        if (y > targetMaxY) targetMaxY = y;
      }
      if (userPixels[idx] > 30) {
        if (x < userMinX) userMinX = x;
        if (x > userMaxX) userMaxX = x;
        if (y < userMinY) userMinY = y;
        if (y > userMaxY) userMaxY = y;
      }
    }
  }

  if (targetPixelCount === 0) {
    return defaultResult(50);
  }

  // 4. Create a proportionally dilated target mask.
  // Scales with fontSize (~8px for 245px single letters, ~4px for 135px compounds)
  // so natural finger wobble is forgiven without filling hollow loops inside letters.
  const toleranceRadius = Math.max(4, Math.min(9, Math.round(fontSize * 0.032)));
  const rSq = toleranceRadius * toleranceRadius;
  const dilatedTarget = new Uint8Array(width * height);

  for (let y = 0; y < height; y += 2) {
    for (let x = 0; x < width; x += 2) {
      const idx = (y * width + x) * 4 + 3;
      if (targetPixels[idx] > 40) {
        const yStart = Math.max(0, y - toleranceRadius);
        const yEnd = Math.min(height - 1, y + toleranceRadius);
        const xStart = Math.max(0, x - toleranceRadius);
        const xEnd = Math.min(width - 1, x + toleranceRadius);

        for (let dy = yStart; dy <= yEnd; dy++) {
          const distY = dy - y;
          const distYSq = distY * distY;
          const rowOffset = dy * width;
          for (let dx = xStart; dx <= xEnd; dx++) {
            const distX = dx - x;
            if (distX * distX + distYSq <= rSq) {
              dilatedTarget[rowOffset + dx] = 1;
            }
          }
        }
      }
    }
  }

  // 5. Measure precision, overflow, negative-space fill, and build visual overlay
  let matchedUserPixels = 0;
  let outOfBoundsUserPixels = 0;
  let totalVoidPixels = 0;
  let filledVoidPixels = 0;

  const overlayCanvas = document.createElement('canvas');
  overlayCanvas.width = width;
  overlayCanvas.height = height;
  const overlayCtx = overlayCanvas.getContext('2d');
  const overlayData = overlayCtx ? overlayCtx.createImageData(width, height) : null;

  for (let y = 0; y < height; y++) {
    const insideTargetBoxY = y >= targetMinY && y <= targetMaxY;
    for (let x = 0; x < width; x++) {
      const pixelIdx = y * width + x;
      const idx = pixelIdx * 4;
      const userAlpha = userPixels[idx + 3];
      const onGuide = dilatedTarget[pixelIdx] === 1;
      const isUserInk = userAlpha > 30;

      // Track negative space (empty holes & gaps inside the letter's bounding box)
      if (insideTargetBoxY && x >= targetMinX && x <= targetMaxX && !onGuide) {
        totalVoidPixels++;
        if (isUserInk) {
          filledVoidPixels++;
        }
      }

      if (isUserInk) {
        if (onGuide) {
          matchedUserPixels++;
          if (overlayData) {
            overlayData.data[idx] = 16;      // emerald-500
            overlayData.data[idx + 1] = 185;
            overlayData.data[idx + 2] = 129;
            overlayData.data[idx + 3] = 220;
          }
        } else {
          outOfBoundsUserPixels++;
          if (overlayData) {
            overlayData.data[idx] = 244;     // rose-500
            overlayData.data[idx + 1] = 63;
            overlayData.data[idx + 2] = 94;
            overlayData.data[idx + 3] = 210;
          }
        }
      }
    }
  }

  let overlayDataUrl: string | undefined;
  if (overlayCtx && overlayData) {
    overlayCtx.putImageData(overlayData, 0, 0);
    overlayDataUrl = overlayCanvas.toDataURL();
  }

  // 6. Check structural target coverage using a compact block grid
  const blockSize = Math.max(8, Math.round(fontSize * 0.055));
  const gridW = Math.ceil(width / blockSize);
  const gridH = Math.ceil(height / blockSize);
  const targetBlocks = new Uint8Array(gridW * gridH);
  const userCoveredBlocks = new Uint8Array(gridW * gridH);

  let totalTargetBlocks = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4 + 3;
      const blockIdx = Math.floor(y / blockSize) * gridW + Math.floor(x / blockSize);
      if (targetPixels[idx] > 40) {
        if (targetBlocks[blockIdx] === 0) {
          targetBlocks[blockIdx] = 1;
          totalTargetBlocks++;
        }
      }
      if (userPixels[idx] > 30 && dilatedTarget[y * width + x] === 1) {
        userCoveredBlocks[blockIdx] = 1;
      }
    }
  }

  let matchedBlocks = 0;
  for (let b = 0; b < targetBlocks.length; b++) {
    if (targetBlocks[b] === 1 && userCoveredBlocks[b] === 1) {
      matchedBlocks++;
    }
  }

  const blockCoverage = totalTargetBlocks > 0 ? matchedBlocks / totalTargetBlocks : 0;
  const precision = userPixelCount > 0 ? matchedUserPixels / userPixelCount : 0;
  const overflowRatio = userPixelCount > 0 ? outOfBoundsUserPixels / userPixelCount : 0;
  const voidFillRatio = totalVoidPixels > 0 ? filledVoidPixels / totalVoidPixels : 0;
  const inkRatio = targetPixelCount > 0 ? userPixelCount / targetPixelCount : 0;

  // 7. Bounding box fitness (no artificial 0.5 floor!)
  const targetWidthSpan = Math.max(1, targetMaxX - targetMinX);
  const targetHeightSpan = Math.max(1, targetMaxY - targetMinY);
  const userWidthSpan = Math.max(1, userMaxX - userMinX);
  const userHeightSpan = Math.max(1, userMaxY - userMinY);

  const widthRatio = Math.min(userWidthSpan / targetWidthSpan, targetWidthSpan / userWidthSpan);
  const heightRatio = Math.min(userHeightSpan / targetHeightSpan, targetHeightSpan / userHeightSpan);
  const scaleFitness = (widthRatio + heightRatio) / 2;

  // 8. Harmonic mean (F1) ensures BOTH coverage AND precision must be high!
  // A scribble with 100% coverage & 20% precision drops from 76% (old linear sum) to ~33% before penalties.
  const f1 =
    blockCoverage + precision > 0
      ? (2 * blockCoverage * precision) / (blockCoverage + precision)
      : 0;

  let rawScore = (f1 * 0.9 + scaleFitness * 0.1) * 100;

  // 9. Detect scribbles / solid blobs / heavy over-painting
  let isScribble = false;

  // Painting over the hollow interior / negative space of the letter
  if (totalVoidPixels > 1200 && voidFillRatio > 0.25) {
    const voidPenalty = Math.max(0.15, 1 - (voidFillRatio - 0.25) * 1.6);
    rawScore *= voidPenalty;
    if (voidFillRatio > 0.4) {
      isScribble = true;
    }
  }

  // Using far more ink than the entire bold glyph itself
  if (inkRatio > 1.5) {
    const inkPenalty = Math.max(0.2, 1.5 / inkRatio);
    rawScore *= inkPenalty;
    if (inkRatio > 1.9) {
      isScribble = true;
    }
  }

  // More than half of the drawn ink lies outside the guide
  if (precision < 0.48) {
    rawScore *= Math.max(0.25, precision / 0.48);
    if (precision < 0.35) {
      isScribble = true;
    }
  }

  // Cap scribble attempts so they can never earn a passing/mastery score
  if (isScribble) {
    rawScore = Math.min(rawScore, 25);
  }

  const accuracy = Math.min(99, Math.max(0, Math.round(rawScore)));

  let rating: DrawingResult['rating'] = 'try-again';
  let feedbackEn = '';
  let feedbackMl = '';

  if (isScribble) {
    rating = 'try-again';
    feedbackEn = 'Too much scribbling outside the letter lines. Try tracing cleanly along the guide!';
    feedbackMl = 'അക്ഷരത്തിന്റെ വരകൾക്ക് പുറത്തായി വളരെയധികം വരച്ചിട്ടുണ്ട്. മാതൃകാ വരകളിലൂടെ മാത്രം വൃത്തിയായി വരയ്ക്കൂ!';
  } else if (accuracy >= 80) {
    rating = 'perfect';
    feedbackEn = 'Outstanding! Beautiful strokes and accurate form!';
    feedbackMl = 'അതിഗംഭീരം! മനോഹരമായും കൃത്യമായും എഴുതി!';
  } else if (accuracy >= 65) {
    rating = 'great';
    feedbackEn = 'Great job! Very neat writing, almost perfect!';
    feedbackMl = 'വളരെ നന്നായിട്ടുണ്ട്! ചെറിയൊരു ശ്രദ്ധ കൂടി നൽകിയാൽ പൂർണ്ണമാകും.';
  } else if (accuracy >= 45) {
    rating = 'good';
    feedbackEn = 'Good attempt! Try to follow the guide lines more closely.';
    feedbackMl = 'നല്ല ശ്രമം! മാതൃകാ വരകളിലൂടെ കുറച്ചുകൂടി ശ്രദ്ധയോടെ വരച്ചു നോക്കൂ.';
  } else {
    rating = 'try-again';
    feedbackEn = 'Keep practicing! Follow the ghost outline to learn the curves.';
    feedbackMl = 'വീണ്ടും പരിശീലിക്കൂ! അക്ഷരത്തിന്റെ നിഴൽ വരകളിലൂടെ വിരലോടിച്ചു ശീലിക്കൂ.';
  }

  return {
    accuracy,
    rating,
    feedbackEn,
    feedbackMl,
    coverageRatio: Math.round(blockCoverage * 100),
    overflowRatio: Math.round(overflowRatio * 100),
    matchedPixels: matchedUserPixels,
    overlayDataUrl
  };
}

function defaultResult(score: number): DrawingResult {
  return {
    accuracy: score,
    rating: score >= 60 ? 'good' : 'try-again',
    feedbackEn: 'Keep practicing to master this letter!',
    feedbackMl: 'ഈ അക്ഷരം പൂർണ്ണമായി പഠിക്കാൻ വീണ്ടും പരിശീലിക്കൂ!',
    coverageRatio: score,
    overflowRatio: 0,
    matchedPixels: 0
  };
}
