import {describe,it,expect} from 'vitest';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {ComponentIcon,componentIconKind,PARTS_BIN_BUILTIN_ICON_IDS,PARTS_BIN_ICON_IDS} from '../src/ComponentIcon';

describe('Parts Bin component icons',()=>{
 it('assigns dedicated physical illustrations to every built-in Parts Bin entry',()=>{
  expect(PARTS_BIN_ICON_IDS).toEqual(expect.arrayContaining([...PARTS_BIN_BUILTIN_ICON_IDS]));
  for(const id of PARTS_BIN_BUILTIN_ICON_IDS){expect(componentIconKind(id),id).not.toBe('generic');expect(renderToStaticMarkup(createElement(ComponentIcon,{id})),id).toContain('<svg');}
 });
 it('uses category appropriate art for imported components and a safe generic fallback otherwise',()=>{
  expect(componentIconKind('custom:part-1','Connectors')).toBe('terminal');
  expect(componentIconKind('custom:part-2','Displays / OLED')).toBe('oled');
  expect(componentIconKind('custom:part-3','Anything')).toBe('generic');
  expect(componentIconKind('unknown-built-in-like-id','')).toBe('generic');
 });
 it('renders self-contained accessible SVG at the 56 pixel thumbnail size',()=>{
  const markup=renderToStaticMarkup(createElement(ComponentIcon,{id:'relay-module-4-channel'}));
  expect(markup).toContain('width="56"');expect(markup).toContain('height="56"');expect(markup).toContain('aria-label=');expect(markup).toContain('RELAY');
 });
});
