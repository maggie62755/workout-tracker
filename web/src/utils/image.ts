/**
 * 將手機拍的高解析度照片壓縮成寬度 <= maxSize、JPEG 品質 0.78 的 Data URL
 * 讓上傳 Google Drive 速度更快、不超時，也節省儲存空間。
 */
export async function compressImageToDataUrl(
  file: File,
  maxSize = 960,
  quality = 0.78
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('無法讀取圖片檔案'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('圖片格式不支援或檔案損毀'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxSize || height > maxSize) {
          if (width >= height) {
            height = Math.round((height * maxSize) / width);
            width = maxSize;
          } else {
            width = Math.round((width * maxSize) / height);
            height = maxSize;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('無法建立圖片畫布'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

/**
 * 產生克制極簡的示範器材插圖（無花俏霓虹，深淺色模式皆乾淨協調）
 */
export function createDemoEquipmentSvg(_title: string, _subtitle: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600">
    <defs>
      <linearGradient id="studio" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#2C2C30"/>
        <stop offset="100%" stop-color="#141416"/>
      </linearGradient>
    </defs>
    <rect width="600" height="600" fill="url(#studio)"/>
    <circle cx="300" cy="300" r="140" fill="#FFFFFF" opacity="0.05"/>
    <g fill="none" stroke="#F5F5F7" stroke-width="12" stroke-linecap="round" stroke-linejoin="round">
      <line x1="216" y1="300" x2="384" y2="300"/>
      <rect x="226" y="254" width="24" height="92" rx="7" fill="#FF4D2D" stroke="#FF4D2D"/>
      <rect x="350" y="254" width="24" height="92" rx="7" fill="#FF4D2D" stroke="#FF4D2D"/>
      <rect x="198" y="270" width="18" height="60" rx="5" fill="#F5F5F7" stroke="#F5F5F7"/>
      <rect x="384" y="270" width="18" height="60" rx="5" fill="#F5F5F7" stroke="#F5F5F7"/>
    </g>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
