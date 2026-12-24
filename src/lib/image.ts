/** Shrinks a camera photo to a JPEG that's quick to upload, returning base64 and a preview URL. */
export async function photoToJpeg(file: File, maxSide = 1600): Promise<{ base64: string; preview: string }> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
    const preview = canvas.toDataURL('image/jpeg', 0.85);
    return { base64: preview.split(',')[1], preview };
  } finally {
    URL.revokeObjectURL(url);
  }
}
