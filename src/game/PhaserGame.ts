import Phaser from 'phaser';
import { BattleScene } from './scenes/BattleScene';

export function createGame(parent: HTMLElement): Phaser.Game {
  return new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    backgroundColor: '#4fb0f5',
    pixelArt: true,
    roundPixels: true,
    scale: { mode: Phaser.Scale.RESIZE, width: '100%', height: '100%' },
    scene: [BattleScene],
    audio: { noAudio: true },
    banner: false,
  });
}
