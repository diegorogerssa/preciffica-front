/**
 * Removes solid light/white backgrounds from PNG files when they were exported
 * with an opaque backdrop instead of alpha transparency.
 * If the image already has transparent pixels, returns the original file untouched.
 */
export async function removeLightBackgroundFromPng(file: File): Promise<File> {
    if (file.type !== 'image/png' && !file.name.toLowerCase().endsWith('.png')) {
        return file;
    }

    const objectUrl = URL.createObjectURL(file);
    try {
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
            const el = new window.Image();
            el.onload = () => resolve(el);
            el.onerror = () => reject(new Error('Falha ao carregar imagem PNG.'));
            el.src = objectUrl;
        });

        const width = img.naturalWidth || img.width;
        const height = img.naturalHeight || img.height;
        if (!width || !height) return file;

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return file;

        ctx.drawImage(img, 0, 0, width, height);
        const imageData = ctx.getImageData(0, 0, width, height);
        const data = imageData.data;
        const totalPixels = width * height;

        // Check if image already has meaningful transparency
        let transparentCount = 0;
        for (let i = 3; i < data.length; i += 4) {
            if (data[i] < 245) {
                transparentCount++;
            }
        }
        if (transparentCount / totalPixels > 0.02) {
            return file;
        }

        // Sample the 4 corners to verify the image has a uniform light/white background
        const corners = [
            0,
            (width - 1) * 4,
            (height - 1) * width * 4,
            ((height - 1) * width + (width - 1)) * 4,
        ];

        let lightCornerSumR = 0;
        let lightCornerSumG = 0;
        let lightCornerSumB = 0;
        let lightCornerCount = 0;

        for (const offset of corners) {
            const r = data[offset];
            const g = data[offset + 1];
            const b = data[offset + 2];
            const brightness = (r + g + b) / 3;
            const spread = Math.max(r, g, b) - Math.min(r, g, b);
            if (brightness >= 225 && spread <= 28) {
                lightCornerSumR += r;
                lightCornerSumG += g;
                lightCornerSumB += b;
                lightCornerCount++;
            }
        }

        if (lightCornerCount === 0) {
            return file;
        }

        const bgR = lightCornerSumR / lightCornerCount;
        const bgG = lightCornerSumG / lightCornerCount;
        const bgB = lightCornerSumB / lightCornerCount;

        // Flood-fill (BFS) starting from all border pixels matching background color
        const visited = new Uint8Array(totalPixels);
        const queue = new Int32Array(totalPixels);
        let head = 0;
        let tail = 0;

        const isBackgroundPixel = (pixelIdx: number): number => {
            const idx = pixelIdx * 4;
            const r = data[idx];
            const g = data[idx + 1];
            const b = data[idx + 2];
            const diff = Math.sqrt(
                Math.pow(r - bgR, 2) + Math.pow(g - bgG, 2) + Math.pow(b - bgB, 2)
            );
            return diff;
        };

        const enqueueIfBg = (pixelIdx: number) => {
            if (visited[pixelIdx]) return;
            if (isBackgroundPixel(pixelIdx) <= 42) {
                visited[pixelIdx] = 1;
                queue[tail++] = pixelIdx;
            }
        };

        for (let x = 0; x < width; x++) {
            enqueueIfBg(x);
            enqueueIfBg((height - 1) * width + x);
        }
        for (let y = 1; y < height - 1; y++) {
            enqueueIfBg(y * width);
            enqueueIfBg(y * width + (width - 1));
        }

        while (head < tail) {
            const curr = queue[head++];
            const pIdx = curr * 4;
            const diff = isBackgroundPixel(curr);

            // Soft edge feathering near threshold
            if (diff <= 26) {
                data[pIdx + 3] = 0;
            } else {
                const alphaScale = (diff - 26) / (42 - 26);
                data[pIdx + 3] = Math.round(data[pIdx + 3] * Math.min(1, alphaScale * 0.45));
            }

            const cx = curr % width;
            const cy = (curr - cx) / width;

            if (cx > 0) enqueueIfBg(curr - 1);
            if (cx < width - 1) enqueueIfBg(curr + 1);
            if (cy > 0) enqueueIfBg(curr - width);
            if (cy < height - 1) enqueueIfBg(curr + width);
        }

        ctx.putImageData(imageData, 0, 0);

        const blob = await new Promise<Blob | null>((resolve) =>
            canvas.toBlob((b) => resolve(b), 'image/png')
        );
        if (!blob) return file;

        const baseName = file.name.replace(/\.[^.]+$/, '') || 'categoria';
        return new File([blob], `${baseName}.png`, { type: 'image/png' });
    } catch {
        return file;
    } finally {
        URL.revokeObjectURL(objectUrl);
    }
}
