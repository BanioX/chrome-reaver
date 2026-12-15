import { describe, it, expect } from 'vitest';
import { qualityFor } from '../../src/render/quality';

describe('render quality flag', () => {
  it('software rasterizers start at low', () => {
    expect(qualityFor('ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)', null)).toBe('low');
    expect(qualityFor('llvmpipe (LLVM 15.0.7, 256 bits)', null)).toBe('low');
  });
  it('a real GPU or an unknown string stays high', () => {
    expect(qualityFor('ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Direct3D11)', null)).toBe('high');
    expect(qualityFor('Apple GPU', null)).toBe('high');
    expect(qualityFor('', null)).toBe('high');
  });
  it('the URL switch ?q= wins', () => {
    expect(qualityFor('SwiftShader', 'high')).toBe('high');
    expect(qualityFor('Adreno (TM) 650', 'low')).toBe('low');
    expect(qualityFor('SwiftShader', 'bogus')).toBe('low');
  });
});
