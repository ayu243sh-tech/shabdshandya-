export type PosterFormat = 'full' | 'instagram' | 'whatsapp';
export type PosterTheme = 'parchment' | 'twilight';

export interface PosterRenderOptions {
  format: PosterFormat;
  theme: PosterTheme;
  title: string;
  author: string;
  lines: string[];
  imageUrl: string;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!src) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function wrapSingleParagraph(
  ctx: CanvasRenderingContext2D,
  raw: string,
  maxWidth: number
): string[] {
  const clean = raw.trim();
  if (!clean) return [];
  const words = clean.split(/\s+/);
  const out: string[] = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) out.push(current);
      current = word;
    }
  }
  if (current) out.push(current);
  return out;
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  paragraphs: string[],
  maxWidth: number,
  maxOutputLines: number
): string[] {
  const result: string[] = [];
  for (const raw of paragraphs) {
    const wrapped = wrapSingleParagraph(ctx, raw, maxWidth);
    for (const line of wrapped) {
      result.push(line);
      if (result.length >= maxOutputLines) return result;
    }
  }
  return result.slice(0, maxOutputLines);
}

interface VerseRenderBlock {
  wrappedLines: string[];
  coupleBreakAfter: boolean;
}

function layoutVerseBlocks(
  ctx: CanvasRenderingContext2D,
  lines: string[],
  maxWidth: number,
  maxTotalOutputLines: number
): VerseRenderBlock[] {
  const blocks: VerseRenderBlock[] = [];
  let count = 0;
  const totalParagraphs = lines.length;

  for (let i = 0; i < totalParagraphs; i++) {
    const wrapped = wrapSingleParagraph(ctx, lines[i], maxWidth);
    if (wrapped.length === 0) continue;
    const clipped: string[] = [];
    for (const w of wrapped) {
      if (count >= maxTotalOutputLines) break;
      clipped.push(w);
      count++;
    }
    if (clipped.length > 0) {
      blocks.push({
        wrappedLines: clipped,
        // Gentle extra stanza breathing room every two lines on longer poems
        coupleBreakAfter: totalParagraphs >= 8 && i % 2 === 1 && i < totalParagraphs - 1,
      });
    }
    if (count >= maxTotalOutputLines) break;
  }

  return blocks;
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number
) {
  const ir = img.width / img.height;
  const dr = dw / dh;
  let sx = 0;
  let sy = 0;
  let sw = img.width;
  let sh = img.height;
  if (ir > dr) {
    sw = img.height * dr;
    sx = (img.width - sw) / 2;
  } else {
    sh = img.width / dr;
    sy = (img.height - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
}

export async function renderShayariPoster(
  canvas: HTMLCanvasElement,
  options: PosterRenderOptions
): Promise<void> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed cleanly even if custom font status rejects
    }
  }

  const width = 1080;
  const padX = 88;
  const contentWidth = width - padX * 2;
  const img = await loadImage(options.imageUrl);

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const isFullPoem = options.format === 'full';

  // Measure title + verse lines upfront so 'full' mode calculates exact dynamic height
  ctx.font = `400 ${options.theme === 'parchment' ? 54 : 58}px "Rozha One", "Tiro Devanagari Hindi", serif`;
  const titleLines = wrapLines(ctx, [options.title], contentWidth, 3);

  const fontSize = isFullPoem
    ? options.lines.length > 14
      ? 33
      : 36
    : options.format === 'whatsapp'
      ? options.lines.length > 6
        ? 36
        : 44
      : options.lines.length > 6
        ? 32
        : 38;

  const lineStep = isFullPoem
    ? options.lines.length > 14
      ? 52
      : 56
    : options.format === 'whatsapp'
      ? options.lines.length > 6
        ? 56
        : 72
      : options.lines.length > 6
        ? 50
        : 60;

  const stanzaGap = isFullPoem ? 16 : 8;

  ctx.font = `400 ${fontSize}px "Tiro Devanagari Hindi", serif`;
  const maxVerseLines = isFullPoem
    ? Number.POSITIVE_INFINITY
    : options.format === 'whatsapp'
      ? Math.max(10, options.lines.length * 2)
      : Math.max(8, options.lines.length * 2);

  const verseBlocks = layoutVerseBlocks(ctx, options.lines, contentWidth, maxVerseLines);

  let verseContentHeight = 0;
  for (const block of verseBlocks) {
    verseContentHeight += block.wrappedLines.length * lineStep;
    if (block.coupleBreakAfter) verseContentHeight += stanzaGap;
  }

  const baseHeight = options.format === 'whatsapp' ? 1920 : 1350;
  const artHeight = options.theme === 'parchment' ? (options.format === 'whatsapp' ? 760 : isFullPoem ? 480 : 520) : 0;
  const artTop = 56;
  const titleBlockStart =
    options.theme === 'parchment'
      ? artTop + artHeight + (options.format === 'whatsapp' ? 88 : 64)
      : options.format === 'whatsapp'
        ? 260
        : 170;

  const titleHeight = titleLines.length * (options.theme === 'parchment' ? 68 : 72);
  const dividerAndGap = options.theme === 'parchment' ? 64 + 8 + 56 : 72 + 16 + 66;
  const verseStartY = titleBlockStart + dividerAndGap + titleHeight;
  const requiredHeight = verseStartY + verseContentHeight + 200;

  const height = isFullPoem ? Math.max(1350, requiredHeight) : Math.max(baseHeight, requiredHeight);

  canvas.width = width;
  canvas.height = height;

  if (options.theme === 'parchment') {
    // Archival handmade paper background
    ctx.fillStyle = '#FBF7F0';
    ctx.fillRect(0, 0, width, height);

    // Subtle outer hairline museum frame
    ctx.strokeStyle = '#DDD3C2';
    ctx.lineWidth = 3;
    ctx.strokeRect(36, 36, width - 72, height - 72);

    const artX = 56;
    const artY = artTop;
    const artW = width - 112;

    if (img) {
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(artX, artY, artW, artHeight, 20);
      ctx.clip();
      drawCoverImage(ctx, img, artX, artY, artW, artHeight);
      const artGrad = ctx.createLinearGradient(0, artY + artHeight - 180, 0, artY + artHeight);
      artGrad.addColorStop(0, 'rgba(28, 25, 23, 0)');
      artGrad.addColorStop(1, 'rgba(28, 25, 23, 0.35)');
      ctx.fillStyle = artGrad;
      ctx.fillRect(artX, artY, artW, artHeight);
      ctx.restore();
    } else {
      ctx.fillStyle = '#EFE6D6';
      ctx.fillRect(artX, artY, artW, artHeight);
    }

    let cursorY = titleBlockStart;

    // Title kicker & headline
    ctx.fillStyle = '#9A3412';
    ctx.font = '600 26px "Noto Sans Devanagari", sans-serif';
    ctx.fillText(isFullPoem ? 'शब्दसंध्या · संपूर्ण काव्य पोस्टर' : 'शब्दसंध्या · काव्य प्रसंग', padX, cursorY);
    cursorY += 64;

    ctx.fillStyle = '#1C1917';
    ctx.font = '400 54px "Rozha One", "Tiro Devanagari Hindi", serif';
    for (const tl of titleLines) {
      ctx.fillText(tl, padX, cursorY);
      cursorY += 68;
    }

    // Terracotta divider line
    cursorY += 8;
    ctx.fillStyle = '#9A3412';
    ctx.fillRect(padX, cursorY, 96, 3);
    cursorY += 56;

    // Verse body (all selected lines)
    ctx.fillStyle = '#292524';
    ctx.font = `400 ${fontSize}px "Tiro Devanagari Hindi", serif`;
    for (const block of verseBlocks) {
      for (const line of block.wrappedLines) {
        ctx.fillText(line, padX, cursorY);
        cursorY += lineStep;
      }
      if (block.coupleBreakAfter) {
        cursorY += stanzaGap;
      }
    }

    // Footer signature
    const footerY = height - 86;
    ctx.strokeStyle = '#DDD3C2';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(padX, footerY - 50);
    ctx.lineTo(width - padX, footerY - 50);
    ctx.stroke();

    ctx.fillStyle = '#9A3412';
    ctx.font = '600 32px "Tiro Devanagari Hindi", serif';
    ctx.fillText(`— ${options.author}`, padX, footerY);

    ctx.fillStyle = '#78716C';
    ctx.textAlign = 'right';
    ctx.font = '500 24px "Noto Sans Devanagari", sans-serif';
    ctx.fillText('शब्दसंध्या', width - padX, footerY);
    ctx.textAlign = 'left';
  } else {
    // Twilight full-bleed watercolor + warm dark editorial scrim
    ctx.fillStyle = '#1C1917';
    ctx.fillRect(0, 0, width, height);

    if (img) {
      drawCoverImage(ctx, img, 0, 0, width, height);
    }

    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, 'rgba(20, 16, 14, 0.62)');
    grad.addColorStop(0.45, 'rgba(20, 16, 14, 0.78)');
    grad.addColorStop(1, 'rgba(15, 12, 10, 0.92)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Inner archival ivory frame
    ctx.strokeStyle = 'rgba(251, 247, 240, 0.32)';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(46, 46, width - 92, height - 92);

    let cursorY = titleBlockStart;

    ctx.fillStyle = '#FDBA74';
    ctx.font = '500 26px "Noto Sans Devanagari", sans-serif';
    ctx.fillText(isFullPoem ? 'संध्या चयन · संपूर्ण कविता' : 'संध्या चयन · हिंदी साहित्य', padX, cursorY);
    cursorY += 72;

    ctx.fillStyle = '#FBF7F0';
    ctx.font = '400 58px "Rozha One", "Tiro Devanagari Hindi", serif';
    for (const tl of titleLines) {
      ctx.fillText(tl, padX, cursorY);
      cursorY += 72;
    }

    cursorY += 16;
    ctx.fillStyle = '#FDBA74';
    ctx.fillRect(padX, cursorY, 108, 3);
    cursorY += 66;

    ctx.fillStyle = '#F5EFE4';
    ctx.font = `400 ${fontSize}px "Tiro Devanagari Hindi", serif`;
    for (const block of verseBlocks) {
      for (const line of block.wrappedLines) {
        ctx.fillText(line, padX, cursorY);
        cursorY += lineStep;
      }
      if (block.coupleBreakAfter) {
        cursorY += stanzaGap;
      }
    }

    const footerY = height - 96;
    ctx.strokeStyle = 'rgba(251, 247, 240, 0.28)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(padX, footerY - 52);
    ctx.lineTo(width - padX, footerY - 52);
    ctx.stroke();

    ctx.fillStyle = '#FDBA74';
    ctx.font = '600 34px "Tiro Devanagari Hindi", serif';
    ctx.fillText(`— ${options.author}`, padX, footerY);

    ctx.fillStyle = 'rgba(251, 247, 240, 0.8)';
    ctx.textAlign = 'right';
    ctx.font = '500 24px "Noto Sans Devanagari", sans-serif';
    ctx.fillText('शब्दसंध्या', width - padX, footerY);
    ctx.textAlign = 'left';
  }
}
