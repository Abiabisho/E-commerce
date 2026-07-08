// ======================== WATERMARK UTILITY ========================
// Applies MASSIVE centered watermark with the actual Merkato favicon icon + text
import sharp from 'sharp';

async function applyWatermark(imageBuffer) {
  try {
    const image = sharp(imageBuffer);
    const metadata = await image.metadata();

    const width = metadata.width || 800;
    const height = metadata.height || 600;

    // MASSIVE sizes
    const fontSize = Math.max(Math.floor(width * 0.38), 80);
    const iconScale = Math.max(width * 0.012, 3);  // Scale the 24x24 icon up
    const iconX = (width / 2) - (12 * iconScale);   // Center the icon
    const iconY = Math.floor(height / 2) - Math.floor(fontSize * 0.55);
    const textY = iconY + Math.floor(24 * iconScale) + Math.floor(fontSize * 0.15);

    // Create SVG watermark — actual favicon shopping bag icon + text
    const svgWatermark = `
      <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="2" dy="2" stdDeviation="3" flood-color="rgba(0,0,0,0.2)" />
          </filter>
        </defs>

        <!-- Merkato Favicon Shopping Bag Icon — scaled up massively -->
        <g transform="translate(${iconX}, ${iconY}) scale(${iconScale})"
           stroke="rgba(255,255,255,0.18)" stroke-width="2" fill="none"
           stroke-linecap="round" stroke-linejoin="round" filter="url(#shadow)">
          <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/>
          <line x1="3" y1="6" x2="21" y2="6"/>
          <path d="M16 10a4 4 0 0 1-8 0"/>
        </g>

        <!-- MASSIVE "MERKATO" text underneath the icon -->
        <text
          x="${width / 2}"
          y="${textY}"
          font-family="Arial, Helvetica, sans-serif"
          font-size="${fontSize}"
          font-weight="900"
          fill="rgba(255,255,255,0.12)"
          text-anchor="middle"
          dominant-baseline="middle"
          letter-spacing="${Math.floor(fontSize * 0.06)}"
          filter="url(#shadow)"
        >MERKATO</text>

        <!-- ".COM" below -->
        <text
          x="${width / 2}"
          y="${textY + Math.floor(fontSize * 0.65)}"
          font-family="Arial, Helvetica, sans-serif"
          font-size="${Math.floor(fontSize * 0.3)}"
          font-weight="700"
          fill="rgba(255,255,255,0.09)"
          text-anchor="middle"
          dominant-baseline="middle"
          letter-spacing="${Math.floor(fontSize * 0.12)}"
        >.COM</text>
      </svg>
    `;

    const watermarkedBuffer = await image
      .composite([
        {
          input: Buffer.from(svgWatermark),
          gravity: 'center',
        },
      ])
      .jpeg({ quality: 85 })
      .toBuffer();

    return watermarkedBuffer;
  } catch (error) {
    console.error('Watermark error:', error.message);
    return imageBuffer;
  }
}

export default applyWatermark;
