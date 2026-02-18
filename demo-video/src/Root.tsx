import { Composition, Still } from "remotion";
import { DemoVideo } from "./DemoVideo";
import { OgImage } from "./scenes/OgImage";

const FPS = 30;
const DURATION_SECONDS = 8;

export const RemotionRoot = () => {
  return (
    <>
      <Composition
        id="DemoVideo"
        component={DemoVideo}
        durationInFrames={FPS * DURATION_SECONDS}
        fps={FPS}
        width={1200}
        height={628}
      />
      <Still
        id="OgImage"
        component={OgImage}
        width={1200}
        height={630}
      />
    </>
  );
};
