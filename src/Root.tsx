import React from "react";
import { Composition, Still } from "remotion";
import sample from "../videos/sleep-sample/video.json";
import type { VideoT } from "./schema";
import { MainVideo, Thumbnail, calculateStillMetadata, calculateVideoMetadata } from "./video/Main";
import "./video/theme";

// Every composition is driven by one video JSON (pass another with --props=videos/<id>/video.json).
export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="Video"
      component={MainVideo}
      durationInFrames={300}
      fps={30}
      width={1920}
      height={1080}
      defaultProps={sample as VideoT}
      calculateMetadata={calculateVideoMetadata}
    />
    <Still id="Thumbnail" component={Thumbnail} width={1280} height={720} defaultProps={sample as VideoT} calculateMetadata={calculateStillMetadata} />
  </>
);
