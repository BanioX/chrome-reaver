/// <reference lib="webworker" />
/** Bildprobe: bakes in a module Worker like the game (src/art/bake.worker.ts), one Fassung per message. */
import { bakeFassung } from './bake';
import type { FassungId } from '../art-probe-def';

const ctx = self as unknown as DedicatedWorkerGlobalScope;
ctx.onmessage = (e: MessageEvent<FassungId>) => ctx.postMessage(bakeFassung(e.data));
