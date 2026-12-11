export const mediaBucket = "product-media";
const extensions: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "video/mp4": "mp4",
  "video/webm": "webm",
};
export const imageTypes = Object.keys(extensions)
  .filter((type) => type.startsWith("image/"))
  .join(",");
export const mediaTypes = Object.keys(extensions).join(",");
export const fileLimit = 50 * 1024 * 1024;
export function mediaExtension(file: File) {
  return extensions[file.type];
}
export function mediaUrl(path: string) {
  return (
    process.env.NEXT_PUBLIC_SUPABASE_URL +
    "/storage/v1/object/public/" +
    mediaBucket +
    "/" +
    encodeURIComponent(path)
  );
}
