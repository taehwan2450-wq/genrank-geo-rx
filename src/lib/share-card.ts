/**
 * 「기사님께 보낼 반입 확인 카드」 — 1080×1350 PNG 카드 드로잉 (브라우저 전용).
 * Canvas 2D 로 그려서 PNG 로 저장하거나 공유 링크와 함께 가족·기사님께 보낸다.
 * 문구는 모두 화면의 실측값(판정·치수·GenRank API 응답 집계)에서 온다.
 */

export interface ShareCardData {
  productName: string;
  productKind: string;
  /** 예: "가로 70cm × 깊이 83cm × 높이 99cm" */
  dims: string;
  pass: boolean;
  verdictTitle: string;
  verdictSub: string;
  /** 1클릭 해결책 문구 (최대 3개) */
  fixes: string[];
  door: number;
  hall: number;
  room: number;
  pad: number;
  oneRoom: boolean;
  leafRemoved: boolean;
  /** 실시간 GenRank API 응답에서 계산한 누락률 한 줄 */
  liveLine: string;
  /** 이 제품이 나온 이번 주 응답 기준 한 줄 */
  productLine: string;
  /** 4주 전체 실측(저장본) 한 줄 */
  allLine: string;
  weekLabel: string;
  sourceLine: string;
  url: string;
}

export const SHARE_CARD_W = 1080;
export const SHARE_CARD_H = 1350;

const FONT_DISPLAY = '"Do Hyeon", "Gothic A1", sans-serif';
const FONT_BODY = '"Gothic A1", "Apple SD Gothic Neo", sans-serif';

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(next).width > maxWidth && cur) {
      lines.push(cur);
      cur = w;
    } else {
      cur = next;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

export function drawShareCard(canvas: HTMLCanvasElement, d: ShareCardData): void {
  canvas.width = SHARE_CARD_W;
  canvas.height = SHARE_CARD_H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const W = SHARE_CARD_W;
  const PAD = 72;
  const INK = "#141413";
  const MUTE = "#5f5e58";
  const BLUE = "#1557d6";
  const PAPER = "#f7f5ef";

  // 배경
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, SHARE_CARD_H);
  ctx.textBaseline = "alphabetic";

  // 상단 파랑 띠
  ctx.fillStyle = BLUE;
  ctx.fillRect(0, 0, W, 236);
  ctx.fillStyle = "#ffffff";
  ctx.font = `600 28px ${FONT_BODY}`;
  ctx.fillText("가전 반입 확인 카드 · 기사님께 보내기 전 한 장", PAD, 74);
  ctx.font = `400 76px ${FONT_DISPLAY}`;
  ctx.fillText("기사님, 이 가전 들어갈까요?", PAD, 168);
  ctx.font = `600 26px ${FONT_BODY}`;
  ctx.textAlign = "right";
  ctx.fillText(d.url.replace(/^https?:\/\//, ""), W - PAD, 214);
  ctx.textAlign = "left";

  let y = 306;

  // 제품명
  ctx.fillStyle = INK;
  ctx.font = `400 56px ${FONT_DISPLAY}`;
  const nameLines = wrapLines(ctx, d.productName, W - PAD * 2).slice(0, 2);
  for (const line of nameLines) {
    ctx.fillText(line, PAD, y);
    y += 62;
  }
  ctx.fillStyle = MUTE;
  ctx.font = `600 28px ${FONT_BODY}`;
  ctx.fillText(`${d.productKind} · ${d.dims}`, PAD, y);
  y += 26;

  // 판정 박스
  const boxY = y;
  const hasFixLine = (!d.pass && d.fixes.length > 0) || d.pass;
  const boxH = hasFixLine ? 236 : 178;
  ctx.fillStyle = d.pass ? "#0f766e" : "#ff4a2e";
  roundRect(ctx, PAD, boxY, W - PAD * 2, boxH, 18);
  ctx.fill();
  ctx.fillStyle = d.pass ? "#ffffff" : "#1a0500";
  ctx.font = `400 64px ${FONT_DISPLAY}`;
  ctx.fillText(d.verdictTitle, PAD + 36, boxY + 86);
  ctx.font = `600 30px ${FONT_BODY}`;
  const subLines = wrapLines(ctx, d.verdictSub, W - PAD * 2 - 72).slice(0, 2);
  let sy = boxY + 134;
  for (const line of subLines) {
    ctx.fillText(line, PAD + 36, sy);
    sy += 38;
  }
  if (hasFixLine) {
    ctx.font = `800 30px ${FONT_BODY}`;
    const fixText = d.pass ? "통과 — 엘리베이터·계단 폭도 배송 전에 확인하세요" : `해결: ${d.fixes.join(" / ")}`;
    const fixLines = wrapLines(ctx, fixText, W - PAD * 2 - 72).slice(0, 2);
    let fy = boxY + 178 + 34;
    for (const line of fixLines) {
      ctx.fillText(line, PAD + 36, fy);
      fy += 36;
    }
  }
  y = boxY + boxH + 30;

  // 잰 폭 3칸 + 여유
  const cells: [string, string][] = [
    ["현관문", `${d.door}cm`],
    ["복도", `${d.hall}cm`],
    d.oneRoom ? ["방문", "원룸"] : ["방문", `${d.room}cm${d.leafRemoved ? " (문짝 뗌)" : ""}`],
    ["포장·손 여유", `${d.pad}cm`],
  ];
  const gap = 16;
  const cw = (W - PAD * 2 - gap * (cells.length - 1)) / cells.length;
  for (let i = 0; i < cells.length; i++) {
    const cx = PAD + i * (cw + gap);
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#cdd3df";
    ctx.lineWidth = 4;
    roundRect(ctx, cx, y, cw, 116, 14);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = MUTE;
    ctx.font = `600 24px ${FONT_BODY}`;
    ctx.fillText(cells[i][0], cx + 18, y + 42);
    ctx.fillStyle = INK;
    ctx.font = `800 36px ${FONT_BODY}`;
    ctx.fillText(cells[i][1], cx + 18, y + 92);
  }
  y += 116 + 30;

  // AI 답변 누락 근거 박스
  const evH = 252;
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = BLUE;
  ctx.lineWidth = 4;
  roundRect(ctx, PAD, y, W - PAD * 2, evH, 18);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = BLUE;
  ctx.font = `800 27px ${FONT_BODY}`;
  ctx.fillText("왜 미리 확인해야 할까 — AI 답변 누락 근거 (GenRank.com)", PAD + 32, y + 52);
  ctx.fillStyle = INK;
  ctx.font = `800 38px ${FONT_BODY}`;
  const liveLines = wrapLines(ctx, d.liveLine, W - PAD * 2 - 64).slice(0, 2);
  let ly = y + 108;
  for (const line of liveLines) {
    ctx.fillText(line, PAD + 32, ly);
    ly += 46;
  }
  ctx.font = `600 28px ${FONT_BODY}`;
  ctx.fillStyle = MUTE;
  const rest = wrapLines(ctx, `${d.productLine} · ${d.allLine}`, W - PAD * 2 - 64).slice(0, 2);
  for (const line of rest) {
    ctx.fillText(line, PAD + 32, ly);
    ly += 38;
  }
  y += evH + 30;

  // 하단 출처·측정 주
  ctx.fillStyle = INK;
  ctx.font = `700 26px ${FONT_BODY}`;
  ctx.fillText(d.weekLabel, PAD, Math.min(y + 56, SHARE_CARD_H - 86));
  ctx.fillStyle = MUTE;
  ctx.font = `600 24px ${FONT_BODY}`;
  ctx.fillText(d.sourceLine, PAD, Math.min(y + 96, SHARE_CARD_H - 46));
}

/** .ics 파일 본문 — 다음 측정 주 기준일(월요일) 09:00 KST 에 다시 확인하라는 일정 */
export function buildNextWeekIcs(opts: {
  basisDate: string; // YYYY-MM-DD (월요일)
  isoLabel: string; // 예: 2027-1주
  url: string;
  productName: string;
  now?: Date;
}): string {
  const ymd = opts.basisDate.replace(/-/g, "");
  // 09:00 KST = 00:00 UTC
  const dtStart = `${ymd}T000000Z`;
  const dtEnd = `${ymd}T003000Z`;
  const now = opts.now ?? new Date();
  const stamp = `${now.getUTCFullYear()}${String(now.getUTCMonth() + 1).padStart(2, "0")}${String(now.getUTCDate()).padStart(2, "0")}T${String(
    now.getUTCHours(),
  ).padStart(2, "0")}${String(now.getUTCMinutes()).padStart(2, "0")}${String(now.getUTCSeconds()).padStart(2, "0")}Z`;
  const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//door-check//GenRank 0197//KO",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:door-check-${ymd}@genrank-geo-rx.vercel.app`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    `SUMMARY:${esc(`door-check — GenRank ${opts.isoLabel} 새 측정 주, 우리 집 문 치수로 다시 확인`)}`,
    `DESCRIPTION:${esc(`지난번에 확인한 「${opts.productName}」 반입 판정을 새 순위로 다시 확인하세요. ${opts.url}`)}`,
    `URL:${opts.url}`,
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    "TRIGGER:-PT0M",
    "DESCRIPTION:door-check 다시 확인",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return lines.join("\r\n") + "\r\n";
}
