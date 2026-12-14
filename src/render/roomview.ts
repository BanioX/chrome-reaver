/**
 * The room of a mission session on screen: doors, conveyors, presses, cover, drop pods, gates, the cache container.
 */
import type Phaser from 'phaser';
import type { Renderer } from './renderer';
import type { Session } from '../core/session';

export class RoomView {
  constructor(private sc: Phaser.Scene, private r: Renderer, private s: Session) { void this.sc; void this.r; void this.s; }
  update(dt: number): void { void dt; }
  destroy(): void { /* nothing yet */ }
}
