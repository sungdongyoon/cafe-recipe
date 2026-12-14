function filenamePart(value: string, fallback: string) {
  const clean = value
    .normalize("NFC")
    .replace(/[\\/:*?"<>|]/g, " ")
    .replace(/\p{Cc}/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
  return clean.replace(/^[. ]+|[. ]+$/g, "") || fallback;
}

export function recipeFilename(title: string, seller: string, index?: number) {
  // Keep both names within a 255-byte filesystem limit, even for Korean and emoji.
  const author = Array.from(filenamePart(seller, "판매자"))
    .slice(0, 24)
    .join("");
  const suffix = "_" + author + (index ? "_" + index : "") + ".pdf";
  let bytes = Buffer.byteLength(suffix);
  let name = "";
  for (const char of filenamePart(title, "레시피")) {
    bytes += Buffer.byteLength(char);
    if (bytes > 255) break;
    name += char;
  }
  return name.trimEnd() + suffix;
}
