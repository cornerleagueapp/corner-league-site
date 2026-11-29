/** Shared Wallet mapping: API generation and illustrative previews use the same artwork rules. */
import {
  assetReference,
  dynamicText,
  ticketDate,
  type StudioDesign,
  type TicketData,
} from "./ticket-design";
export type WalletPlatform = "apple" | "google";
export function walletAppearance(d: StudioDesign) {
  const artwork = (d.sections || []).filter(
    (s) =>
      s.kind === "image" &&
      !s.hidden &&
      s.display !== "web" &&
      s.image &&
      s.walletRole !== "none",
  );
  return {
    style: d.appleWalletStyle || "clean",
    logo: d.walletLogo || artwork.find((s) => s.walletRole === "logo")?.image,
    artwork:
      d.walletArtwork ||
      artwork.find((s) => s.walletRole !== "logo")?.image ||
      d.backgroundImage,
    heading:
      d.sections?.find(
        (s) => s.kind === "header" && !s.hidden && s.display !== "web",
      )?.text || "{{organizationName}}",
  };
}
const escape = (v: unknown) =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&apos;",
      })[c]!,
  );
export function renderWalletPreview(
  platform: WalletPlatform,
  d: StudioDesign,
  data: TicketData,
  images: Record<string, string> = {},
) {
  const a = walletAppearance(d),
    apple = platform === "apple",
    width = 360,
    height = 550;
  const color = (v: string | undefined, fallback: string) =>
    /^#[0-9a-f]{6}$/i.test(v || "") ? v! : fallback;
  const paper = color(d.backgroundColor, "#FFFDF8"),
    ink = apple ? color(d.textColor, "#092031") : googleText(paper);
  const uri = (value?: string) =>
    value && (images[value] || (assetReference(value) ? value : undefined));
  const image = (
    value: string | undefined,
    x: number,
    y: number,
    w: number,
    h: number,
    fit = "xMidYMid meet",
  ) => {
    const u = uri(value);
    return u
      ? `<image href="${escape(u)}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="${fit}"/>`
      : "";
  };
  const parts: string[] = [];
  function text(
    value: string,
    x: number,
    y: number,
    size: number,
    max = 44,
    bold = false,
  ) {
    const words = value.replace(/\s+/g, " ").trim().split(" "),
      lines: string[] = [];
    let line = "";
    for (const word of words) {
      if (line && (line + " " + word).length > max) {
        lines.push(line);
        line = word;
      } else line += (line ? " " : "") + word;
    }
    if (line) lines.push(line);
    const visible = lines.slice(0, 2);
    if (lines.length > 2) visible[1] = visible[1].slice(0, max - 1) + "…";
    for (const [i, l] of visible.entries())
      parts.push(
        `<text x="${x}" y="${y + i * (size + 4)}" fill="${ink}" font-family="Arial, sans-serif" font-size="${size}" font-weight="${bold ? 700 : 400}">${escape(l.length > max ? l.slice(0, max - 1) + "…" : l)}</text>`,
      );
  }
  parts.push(
    `<defs><clipPath id="wallet-card"><rect width="360" height="550" rx="22"/></clipPath><filter id="wallet-blur"><feGaussianBlur stdDeviation="11"/></filter></defs><g clip-path="url(#wallet-card)"><rect width="360" height="550" fill="${paper}"/>`,
  );
  if (apple && a.style === "background" && a.artwork) {
    parts.push(
      `<g filter="url(#wallet-blur)">${image(a.artwork, -12, -12, 384, 574, "xMidYMid slice")}</g><rect width="360" height="550" fill="${paper}" opacity=".35"/>`,
    );
  }
  if (a.logo) {
    parts.push(image(a.logo, 20, 17, 140, 44));
  } else {
    text(dynamicText(a.heading, data, d.timeZone), 20, 41, 17, 30, true);
  }
  text(
    apple ? "PASS" : data.typeName,
    apple ? 230 : 20,
    apple ? 29 : 90,
    apple ? 10 : 12,
    apple ? 17 : 42,
  );
  if (apple) text(data.typeName, 230, 47, 12, 17);
  text(data.passLabel || "Event admission", 20, 91, 10, 45);
  const thumb = apple && a.style === "clean" && !!a.artwork;
  text(data.eventName, 20, 117, 19, thumb ? 20 : 32, true);
  if (thumb) parts.push(image(a.artwork, 264, 86, 76, 84));
  text("VENUE", 20, 184, 10);
  text(data.location || "Event venue", 20, 204, 14, 43);
  text("EVENT START", 20, 254, 10);
  text(ticketDate(data.startsAt, d.timeZone || "UTC"), 20, 276, 15, 38);
  if (!apple && a.artwork)
    parts.push(image(a.artwork, 20, 299, 320, 70, "xMidYMid meet"));
  parts.push(
    '<rect x="98" y="371" width="164" height="164" rx="10" fill="#FFFFFF"/>',
  );
  if (data.qr?.startsWith("data:image/png;base64,"))
    parts.push(
      `<image href="${escape(data.qr)}" x="110" y="382" width="140" height="140"/>`,
    );
  else
    parts.push(
      '<text x="180" y="450" text-anchor="middle" font-family="Arial" font-size="12" fill="#111111">QR issued with ticket</text>',
    );
  parts.push("</g>");
  return {
    svg: `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${width} ${height}" role="img" aria-label="${apple ? "Apple" : "Google"} Wallet approximate preview">${parts.join("")}</svg>`,
    height,
  };
}
function googleText(color: string) {
  const rgb = [1, 3, 5]
    .map((i) => parseInt(color.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722 > 0.179
    ? "#202124"
    : "#FFFFFF";
}
