declare module 'lottie-web/build/player/esm/lottie_light.min.js' {
  export type AnimationConfig = {
    container: Element;
    renderer?: 'svg' | 'canvas' | 'html';
    loop?: boolean | number;
    autoplay?: boolean;
    animationData?: unknown;
    path?: string;
    rendererSettings?: Record<string, unknown>;
  };

  export type AnimationItem = {
    destroy: () => void;
    play: () => void;
    stop: () => void;
    pause: () => void;
    goToAndStop: (value: number, isFrame?: boolean) => void;
    setSpeed: (speed: number) => void;
    addEventListener: (name: string, cb: () => void) => void;
  };

  export type LottiePlayer = {
    loadAnimation: (config: AnimationConfig) => AnimationItem;
    destroy: () => void;
    setQuality: (quality: string) => void;
  };

  const lottie: LottiePlayer;
  export default lottie;
}
