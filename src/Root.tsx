import React from "react";
import { Composition, Still } from "remotion";
import sample from "../videos/sleep-sample/video.json";
import { MainVideo, Thumbnail, calculateStillMetadata, calculateVideoMetadata } from "./video/Main";
import "./video/theme";

// Every composition is driven by one video JSON (pass another with --props=videos/<id>/video.json).
export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="Video"
      component={MainVideo as React.FC<any>}
      durationInFrames={300}
      fps={30}
      width={1920}
      height={1080}
      defaultProps={sample as any}
      calculateMetadata={calculateVideoMetadata}
    />
    <Still id="Thumbnail" component={Thumbnail as React.FC<any>} width={1280} height={720} defaultProps={sample as any} calculateMetadata={calculateStillMetadata} />
  </>
);
