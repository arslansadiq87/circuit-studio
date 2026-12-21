import 'fake-indexeddb/auto';
import {describe,expect,it} from 'vitest';
import {sha256HexFallback} from '../src/assets';

describe('asset hashing without Web Crypto',()=>{
 it('computes standard SHA-256 digests for cached model assets',()=>{
  const encode=(value:string)=>new TextEncoder().encode(value).buffer as ArrayBuffer;
  expect(sha256HexFallback(encode(''))).toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
  expect(sha256HexFallback(encode('abc'))).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  expect(sha256HexFallback(encode('The quick brown fox jumps over the lazy dog'))).toBe('d7a8fbb307d7809469ca9abcb0082e4f8d5651e46d3cdb762d02d0bf37c9e592');
 });
});
