import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import satori from 'satori';
import sharp from 'sharp';

/**
 * Open Graph pictures (1200 × 630) in the podtunes look, rendered at build
 * time with Satori and converted to PNG with sharp.
 */

const require = createRequire(import.meta.url);
const font = (weight: 400 | 700) =>
  readFile(
    require.resolve(
      `@fontsource/inter/files/inter-latin-${weight}-normal.woff`,
    ),
  );

let fonts: Promise<Buffer[]> | undefined;
// Builds run from the project root; import.meta.url changes after bundling.
const signet = readFile(path.resolve('src/assets/podtunes-signet.png'))
  .then((data) => sharp(data).resize(96).png().toBuffer())
  .then((png) => `data:image/png;base64,${png.toString('base64')}`);

type Node = {
  type: string;
  props: {
    style?: Record<string, unknown>;
    children?: unknown;
    [key: string]: unknown;
  };
};
const h = (
  type: string,
  style: Record<string, unknown>,
  children?: unknown,
  extra: Record<string, unknown> = {},
): Node => ({ type, props: { style, children, ...extra } });

const BRAND_GRADIENT =
  'radial-gradient(circle at 100% 100%, #fe6534 0%, #e8602e 24%, #0b6add 58%, #09b5fc 100%)';

export interface OgOptions {
  title: string;
  /** Small line above the title, e.g. the category. */
  eyebrow?: string;
  /** File path of a cover picture shown on the right. */
  coverPath?: string;
}

export async function renderOgImage(options: OgOptions): Promise<Buffer> {
  fonts ??= Promise.all([font(400), font(700)]);
  const [regular, bold] = await fonts;
  const cover = options.coverPath
    ? `data:image/jpeg;base64,${(
        await sharp(options.coverPath)
          .resize(440, 440, { fit: 'cover' })
          .jpeg({ quality: 85 })
          .toBuffer()
      ).toString('base64')}`
    : undefined;

  const title =
    options.title.length > 90
      ? `${options.title.slice(0, 87)}…`
      : options.title;
  // Fixed sizes: 1200 × 630 canvas, 56 px padding, picture on the right.
  const media = cover ? 440 : 360;
  const textWidth = 1200 - 2 * 56 - media - 48;
  const tree = h(
    'div',
    {
      width: 1200,
      height: 630,
      display: 'flex',
      flexDirection: 'column',
      backgroundColor: '#020618',
      color: '#f8fafc',
      fontFamily: 'Inter',
    },
    [
      h(
        'div',
        {
          display: 'flex',
          height: 618,
          padding: 56,
          justifyContent: 'space-between',
          alignItems: 'center',
        },
        [
          h(
            'div',
            {
              display: 'flex',
              flexDirection: 'column',
              width: textWidth,
              height: '100%',
            },
            [
              h(
                'div',
                { display: 'flex', alignItems: 'center', fontSize: 36 },
                [
                  h(
                    'img',
                    { width: 48, height: 48, marginRight: 14 },
                    undefined,
                    {
                      src: await signet,
                      width: 48,
                      height: 48,
                    },
                  ),
                  h('span', { fontWeight: 700 }, 'pod'),
                  h('span', { fontWeight: 400 }, 'tunes'),
                  h(
                    'span',
                    { fontWeight: 400, color: '#94a3b8', marginLeft: 12 },
                    'blog',
                  ),
                ],
              ),
              h(
                'div',
                {
                  display: 'flex',
                  flexDirection: 'column',
                  flexGrow: 1,
                  justifyContent: 'center',
                },
                [
                  options.eyebrow
                    ? h(
                        'div',
                        { fontSize: 30, color: '#09b5fc', marginBottom: 16 },
                        options.eyebrow,
                      )
                    : null,
                  h(
                    'div',
                    {
                      fontSize: title.length > 50 ? 54 : 66,
                      fontWeight: 700,
                      lineHeight: 1.12,
                    },
                    title,
                  ),
                ].filter(Boolean),
              ),
            ],
          ),
          cover
            ? h(
                'img',
                { width: media, height: media, borderRadius: 24 },
                undefined,
                { src: cover, width: media, height: media },
              )
            : h('div', {
                width: media,
                height: media,
                borderRadius: media / 2,
                backgroundImage: BRAND_GRADIENT,
              }),
        ],
      ),
      h('div', { width: 1200, height: 12, backgroundImage: BRAND_GRADIENT }),
    ],
  );

  const svg = await satori(tree as never, {
    width: 1200,
    height: 630,
    fonts: [
      { name: 'Inter', data: regular, weight: 400, style: 'normal' },
      { name: 'Inter', data: bold, weight: 700, style: 'normal' },
    ],
  });
  return sharp(Buffer.from(svg))
    .png({ compressionLevel: 9, palette: true })
    .toBuffer();
}
