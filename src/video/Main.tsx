import React from "react";
import { AbsoluteFill, CalculateMetadataFunction, Img, interpolate, Sequence, staticFile, useVideoConfig } from "remotion";
import { Audio } from "@remotion/media";
import { parseVideo, type VideoT } from "../schema";
import { buildTimeline } from "../timeline";
import { badgeLabel, openingSchedule } from "../geometry";
import { sfxEvents } from "../audio";
import { assetRequests, idFor } from "../../pipeline/art/ids.mjs";
import { assetUrl, style } from "./theme";
import { Header } from "./parts";
import { ShotView } from "./scenes";
import { ChapterMenu, DisclaimerCard, ThumbnailLayout } from "./grid";

// Fail loudly: invalid JSON or any unapproved/missing asset stops the render with a full list.
async function checkAssets(video: VideoT) {
  const res = await fetch(staticFile("library/index.json"));
  if (!res.ok) throw new Error("assets/library/index.json not found. Run: npm run art -- prepare <video.json>");
  const idx = await res.json();
  const bad = assetRequests(video)
    .map((r) => idFor(r))
    .filter((id: string) => idx.assets[id]?.status !== "approved" && !(video.qa && video.draft && idx.assets[id]))
    .map((id: string) => `  - ${id}: ${idx.assets[id]?.status ?? "missing"}`);
  if (bad.length) throw new Error(`Video "${video.id}" uses ${bad.length} asset(s) that are not approved:\n${bad.join("\n")}\nRun: npm run art -- prepare videos/${video.id}/video.json, then approve them with npm run art -- review.`);
}

export const calculateVideoMetadata: CalculateMetadataFunction<VideoT> = async ({ props }) => {
  const video = parseVideo(props);
  await checkAssets(video);
  const tl = buildTimeline(video, style.canvas.fps);
  return { durationInFrames: tl.totalFrames, props: video };
};

export const calculateStillMetadata: CalculateMetadataFunction<VideoT> = async ({ props }) => {
  const video = parseVideo(props);
  await checkAssets(video);
  return { props: video };
};

const OUTLINE = ["4px 0", "-4px 0", "0 4px", "0 -4px", "3px 3px", "-3px 3px", "3px -3px", "-3px -3px"].map((o) => `drop-shadow(${o} 0 #141414)`).join(" ");
const sfxSrc = (n: string) => staticFile(`sfx/${n}.wav`);

export const MainVideo: React.FC<VideoT> = (video) => {
  const { fps, width, height, durationInFrames } = useVideoConfig();
  const tl = buildTimeline(video, fps);
  const sfx = sfxEvents(video, fps);
  const A = video.audio;
  return (
    <AbsoluteFill style={{ background: style.colors.stage }}>
      {tl.segments.map((seg, i) => {
        const key = `${seg.kind}-${i}`;
        if (seg.kind === "shot") {
          const ch = seg.chapter != null ? video.chapters[seg.chapter] : null;
          const s = seg.shot;
          return (
            <Sequence key={key} name={`${ch ? ch.id : "cold"} / ${s.id}`} from={seg.from} durationInFrames={seg.frames}>
              <ShotView s={s} frames={seg.frames} fps={fps} qa={video.qa} />
              {ch && <Header title={ch.title} color={ch.color} icon={ch.icon} />}
              {s.audio && !A.mix && <Audio src={staticFile(s.audio)} />}
            </Sequence>
          );
        }
        if (seg.kind === "disclaimer")
          return (
            <Sequence key={key} name="disclaimer" from={seg.from} durationInFrames={seg.frames}>
              <DisclaimerCard lines={video.disclaimer!.lines} warningIcon={<Img src={assetUrl(idFor({ kind: "icon", name: "warning" }))} style={{ width: 170, height: 170, filter: OUTLINE }} />} />
            </Sequence>
          );
        if (seg.kind === "opening") {
          const sch = openingSchedule(video.chapters.length, seg.frames, video.chapters.map(badgeLabel));
          return (
            <Sequence key={key} name="opening card" from={seg.from} durationInFrames={seg.frames}>
              <ThumbnailLayout video={video} width={width} height={height} animate={{ rowDelay: sch.rowDelay, firstDelay: sch.firstDelay, pulseAt: sch.pulses }} />
            </Sequence>
          );
        }
        return (
          <Sequence key={key} name={`menu -> ${video.chapters[seg.chapter].id}`} from={seg.from} durationInFrames={seg.frames}>
            <ChapterMenu chapters={video.chapters} target={seg.chapter} width={width} height={height} />
          </Sequence>
        );
      })}
      {/* Final soundtrack from `npm run video -- mix` (ducked bed, SFX, -14 LUFS). Without it: a rough preview mix. */}
      {A.mix && <Audio src={staticFile(A.mix)} />}
      {!A.mix && sfx.map((e, i) => (
        <Sequence key={`sfx-${i}`} from={e.frame} durationInFrames={Math.round(fps * 1.2)} name={`sfx ${e.name}`}>
          <Audio src={sfxSrc(e.name)} volume={A.sfxVolume * e.vol} />
        </Sequence>
      ))}
      {A.music && !A.mix && (
        <Audio
          src={staticFile(A.music)}
          loop
          volume={(f) => A.musicVolume * interpolate(f, [0, 15, durationInFrames - 40, durationInFrames - 1], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}
        />
      )}
      {video.draft && video.qa && (
        <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "flex-end", padding: 24, pointerEvents: "none" }}>
          <div style={{ fontFamily: "Playpen Sans", fontWeight: 800, fontSize: 44, color: "#E8231A", background: "rgba(255,255,255,0.85)", padding: "4px 18px", borderRadius: 10 }}>DRAFT · unreviewed assets</div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

export const Thumbnail: React.FC<VideoT> = (video) => {
  const { width, height } = useVideoConfig();
  return <ThumbnailLayout video={video} width={width} height={height} />;
};
