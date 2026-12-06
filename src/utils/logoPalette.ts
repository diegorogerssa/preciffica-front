import type { StoreCustomColors } from '../services/api';

function rgbToHex(r: number, g: number, b: number): string {
    const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
    return (
        '#' +
        [clamp(r), clamp(g), clamp(b)]
            .map((v) => v.toString(16).padStart(2, '0'))
            .join('')
            .toUpperCase()
    );
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
    const rn = r / 255;
    const gn = g / 255;
    const bn = b / 255;
    const max = Math.max(rn, gn, bn);
    const min = Math.min(rn, gn, bn);
    const l = (max + min) / 2;
    let h = 0;
    let s = 0;
    if (max !== min) {
        const d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        switch (max) {
            case rn:
                h = ((gn - bn) / d + (gn < bn ? 6 : 0)) / 6;
                break;
            case gn:
                h = ((bn - rn) / d + 2) / 6;
                break;
            default:
                h = ((rn - gn) / d + 4) / 6;
                break;
        }
    }
    return [h * 360, s, l];
}

function mixWithWhite(r: number, g: number, b: number, whiteWeight: number): string {
    return rgbToHex(
        r + (255 - r) * whiteWeight,
        g + (255 - g) * whiteWeight,
        b + (255 - b) * whiteWeight
    );
}

function darkenRgb(r: number, g: number, b: number, factor: number): string {
    return rgbToHex(r * (1 - factor), g * (1 - factor), b * (1 - factor));
}

function colorDistance(a: [number, number, number], b: [number, number, number]): number {
    return Math.sqrt(
        Math.pow(a[0] - b[0], 2) +
            Math.pow(a[1] - b[1], 2) +
            Math.pow(a[2] - b[2], 2)
    );
}

export async function extractPaletteFromImageUrl(imageUrl: string): Promise<StoreCustomColors> {
    return new Promise((resolve, reject) => {
        const img = new window.Image();
        img.crossOrigin = 'anonymous';

        img.onload = () => {
            try {
                const size = 64;
                const canvas = document.createElement('canvas');
                canvas.width = size;
                canvas.height = size;
                const ctx = canvas.getContext('2d');
                if (!ctx) {
                    reject(new Error('Não foi possível analisar a imagem da logo neste navegador.'));
                    return;
                }

                ctx.drawImage(img, 0, 0, size, size);
                const { data } = ctx.getImageData(0, 0, size, size);

                const buckets = new Map<
                    string,
                    { r: number; g: number; b: number; count: number; score: number }
                >();

                for (let i = 0; i < data.length; i += 4) {
                    const a = data[i + 3];
                    if (a < 140) continue;

                    const r = data[i];
                    const g = data[i + 1];
                    const b = data[i + 2];
                    const [, s, l] = rgbToHsl(r, g, b);

                    if (l > 0.93 || l < 0.08) continue;

                    const qr = Math.round(r / 24) * 24;
                    const qg = Math.round(g / 24) * 24;
                    const qb = Math.round(b / 24) * 24;
                    const key = `${qr},${qg},${qb}`;

                    const vibranceWeight = 0.35 + s * 2.1 + (1 - Math.abs(l - 0.48)) * 0.5;
                    const existing = buckets.get(key);
                    if (existing) {
                        existing.r += r;
                        existing.g += g;
                        existing.b += b;
                        existing.count += 1;
                        existing.score += vibranceWeight;
                    } else {
                        buckets.set(key, { r, g, b, count: 1, score: vibranceWeight });
                    }
                }

                const sorted = Array.from(buckets.values())
                    .map((b) => ({
                        rgb: [b.r / b.count, b.g / b.count, b.b / b.count] as [number, number, number],
                        score: b.score,
                    }))
                    .sort((a, b) => b.score - a.score);

                if (sorted.length === 0) {
                    reject(new Error('A logo possui apenas cores neutras. Escolha suas cores manualmente.'));
                    return;
                }

                const primaryRgb = sorted[0].rgb;
                const secondaryCandidate = sorted.find(
                    (c) => colorDistance(c.rgb, primaryRgb) > 65
                );

                const primary = rgbToHex(primaryRgb[0], primaryRgb[1], primaryRgb[2]);
                const accent = secondaryCandidate
                    ? rgbToHex(
                          secondaryCandidate.rgb[0],
                          secondaryCandidate.rgb[1],
                          secondaryCandidate.rgb[2]
                      )
                    : darkenRgb(primaryRgb[0], primaryRgb[1], primaryRgb[2], 0.24);
                const pageBg = mixWithWhite(primaryRgb[0], primaryRgb[1], primaryRgb[2], 0.93);

                resolve({
                    pageBg,
                    cardBg: '#FFFFFF',
                    primary,
                    accent,
                    text: '#1C1917',
                });
            } catch {
                reject(
                    new Error(
                        'Não foi possível ler os pixels desta logo (restrição de CORS). Ajuste as cores manualmente.'
                    )
                );
            }
        };

        img.onerror = () => {
            reject(new Error('Não foi possível carregar a logo para sugerir a paleta.'));
        };

        const separator = imageUrl.includes('?') ? '&' : '?';
        img.src = `${imageUrl}${separator}palette=1`;
    });
}
