import { TransitionSeries, linearTiming } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { AnalyzingScene } from "./scenes/AnalyzingScene";
import { HeroScene } from "./scenes/HeroScene";
import { ResultScene } from "./scenes/ResultScene";
import { TypeScene } from "./scenes/TypeScene";

// 30fps x 8s = 240 frames total
// 3 transitions x 10 frames = 30 frames overlap
// Total scene frames = 240 + 30 = 270
//
// Scene breakdown:
//   Hero:      60 frames (2.0s)
//   Type:      65 frames (2.2s)
//   Analyzing: 50 frames (1.7s)
//   Result:    95 frames (3.2s)

const TRANSITION = 7;

export const DemoVideo: React.FC = () => {
  return (
    <TransitionSeries>
      <TransitionSeries.Sequence durationInFrames={60}>
        <HeroScene />
      </TransitionSeries.Sequence>

      <TransitionSeries.Transition
        presentation={fade()}
        timing={linearTiming({ durationInFrames: TRANSITION })}
      />

      <TransitionSeries.Sequence durationInFrames={65}>
        <TypeScene />
      </TransitionSeries.Sequence>

      <TransitionSeries.Transition
        presentation={fade()}
        timing={linearTiming({ durationInFrames: TRANSITION })}
      />

      <TransitionSeries.Sequence durationInFrames={50}>
        <AnalyzingScene />
      </TransitionSeries.Sequence>

      <TransitionSeries.Transition
        presentation={fade()}
        timing={linearTiming({ durationInFrames: TRANSITION })}
      />

      <TransitionSeries.Sequence durationInFrames={95}>
        <ResultScene />
      </TransitionSeries.Sequence>
    </TransitionSeries>
  );
};
