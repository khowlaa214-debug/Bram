import type {
  BookingPageDictionary,
  BookingPageLang,
  ReceiptData,
} from '../data/bookingPageContent';

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export async function generateReceiptPngBlob(
  receipt: ReceiptData,
  t: BookingPageDictionary,
  lang: BookingPageLang
): Promise<Blob | null> {
  const isArabic = lang === 'ar';
  const fontFamily = isArabic ? '"Cairo", system-ui, sans-serif' : '"Inter", system-ui, sans-serif';

  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // ignore font loading failures
    }
  }

  const width = 1080;
  const height = 1400;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.direction = isArabic ? 'rtl' : 'ltr';

  // Background — pure clean white with soft alabaster frame
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);

  // Outer refined border
  drawRoundedRect(ctx, 44, 44, width - 88, height - 88, 36);
  ctx.fillStyle = '#FAF9F6';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#C6C0B4';
  ctx.stroke();

  // Top gold accent strip
  const grad = ctx.createLinearGradient(120, 0, width - 120, 0);
  grad.addColorStop(0, 'rgba(189,127,1,0)');
  grad.addColorStop(0.5, '#C89119');
  grad.addColorStop(1, 'rgba(189,127,1,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(120, 84, width - 240, 5);

  // Logo image
  const logo = await loadImage('/assets/aistudio/image_21a0227c.png');
  let cursorY = 120;
  if (logo && logo.naturalWidth > 0) {
    const targetW = 290;
    const targetH = Math.round((logo.naturalHeight / logo.naturalWidth) * targetW);
    ctx.drawImage(logo, (width - targetW) / 2, cursorY, targetW, Math.min(targetH, 130));
    cursorY += Math.min(targetH, 130) + 26;
  } else {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#232427';
    ctx.font = `700 44px ${fontFamily}`;
    ctx.fillText(t.step6.propertyName, width / 2, cursorY + 48);
    cursorY += 86;
  }

  // Receipt title
  ctx.textAlign = 'center';
  ctx.fillStyle = '#232427';
  ctx.font = `700 38px ${fontFamily}`;
  ctx.fillText(t.step6.receiptTitle, width / 2, cursorY + 34);
  cursorY += 56;

  // Address
  ctx.fillStyle = '#55565C';
  ctx.font = `500 22px ${fontFamily}`;
  ctx.fillText(t.step6.propertyAddress, width / 2, cursorY + 22);
  cursorY += 56;

  // Status pill (light warm gold border, NO dark fill)
  const pillW = 300;
  const pillH = 54;
  drawRoundedRect(ctx, (width - pillW) / 2, cursorY, pillW, pillH, 27);
  ctx.fillStyle = '#FBF3DC';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#C89119';
  ctx.stroke();

  ctx.fillStyle = '#8F6309';
  ctx.font = `700 24px ${fontFamily}`;
  ctx.fillText(t.step6.receiptStatus, width / 2, cursorY + 35);
  cursorY += pillH + 46;

  // White details card inside
  const cardX = 92;
  const cardW = width - 184;
  const rows: { label: string; value: string }[] = [
    { label: t.step6.labels.reference, value: receipt.reference },
    { label: t.step6.labels.apartment, value: `${receipt.apartmentName} · ${receipt.categoryLabel}` },
    { label: t.step6.labels.guestName, value: receipt.guestName },
    { label: t.step6.labels.phone, value: receipt.guestPhone },
    { label: t.step6.labels.idNumber, value: receipt.guestIdNumber },
    { label: t.step6.labels.checkIn, value: receipt.checkInIso },
    { label: t.step6.labels.checkOut, value: receipt.checkOutIso },
    { label: t.step6.labels.nights, value: String(receipt.nights) },
    { label: t.step6.labels.guests, value: String(receipt.guestsCount) },
    { label: t.step6.labels.arrivalTime, value: receipt.arrivalTime },
    { label: t.step6.labels.issuedAt, value: receipt.createdAtLabel },
  ];

  const rowH = 62;
  const cardH = rows.length * rowH + 40;
  drawRoundedRect(ctx, cardX, cursorY, cardW, cardH, 24);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#C6C0B4';
  ctx.stroke();

  rows.forEach((row, index) => {
    const ry = cursorY + 20 + index * rowH;
    const textY = ry + 40;
    const padX = 34;

    if (isArabic) {
      ctx.textAlign = 'right';
      ctx.fillStyle = '#5D5E64';
      ctx.font = `600 23px ${fontFamily}`;
      ctx.fillText(row.label, cardX + cardW - padX, textY);

      ctx.textAlign = 'left';
      ctx.fillStyle = '#232427';
      ctx.font = `700 24px ${fontFamily}`;
      ctx.fillText(row.value, cardX + padX, textY);
    } else {
      ctx.textAlign = 'left';
      ctx.fillStyle = '#5D5E64';
      ctx.font = `600 23px ${fontFamily}`;
      ctx.fillText(row.label, cardX + padX, textY);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#232427';
      ctx.font = `700 24px ${fontFamily}`;
      ctx.fillText(row.value, cardX + cardW - padX, textY);
    }

    if (index < rows.length - 1) {
      ctx.beginPath();
      ctx.moveTo(cardX + padX, ry + rowH);
      ctx.lineTo(cardX + cardW - padX, ry + rowH);
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#E8E3D9';
      ctx.stroke();
    }
  });

  cursorY += cardH + 34;

  // Total box
  const totalH = 104;
  drawRoundedRect(ctx, cardX, cursorY, cardW, totalH, 22);
  ctx.fillStyle = '#FBF3DC';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#C89119';
  ctx.stroke();

  const totalText = `${receipt.totalPrice} ${t.currency}`;
  if (isArabic) {
    ctx.textAlign = 'right';
    ctx.fillStyle = '#55565C';
    ctx.font = `700 27px ${fontFamily}`;
    ctx.fillText(t.step6.labels.total, cardX + cardW - 36, cursorY + 62);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#232427';
    ctx.font = `700 38px ${fontFamily}`;
    ctx.fillText(totalText, cardX + 36, cursorY + 65);
  } else {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#55565C';
    ctx.font = `700 27px ${fontFamily}`;
    ctx.fillText(t.step6.labels.total, cardX + 36, cursorY + 62);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#232427';
    ctx.font = `700 38px ${fontFamily}`;
    ctx.fillText(totalText, cardX + cardW - 36, cursorY + 65);
  }

  cursorY += totalH + 46;

  // Footer copyright inside receipt
  ctx.textAlign = 'center';
  ctx.fillStyle = '#6E6F75';
  ctx.font = `600 20px ${fontFamily}`;
  ctx.fillText(
    isArabic
      ? 'جميع الحقوق محفوظة لبرام للشقق الفندقية 2027'
      : 'All rights reserved to Bram Hotel & Suites 2027',
    width / 2,
    Math.min(cursorY + 20, height - 86)
  );

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/png', 0.96);
  });
}
