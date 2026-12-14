import fs from 'node:fs';
import path from 'node:path';
import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';

const SAFE_FILENAME = /^[a-z0-9][a-z0-9._-]{2,120}\.(jpg|jpeg|png|webp)$/i;

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ filename: string }> }
) {
  const { filename } = await context.params;
  if (!SAFE_FILENAME.test(filename)) {
    return NextResponse.json({ error: 'Invalid media filename' }, { status: 400 });
  }

  const candidates = [
    path.join(process.cwd(), 'public', 'images', filename),
    path.join('/tmp', 'flash-newss-media', filename),
  ];

  for (const filePath of candidates) {
    if (fs.existsSync(filePath)) {
      const buffer = fs.readFileSync(filePath);
      const isPng =
        buffer.length >= 8 &&
        buffer[0] === 0x89 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x4e &&
        buffer[3] === 0x47;
      const isWebp =
        buffer.length >= 12 &&
        buffer.toString('ascii', 0, 4) === 'RIFF' &&
        buffer.toString('ascii', 8, 12) === 'WEBP';
      const contentType = isPng
        ? 'image/png'
        : isWebp
          ? 'image/webp'
          : 'image/jpeg';

      return new Response(buffer, {
        status: 200,
        headers: {
          'Content-Type': contentType,
          'Vary': 'Accept',
          'Cache-Control': 'public, max-age=31536000, immutable',
          'X-Content-Type-Options': 'nosniff',
          'X-Robots-Tag': 'index, follow',
        },
      });
    }
  }

  return NextResponse.json({ error: 'Media asset not found' }, { status: 404 });
}
