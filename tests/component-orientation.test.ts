import {describe,it,expect} from 'vitest';
import {Euler,MathUtils,Quaternion} from 'three';
import {rebaseXRotation} from '../src/componentOrientation';

describe('lightweight component orientation rebasing',()=>{
 it('matches Three.js XYZ quaternion rebasing for rotated components',()=>{
  for(const rotation of [[10,20,30],[-45,90,125],[180,-35,270],[25,89.99999,-110],[0,0,0]] as [number,number,number][]){
   for(const baseDegrees of [-180,-90,90,180]){
    const original=new Quaternion().setFromEuler(new Euler(...rotation.map(MathUtils.degToRad) as [number,number,number]));
    const inverseBase=new Quaternion().setFromEuler(new Euler(MathUtils.degToRad(-baseDegrees),0,0));
    const expected=new Euler().setFromQuaternion(original.multiply(inverseBase));
    const actual=rebaseXRotation(rotation,baseDegrees).map(MathUtils.degToRad) as [number,number,number];
    const actualQuaternion=new Quaternion().setFromEuler(new Euler(...actual));
    expect(actualQuaternion.angleTo(new Quaternion().setFromEuler(expected))).toBeLessThan(1e-7);
   }
  }
 });
});
