import { Composition } from "remotion";
import { ShortVideo } from "./ShortVideo";
import { ShortVideoPropsSchema } from "./types";
import { KnuckleShort, TOTAL_FRAMES } from "./animated/KnuckleShort";
import { BrainFreeze, BF_TOTAL_FRAMES } from "./brainfreeze/BrainFreeze";
import { Yawn, YAWN_TOTAL_FRAMES } from "./yawn/Yawn";
import { Wrinkle, WRINKLE_TOTAL_FRAMES } from "./wrinkle/Wrinkle";
import { Sneeze, SNEEZE_TOTAL_FRAMES } from "./sneeze/Sneeze";
import { Tickle, TICKLE_TOTAL_FRAMES } from "./tickle/Tickle";
import { Goosebumps, GOOSE_TOTAL_FRAMES } from "./goosebumps/Goosebumps";
import { Stomach, STOMACH_TOTAL_FRAMES } from "./stomach/Stomach";
import { SlowMo, SLOWMO_TOTAL_FRAMES } from "./slowmo/SlowMo";

export const Root: React.FC = () => {
  return (
    <>
      <Composition
        id="ShortVideo"
        component={ShortVideo}
        width={1080}
        height={1920}
        fps={30}
        durationInFrames={30 * 30}
        schema={ShortVideoPropsSchema}
        defaultProps={{
          clipSrc: "",
          sourceWidth: 1920,
          sourceHeight: 1080,
          crop: { x: 0, y: 0, w: 607, h: 1080 },
          cropKeyframes: [],
          captions: [],
          captionStyle: "bold" as const,
          hookLine1: "",
          hookLine2: "",
          showProgressBar: true,
          durationInSeconds: 30,
        }}
        calculateMetadata={({ props }) => {
          return {
            durationInFrames: Math.ceil(props.durationInSeconds * 30),
            fps: 30,
            width: 1080,
            height: 1920,
          };
        }}
      />
      <Composition
        id="KnuckleShort"
        component={KnuckleShort}
        width={1080}
        height={1920}
        fps={30}
        durationInFrames={TOTAL_FRAMES}
      />
      <Composition
        id="BrainFreeze"
        component={BrainFreeze}
        width={1080}
        height={1920}
        fps={30}
        durationInFrames={BF_TOTAL_FRAMES}
      />
      <Composition
        id="Yawn"
        component={Yawn}
        width={1080}
        height={1920}
        fps={30}
        durationInFrames={YAWN_TOTAL_FRAMES}
      />
      <Composition
        id="Wrinkle"
        component={Wrinkle}
        width={1080}
        height={1920}
        fps={30}
        durationInFrames={WRINKLE_TOTAL_FRAMES}
      />
      <Composition
        id="Sneeze"
        component={Sneeze}
        width={1080}
        height={1920}
        fps={30}
        durationInFrames={SNEEZE_TOTAL_FRAMES}
      />
      <Composition
        id="Tickle"
        component={Tickle}
        width={1080}
        height={1920}
        fps={30}
        durationInFrames={TICKLE_TOTAL_FRAMES}
      />
      <Composition id="Goosebumps" component={Goosebumps} width={1080} height={1920} fps={30} durationInFrames={GOOSE_TOTAL_FRAMES} />
      <Composition id="Stomach" component={Stomach} width={1080} height={1920} fps={30} durationInFrames={STOMACH_TOTAL_FRAMES} />
      <Composition id="SlowMo" component={SlowMo} width={1080} height={1920} fps={30} durationInFrames={SLOWMO_TOTAL_FRAMES} />
    </>
  );
};
