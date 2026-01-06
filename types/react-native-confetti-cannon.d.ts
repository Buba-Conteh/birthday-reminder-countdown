declare module 'react-native-confetti-cannon' {
  import { Component } from 'react';
  import { StyleProp, ViewStyle } from 'react-native';

  interface ConfettiCannonProps {
    count?: number;
    origin?: { x: number; y: number };
    explosionSpeed?: number;
    fallSpeed?: number;
    colors?: string[];
    fadeOut?: boolean;
    autoStart?: boolean;
    onAnimationStart?: () => void;
    onAnimationEnd?: () => void;
    style?: StyleProp<ViewStyle>;
  }

  export default class ConfettiCannon extends Component<ConfettiCannonProps> {
    start: () => void;
    stop: () => void;
  }
}
