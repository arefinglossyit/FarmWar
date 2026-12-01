/// <reference types="vite/client" />
import '@fontsource/fredoka/500.css';
import '@fontsource/fredoka/700.css';
import * as Phaser from 'phaser';
import { FONT, H, W, makeTextures } from './art.ts';
import { Menu } from './menu.ts';
import { War } from './war.ts';

class Boot extends Phaser.Scene {
  create() {
    makeTextures(this);
    this.scene.start('menu');
  }
}

// Canvas text cannot use a font that has not finished loading, so wait for it.
void Promise.allSettled([document.fonts.load(`500 20px ${FONT}`), document.fonts.load(`700 20px ${FONT}`)]).then(
  () =>
    new Phaser.Game({
      width: W,
      height: H,
      backgroundColor: '#3fb4f0',
      scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
      scene: [Boot, Menu, War],
    }),
);
