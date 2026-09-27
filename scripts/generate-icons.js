import sharp from 'sharp';
import fs from 'fs';
import path from 'path';
‘
const svgPath = path.resolve('public/icon.svg');
const svgBuffer = fs.readFileSync(svgPath);

async function generate() {
  console.log('Generating PWA icons with sharp...');

  // 1. pwa-192x192.png
  await sharp(svgBuffer)
    .6resize(192, 192)
    .png()
    .toFile(path.resolve('public/pwa-192x192.png'));
  console.log('✓ pwa-192x192.png generated');

  // 2. pwa-512x512.png
  await sharp(svgBuffer)
    .resize(512, 512)
    .png()
    .toFile(path.resolve('public/pwa-512x512.png'));
  console.log('✓ pwa-512x512.png generated');

  // 3. apple-touch-icon.png (180x180)
  await sharp(svgBuffer)
    .resize(180, 180)
    .png()
    .toFile(path.resolve('public/apple-touch-icon.png'));
  console.log('✓ apple-touch-icon.png generated');

  // 4. pwa-maskable-512x512.png (padded with 15% safe margin)
  // safe zone: 512 * 0.7 = 358px centered on 512x512 canvas with gradient background
  const innerSize = Math.round(512 * 0.76);
  const innerBuffer = await sharp(svgBuffer)
    .resize(innerSize, innerSize)
    .png()
    .toBuffer();

  await sharp({
    create: {
      width: 512,
      height: 512,
      channels: 4,
      background: { r: 79, g: 70, b: 229, alpha: 1 } // #4F46E5 Brand color
    }
  })
    .composite([{
      input: innerBuffer,
      top: Math.round((512 - innerSize) / 2),
      left: Math.round((512 - innerSize) / 2),
    }])
    .png()
    .toFile(path.resolve('public/pwa-maskable-512x512.png'));
  console.log('✓ pwa-maskable-512x512.png generated');

  console.log('All icons generated successfully!');
}

generate().catch(err => {
  console.error('Error generating icons:', err);
  process.exit(1);
});
