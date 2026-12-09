import { loadFont } from "@remotion/fonts";
import { staticFile } from "remotion";
import style from "../../assets/style/style.json";
import { redKey } from "../redwords";

export { style };
export const W = style.canvas.width;
export const H = style.canvas.height;
export const INK = style.colors.ink;
export const RED = style.colors.red;
export const VIDEO_FONT = `"${style.fonts.video.family}", sans-serif`;
export const HEADLINE_FONT = `"${style.fonts.headline.family}", sans-serif`;

// Both fonts are variable; loadFont blocks rendering until they are ready.
export const fontsReady = Promise.all([
  loadFont({ family: style.fonts.video.family, url: staticFile(style.fonts.video.file), weight: "100 800" }),
  loadFont({ family: style.fonts.headline.family, url: staticFile(style.fonts.headline.file), weight: "100 900", stretch: "62% 125%" }),
]);

export const assetUrl = (id: string) => staticFile(`library/${id}.svg`);

// Words listed in `red` are shown in red (case-insensitive, punctuation ignored).
export function splitRed(text: string, red: string[]) {
  const set = new Set(red.map(redKey));
  return text.split(/(\s+)/).map((tok) => ({ tok, red: set.has(redKey(tok)) && redKey(tok) !== "" }));
}
