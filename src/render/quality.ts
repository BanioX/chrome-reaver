/**
 * Render quality (lead fact F1): one flag with two values. Under a software rasterizer (SwiftShader, llvmpipe ...)
 * the camera filters cost about 4 real frames per second, so the game starts at "low" there: no camera filters.
 * URL switch ?q=high|low forces the choice (pictures for people use q=high). Read once.
 */
export type Quality = 'high' | 'low';

const SOFTWARE = /swiftshader|llvmpipe|softpipe|software|microsoft basic render|lavapipe|mesa offscreen/i;

/** Pure choice: forced value of the URL switch wins, else "low" for a software renderer */
export function qualityFor(renderer: string, forced: string | null): Quality {
  if (forced === 'high' || forced === 'low') return forced;
  return SOFTWARE.test(renderer) ? 'low' : 'high';
}

let cached: { q: Quality; renderer: string } | null = null;

/** Unmasked renderer string of a WebGL context ('' when the browser hides it or there is none) */
function rendererOf(gl: WebGLRenderingContext | WebGL2RenderingContext | null | undefined): string {
  if (!gl) return '';
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    return String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER) ?? '');
  } catch { return ''; }
}

/** Active quality; the first call reads the renderer string of `gl` and the URL switch */
export function renderQuality(gl?: WebGLRenderingContext | WebGL2RenderingContext | null): { q: Quality; renderer: string } {
  if (cached) return cached;
  let forced: string | null = null;
  try { forced = new URLSearchParams(location.search).get('q'); } catch { /* no location */ }
  const renderer = rendererOf(gl);
  cached = { q: qualityFor(renderer, forced), renderer };
  return cached;
}
