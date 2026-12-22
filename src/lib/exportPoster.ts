export function downloadPosterPng(params: {
  title: string;
  subtitle: string;
  headline: string;
  lines: string[];
  accent?: string;
  filename: string;
}) {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1080;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Midnight navy backdrop
  const grad = ctx.createLinearGradient(0, 0, 1080, 1080);
  grad.addColorStop(0, '#070E1A');
  grad.addColorStop(0.55, '#0F1A2E');
  grad.addColorStop(1, '#092234');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1080, 1080);

  // Accent beam
  const accent = params.accent || '#39FF88';
  ctx.fillStyle = accent;
  ctx.fillRect(72, 88, 120, 8);

  // Brand
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 34px Outfit, sans-serif';
  ctx.fillText('CRIC-ARENA', 72, 152);

  // Title
  ctx.fillStyle = '#38BDF8';
  ctx.font = '600 30px DM Sans, sans-serif';
  ctx.fillText(params.subtitle, 72, 260);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 58px Outfit, sans-serif';
  ctx.fillText(params.title.slice(0, 34), 72, 340);

  // Headline score / stat
  ctx.fillStyle = accent;
  ctx.font = '700 84px JetBrains Mono, monospace';
  ctx.fillText(params.headline.slice(0, 20), 72, 495);

  // Divider
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(72, 550);
  ctx.lineTo(1008, 550);
  ctx.stroke();

  // Detail lines
  ctx.fillStyle = '#E2E8F0';
  ctx.font = '500 34px DM Sans, sans-serif';
  params.lines.slice(0, 6).forEach((line, i) => {
    ctx.fillText(line.slice(0, 48), 72, 628 + i * 58);
  });

  // Footer
  ctx.fillStyle = '#94A3B8';
  ctx.font = '500 24px DM Sans, sans-serif';
  ctx.fillText('Generated on Cric-Arena · Verified Scorecard Graphic', 72, 996);

  const link = document.createElement('a');
  link.download = params.filename.endsWith('.png') ? params.filename : `${params.filename}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
