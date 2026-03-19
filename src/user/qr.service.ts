import { Injectable } from '@nestjs/common';
import * as QRCode from 'qrcode';
import sharp from 'sharp';
import { createCanvas, loadImage } from 'canvas';
import { QRCodeCanvas } from '@loskir/styled-qr-code-node';

@Injectable()
export class QrService {
  async generateQrBase64(text: string): Promise<string> {
    return await QRCode.toDataURL(text, {
      errorCorrectionLevel: 'H',
      width: 400,
    });
  }

  // ########## QR-format-1:- (Normal Black and White) ##########
  async generateQrPng(text: string): Promise<Buffer> {
    return await QRCode.toBuffer(text, {
      type: 'png',
      errorCorrectionLevel: 'H',
      width: 400,
      color: {
        dark: '#000000',
        light: '#FFFFFF',
      },
    });
  }

 



async generateDottedQrWithCenterImagecoorect(
  avatarBuffer: Buffer,
  payload: string,
): Promise<Buffer> {

  /* ================= CARD CONFIG ================= */
  const CARD_SIZE = 200;
  const CARD_RADIUS = 13;
  const DOT_GAP = 13;

  /* ================= QR CONFIG ================= */
  const RAW_QR_SIZE = 260;
  const FINAL_QR_SIZE = CARD_SIZE - DOT_GAP * 2;

  /* ================= AVATAR CONFIG ================= */
  const AVATAR_SIZE = 75;
  const CLEAR_PADDING = 6;              // 👈 reduced white space
  const CLEAR_SIZE = AVATAR_SIZE + CLEAR_PADDING;

  /* ================= GENERATE QR (NO IMAGE) ================= */
  const qr = new QRCodeCanvas({
    width: RAW_QR_SIZE,
    height: RAW_QR_SIZE,
    data: payload,
    margin: 0,
    qrOptions: { errorCorrectionLevel: 'H' },
    backgroundOptions: { color: '#ffffff' },
    dotsOptions: { type: 'dots', color: '#000000' },
    cornersSquareOptions: { type: 'dot', color: '#000000' },
    cornersDotOptions: { type: 'dot', color: '#000000' },
  });

  const rawQrBuffer = await qr.toBuffer('png');

  /* ================= TRIM + RESIZE QR ================= */
  const trimmedQr = await sharp(rawQrBuffer)
    .trim({ background: '#ffffff', threshold: 10 })
    .resize(FINAL_QR_SIZE, FINAL_QR_SIZE)
    .png()
    .toBuffer();

  /* ================= CIRCULAR CLEAR ZONE ================= */
  const clearZoneSvg = Buffer.from(`
    <svg width="${CLEAR_SIZE}" height="${CLEAR_SIZE}" xmlns="http://www.w3.org/2000/svg">
      <circle
        cx="${CLEAR_SIZE / 2}"
        cy="${CLEAR_SIZE / 2}"
        r="${CLEAR_SIZE / 2}"
        fill="#ffffff"
      />
    </svg>
  `);

  const clearedQr = await sharp(trimmedQr)
    .composite([
      {
        input: clearZoneSvg,
        top: Math.floor((FINAL_QR_SIZE - CLEAR_SIZE) / 2),
        left: Math.floor((FINAL_QR_SIZE - CLEAR_SIZE) / 2),
      },
    ])
    .png()
    .toBuffer();

  /* ================= PREPARE AVATAR ================= */
  const avatar = await sharp(avatarBuffer)
    .resize(AVATAR_SIZE, AVATAR_SIZE)
    .png()
    .toBuffer();

  /* ================= PLACE AVATAR ================= */
  const qrWithAvatar = await sharp(clearedQr)
    .composite([
      {
        input: avatar,
        top: Math.floor((FINAL_QR_SIZE - AVATAR_SIZE) / 2),
        left: Math.floor((FINAL_QR_SIZE - AVATAR_SIZE) / 2),
      },
    ])
    .png()
    .toBuffer();

  /* ================= CARD SVG ================= */
  const cardSvg = Buffer.from(`
    <svg width="${CARD_SIZE}" height="${CARD_SIZE}" xmlns="http://www.w3.org/2000/svg">
      <rect
        width="${CARD_SIZE}"
        height="${CARD_SIZE}"
        rx="${CARD_RADIUS}"
        ry="${CARD_RADIUS}"
        fill="#ffffff"
      />
    </svg>
  `);

  /* ================= FINAL COMPOSE ================= */
  return sharp(cardSvg)
    .composite([
      {
        input: qrWithAvatar,
        top: DOT_GAP,
        left: DOT_GAP,
      },
    ])
    .png()
    .toBuffer();
}



async generateDottedQrWithCenterImage(
  avatarBuffer: Buffer,
  payload: string,
): Promise<Buffer> {

  /* ================= CARD CONFIG ================= */
  const CARD_SIZE = 200;
  const CARD_RADIUS = 13;
  const DOT_GAP = 13;

  /* ================= QR CONFIG ================= */
  const RAW_QR_SIZE = 260;
  const FINAL_QR_SIZE = CARD_SIZE - DOT_GAP * 2;

  /* ================= AVATAR CONFIG ================= */
  const DOT_RADIUS = 4;
  const AVATAR_SIZE = 75;
  const CLEAR_PADDING = DOT_RADIUS * 2 + 4;          // 👈 reduced white space
  const CLEAR_SIZE = AVATAR_SIZE + CLEAR_PADDING;


  /* ================= GENERATE QR (NO IMAGE) ================= */
  const qr = new QRCodeCanvas({
    width: RAW_QR_SIZE,
    height: RAW_QR_SIZE,
    data: payload,
    margin: 10,
    qrOptions: { errorCorrectionLevel: 'H' },
    backgroundOptions: { color: '#ffffff' },
    dotsOptions: { type: 'dots', color: '#333333' },
    cornersSquareOptions: { type: 'dot', color: '#333333' },
    cornersDotOptions: { type: 'dot', color: '#333333' },
  });

  const rawQrBuffer = await qr.toBuffer('png');

  /* ================= TRIM + RESIZE QR ================= */
  const trimmedQr = await sharp(rawQrBuffer)
    .trim({ background: '#ffffff', threshold: 10 })
    .resize(FINAL_QR_SIZE, FINAL_QR_SIZE)
    .png()
    .toBuffer();

  /* ================= CIRCULAR CLEAR ZONE ================= */
  const clearZoneSvg = Buffer.from(`
    <svg width="${CLEAR_SIZE}" height="${CLEAR_SIZE}" xmlns="http://www.w3.org/2000/svg">
      <circle
        cx="${CLEAR_SIZE / 2}"
        cy="${CLEAR_SIZE / 2}"
        r="${CLEAR_SIZE / 2}"
        fill="#ffffff"
      />
    </svg>
  `);

  const clearedQr = await sharp(trimmedQr)
    .composite([
      {
        input: clearZoneSvg,
        top: Math.floor((FINAL_QR_SIZE - CLEAR_SIZE) / 2),
        left: Math.floor((FINAL_QR_SIZE - CLEAR_SIZE) / 2),
      },
    ])
    .png()
    .toBuffer();

  /* ================= PREPARE AVATAR ================= */
  const avatar = await sharp(avatarBuffer)
    .resize(AVATAR_SIZE, AVATAR_SIZE)
    .png()
    .toBuffer();

  /* ================= PLACE AVATAR ================= */
  const qrWithAvatar = await sharp(clearedQr)
    .composite([
      {
        input: avatar,
        top: Math.floor((FINAL_QR_SIZE - AVATAR_SIZE) / 2),
        left: Math.floor((FINAL_QR_SIZE - AVATAR_SIZE) / 2),
      },
    ])
    .png()
    .toBuffer();

  /* ================= CARD SVG ================= */
  const cardSvg = Buffer.from(`
    <svg width="${CARD_SIZE}" height="${CARD_SIZE}" xmlns="http://www.w3.org/2000/svg">
      <rect
        width="${CARD_SIZE}"
        height="${CARD_SIZE}"
        rx="${CARD_RADIUS}"
        ry="${CARD_RADIUS}"
        fill="#ffffff"
      />
    </svg>
  `);

  /* ================= FINAL COMPOSE ================= */
  return sharp(cardSvg)
    .composite([
      {
        input: qrWithAvatar,
        top: DOT_GAP,
        left: DOT_GAP,
      },
    ])
    .png()
    .toBuffer();
}




}
