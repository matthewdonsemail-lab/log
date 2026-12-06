import { faDiscord, faFacebook, faInstagram, faLinkedin, faRedditAlien, faSlack, faTiktok, faXTwitter, faYoutube } from "@fortawesome/free-brands-svg-icons";
import type { IconDefinition } from "@fortawesome/free-brands-svg-icons";
import { faBookOpen } from "@fortawesome/free-solid-svg-icons";
import { MEMORY_MAP_KIT_AVATAR_PATH } from "../types.ts";

interface KitIcon {
  icon: IconDefinition;
  color: string;
}

export const KIT_ICONS: Readonly<Record<string, KitIcon>> = {
  x: { icon: faXTwitter, color: "#000000" },
  twitter: { icon: faXTwitter, color: "#000000" },
  discord: { icon: faDiscord, color: "#5865F2" },
  instagram: { icon: faInstagram, color: "#E4405F" },
  slack: { icon: faSlack, color: "#4A154B" },
  facebook: { icon: faFacebook, color: "#1877F2" },
  reddit: { icon: faRedditAlien, color: "#FF4500" },
  linkedin: { icon: faLinkedin, color: "#0A66C2" },
  tiktok: { icon: faTiktok, color: "#000000" },
  youtube: { icon: faYoutube, color: "#FF0000" },
};

export const KIT_ICON_FALLBACK: KitIcon = { icon: faBookOpen, color: "#1A1A1A" };

const dataUrl = (svg: string): string => `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;

const AVATAR_HASH = /^[0-9a-f]{16,128}$/;

export function kitPictureUrl(avatar: string | null): string {
  return avatar && AVATAR_HASH.test(avatar) ? `${MEMORY_MAP_KIT_AVATAR_PATH}${avatar}` : "";
}

export const KIT_LOOKS = { iconOf: (appKey: string): string => kitIconUrl(appKey), pictureOf: (avatar: string | null): string => kitPictureUrl(avatar) };

export function kitIconUrl(appKey: string): string {
  const { icon, color } = KIT_ICONS[appKey] ?? KIT_ICON_FALLBACK;
  const [width, height, , , path] = icon.icon;
  const drawn = Array.isArray(path) ? path.join(" ") : path;
  const side = Math.max(width, height) * 1.7;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${(width - side) / 2} ${(height - side) / 2} ${side} ${side}"><rect x="${(width - side) / 2}" y="${(height - side) / 2}" width="${side}" height="${side}" fill="${color}"/><path fill="#ffffff" d="${drawn}"/></svg>`;
  return dataUrl(svg);
}
