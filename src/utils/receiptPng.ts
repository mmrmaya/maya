import { formatDateTR } from './date';

export interface ReceiptData {
  date: string;
  userName: string;
  completedTasks: string[];
  completedHabits: string[];
  totalFocusMinutes: number;
  moodLabel: string;
  note: string;
}

/**
 * Kasa fişi görünümünde "Ajan Raporu" PNG görüntüsü oluşturur ve indirir.
 */
export function downloadAgentReceiptPng(data: ReceiptData): void {
  const width = 420;
  const lineH = 22;

  const taskLines = data.completedTasks.length ? data.completedTasks : ['(Bugün dinlenme günü)'];
  const habitLines = data.completedHabits.length ? data.completedHabits : ['(Alışkanlık kaydı yok)'];
  const noteLines = wrapText(data.note.trim() || 'Kendime nazik bir gündü.', 36);

  const height =
    230 +
    taskLines.length * lineH +
    habitLines.length * lineH +
    noteLines.length * lineH +
    90;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Kağıt arka planı + zikzak alt/üst kenar
  ctx.fillStyle = '#FFFDF9';
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = '#4B3A55';
  ctx.lineWidth = 3;
  ctx.strokeRect(8, 8, width - 16, height - 16);

  let y = 44;
  ctx.fillStyle = '#4B3A55';
  ctx.textAlign = 'center';
  ctx.font = 'bold 20px monospace';
  ctx.fillText("★ MİM'İN ODASI ★", width / 2, y);
  y += 24;
  ctx.font = 'bold 15px monospace';
  ctx.fillText('GÜNLÜK AJAN RAPORU', width / 2, y);
  y += 22;
  ctx.font = '13px monospace';
  ctx.fillStyle = '#7B6A86';
  ctx.fillText(`Tarih: ${formatDateTR(data.date)}  |  Ajan: ${data.userName || 'Ajan'}`, width / 2, y);

  const drawDivider = () => {
    y += 16;
    ctx.strokeStyle = '#C9B6E8';
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(24, y);
    ctx.lineTo(width - 24, y);
    ctx.stroke();
    ctx.setLineDash([]);
    y += 22;
  };

  drawDivider();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#4B3A55';
  ctx.font = 'bold 14px monospace';
  ctx.fillText('TAMAMLANAN GÖREV DOSYALARI:', 24, y);
  y += lineH;
  ctx.font = '13px monospace';
  taskLines.forEach((t) => {
    ctx.fillText(`✓ ${t.slice(0, 38)}`, 28, y);
    y += lineH;
  });

  drawDivider();

  ctx.font = 'bold 14px monospace';
  ctx.fillText('ALIŞKANLIKLAR:', 24, y);
  y += lineH;
  ctx.font = '13px monospace';
  habitLines.forEach((h) => {
    ctx.fillText(`★ ${h.slice(0, 38)}`, 28, y);
    y += lineH;
  });

  drawDivider();

  const hrs = Math.floor(data.totalFocusMinutes / 60);
  const mins = data.totalFocusMinutes % 60;
  ctx.font = 'bold 14px monospace';
  ctx.fillText(`TOPLAM ODAK SÜRESİ: ${hrs > 0 ? `${hrs} sa ` : ''}${mins} dk`, 24, y);
  y += lineH;
  ctx.fillText(`RUH HALİ: ${data.moodLabel}`, 24, y);
  y += lineH + 6;

  ctx.font = 'bold 13px monospace';
  ctx.fillText('GÜNÜN NOTU:', 24, y);
  y += lineH;
  ctx.font = '13px monospace';
  ctx.fillStyle = '#5F4E6B';
  noteLines.forEach((line) => {
    ctx.fillText(line, 28, y);
    y += lineH;
  });

  drawDivider();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#7B6A86';
  ctx.font = '12px monospace';
  ctx.fillText('Ajan Mim onayladı: Harika bir gündü! ♡', width / 2, y);

  const link = document.createElement('a');
  link.download = `ajan-raporu-${data.date}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

function wrapText(text: string, maxChars: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    if ((current + ' ' + w).trim().length > maxChars) {
      if (current) lines.push(current);
      current = w;
    } else {
      current = (current + ' ' + w).trim();
    }
  }
  if (current) lines.push(current);
  return lines;
}
