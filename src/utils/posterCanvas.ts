export type PosterFormat = 'instagram' | 'whatsapp';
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

function wrapLines(
  ctx: CanvasRenderingContext2D,
  paragraphs: string[],
  maxWidth: number,
  maxOutputLines: number
): string[] {
  const result: string[] = [];
  for (const raw of paragraphs) {
    const clean = raw.trim();
    if (!clean) continue;
    const words = clean.split(/\s+/);
    let current = '';
    for (const word of words) {
      const test = current ? `${current} ${word}` : word;
      if (ctx.measureText(test).width <= maxWidth) {
        current = test;
      } else {
        if (current) result.push(current);
        current = word;
        if (result.length >= maxOutputLines) return result;
      }
    }
    if (current) {
      result.push(current);
      if (result.length >= maxOutputLines) return result;
    }
  }
  return result.slice(0, maxOutputLines);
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
  const height = options.format === 'whatsapp' ? 1920 : 1350;
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const img = await loadImage(options.imageUrl);
  const padX = 88;
  const contentWidth = width - padX * 2;

  if (options.theme === 'parchment') {
    // Archival handmade paper background
    ctx.fillStyle = '#FBF7F0';
    ctx.fillRect(0, 0, width, height);

    // Subtle outer hairline museum frame
    ctx.strokeStyle = '#DDD3C2';
    ctx.lineWidth = 3;
    ctx.strokeRect(36, 36, width - 72, height - 72);

    const artHeight = options.format === 'whatsapp' ? 800 : 540;
    const artX = 56;
    const artY = 56;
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

    let cursorY = artY + artHeight + (options.format === 'whatsapp' ? 96 : 68);

    // Title kicker & headline
    ctx.fillStyle = '#9A3412';
    ctx.font = '600 26px "Noto Sans Devanagari", sans-serif';
    ctx.fillText('शब्दसंध्या · काव्य प्रसंग', padX, cursorY);
    cursorY += 64;

    ctx.fillStyle = '#1C1917';
    ctx.font = '400 54px "Rozha One", "Tiro Devanagari Hindi", serif';
    const titleLines = wrapLines(ctx, [options.title], contentWidth, 2);
    for (const tl of titleLines) {
      ctx.fillText(tl, padX, cursorY);
      cursorY += 68;
    }

    // Terracotta divider line
    cursorY += 8;
    ctx.fillStyle = '#9A3412';
    ctx.fillRect(padX, cursorY, 96, 3);
    cursorY += 56;

    // Verse body
    ctx.fillStyle = '#292524';
    const fontSize = options.format === 'whatsapp' ? 44 : 38;
    const lineStep = options.format === 'whatsapp' ? 72 : 60;
    ctx.font = `400 ${fontSize}px "Tiro Devanagari Hindi", serif`;
    const wrapped = wrapLines(
      ctx,
      options.lines,
      contentWidth,
      options.format === 'whatsapp' ? 8 : 6
    );
    for (const line of wrapped) {
      ctx.fillText(line, padX, cursorY);
      cursorY += lineStep;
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
    grad.addColorStop(0, 'rgba(20, 16, 14, 0.55)');
    grad.addColorStop(0.45, 'rgba(20, 16, 14, 0.72)');
    grad.addColorStop(1, 'rgba(15, 12, 10, 0.90)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Inner archival ivory frame
    ctx.strokeStyle = 'rgba(251, 247, 240, 0.32)';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(46, 46, width - 92, height - 92);

    let cursorY = options.format === 'whatsapp' ? 320 : 210;

    ctx.fillStyle = '#FDBA74';
    ctx.font = '500 26px "Noto Sans Devanagari", sans-serif';
    ctx.fillText('संध्या चयन · हिंदी साहित्य', padX, cursorY);
    cursorY += 72;

    ctx.fillStyle = '#FBF7F0';
    ctx.font = '400 58px "Rozha One", "Tiro Devanagari Hindi", serif';
    const titleLines = wrapLines(ctx, [options.title], contentWidth, 2);
    for (const tl of titleLines) {
      ctx.fillText(tl, padX, cursorY);
      cursorY += 72;
    }

    cursorY += 16;
    ctx.fillStyle = '#FDBA74';
    ctx.fillRect(padX, cursorY, 108, 3);
    cursorY += 66;

    ctx.fillStyle = '#F5EFE4';
    const fontSize = options.format === 'whatsapp' ? 46 : 40;
    const lineStep = options.format === 'whatsapp' ? 76 : 64;
    ctx.font = `400 ${fontSize}px "Tiro Devanagari Hindi", serif`;
    const wrapped = wrapLines(
      ctx,
      options.lines,
      contentWidth,
      options.format === 'whatsapp' ? 9 : 7
    );
    for (const line of wrapped) {
      ctx.fillText(line, padX, cursorY);
      cursorY += lineStep;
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
