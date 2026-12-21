export type Vec=[number,number,number];
export type Pose={position:Vec;target:Vec};
export type BackgroundPresetId='dark-studio'|'pure-black'|'pure-white'|'light-gray'|'neutral-gray'|'studio-blue'|'green-screen'|'custom-solid'|'dark-gradient'|'light-gradient'|'custom-gradient'|'transparent';
export type GradientDirection='vertical'|'horizontal'|'diagonal';
export type HudStyle='futuristic'|'classic'|'minimal'|'none';
export type ClosingLabel='project-name'|'connection-summary'|'none';
export type VideoSettings={version:2;mode:'tutorial'|'all'|'sequential'|'selected'|'orbit';width:number;fps:24|30|60;format:'mp4'|'webm'|'png';cameraStyle:'balanced'|'elevated';reveal:number;hold:number;opening:number;closing:number;finalHold:number;labels:'minimal'|'dark'|'white'|'none';hudStyle:HudStyle;closingLabel:ClosingLabel;backgroundPresetId:BackgroundPresetId;customSolidColor:string;gradientStartColor:string;gradientEndColor:string;gradientDirection:GradientDirection;gradientPosition:number;showFloor:boolean;floorColor:string;showGrid:boolean;groundShadows:boolean;fillLightIntensity:number;rimLightIntensity:number;selectedOnly:boolean;keepCompleted:boolean;fadeUnrelated:boolean;tipGlow:boolean;overrides:Record<string,Pose>};
export const defaultVideoSettings:VideoSettings={version:2,mode:'tutorial',width:1920,fps:30,format:'mp4',cameraStyle:'balanced',reveal:1.6,hold:.7,opening:2,closing:2,finalHold:2,labels:'minimal',hudStyle:'futuristic',closingLabel:'project-name',backgroundPresetId:'dark-studio',customSolidColor:'#182B45',gradientStartColor:'#171B22',gradientEndColor:'#172A44',gradientDirection:'vertical',gradientPosition:50,showFloor:false,floorColor:'#343B45',showGrid:false,groundShadows:false,fillLightIntensity:.55,rimLightIntensity:.55,selectedOnly:false,keepCompleted:true,fadeUnrelated:true,tipGlow:true,overrides:{}};
export const videoPresets={
 'Default Tutorial':defaultVideoSettings,
 'Fast Wiring Demonstration':{...defaultVideoSettings,hudStyle:'classic' as const,reveal:.8,hold:.3,opening:1,closing:1},
 'Detailed Technical Explanation':{...defaultVideoSettings,hudStyle:'classic' as const,reveal:2.5,hold:1.5,opening:3},
 'Final Circuit Showcase':{...defaultVideoSettings,hudStyle:'classic' as const,mode:'orbit' as const,closing:5,finalHold:2},
};
export const VIDEO_BACKGROUND_PRESETS:{id:BackgroundPresetId;label:string;color?:string;gradient?:[string,string]}[]=[
 {id:'dark-studio',label:'Dark Studio',color:'#171B22'},{id:'pure-white',label:'Pure White',color:'#FFFFFF'},{id:'neutral-gray',label:'Neutral Gray Studio',color:'#777B82'},{id:'custom-solid',label:'Custom Solid Color'},{id:'pure-black',label:'Pure Black',color:'#000000'},{id:'light-gray',label:'Light Gray',color:'#D9DCE1'},{id:'studio-blue',label:'Studio Blue',color:'#172A44'},{id:'green-screen',label:'Green Screen',color:'#00FF00'},{id:'dark-gradient',label:'Dark Gradient',gradient:['#171B22','#172A44']},{id:'light-gradient',label:'Light Gradient',gradient:['#F7F8F8','#D9DCE1']},{id:'custom-gradient',label:'Custom Gradient'},{id:'transparent',label:'Transparent'}
];
export const isHexColor=(value:unknown):boolean=>typeof value==='string'&&/^#[0-9a-fA-F]{6}$/.test(value);
export function normalizeHex(value:unknown,fallback:string){return isHexColor(value)?(value as string).toUpperCase():fallback}
export function backgroundStops(settings:VideoSettings):[string,string]|null{
 if(settings.backgroundPresetId==='dark-gradient')return ['#171B22','#172A44'];
 if(settings.backgroundPresetId==='light-gradient')return ['#F7F8F8','#D9DCE1'];
 if(settings.backgroundPresetId==='custom-gradient')return [settings.gradientStartColor,settings.gradientEndColor];
 return null;
}
export function backgroundSolidColor(settings:VideoSettings):string|null{
 const preset=VIDEO_BACKGROUND_PRESETS.find(p=>p.id===settings.backgroundPresetId);
 return settings.backgroundPresetId==='custom-solid'?settings.customSolidColor:preset?.color??null;
}
export function backgroundCss(settings:VideoSettings):string{
 if(settings.backgroundPresetId==='transparent')return 'conic-gradient(#ffffff 25%,#e4e7eb 0 50%,#ffffff 0 75%,#e4e7eb 0) 0 0/16px 16px';
 const solid=backgroundSolidColor(settings);if(solid)return solid;
 const [first,second]=backgroundStops(settings)??['#171B22','#172A44'],position=settings.gradientPosition;
 const direction=settings.gradientDirection==='vertical'?'to bottom':settings.gradientDirection==='horizontal'?'to right':'to bottom right';
 return `linear-gradient(${direction}, ${first} 0%, ${first} ${Math.max(0,position-8)}%, ${second} ${Math.min(100,position+8)}%, ${second} 100%)`;
}
export function validSettings(value:unknown):VideoSettings{
 const raw=value&&typeof value==='object'?value as Record<string,unknown>:{};
 const hasSavedSettings=!!value&&typeof value==='object';
 const migrated=raw.version===1?{...raw,version:2,backgroundPresetId:raw.background==='white'?'pure-white':raw.background==='transparent'&&raw.format==='png'?'transparent':'dark-studio'}:raw;
 const s={...defaultVideoSettings,...migrated} as VideoSettings;
 if(s.version!==2)return {...defaultVideoSettings};
 if(!['tutorial','all','sequential','selected','orbit'].includes(s.mode))s.mode='tutorial';
 if(![1920,2560,3840].includes(s.width))s.width=1920;
 if(![24,30,60].includes(s.fps))s.fps=30;
 if(!['mp4','webm','png'].includes(s.format))s.format='mp4';
 if(!['minimal','dark','white','none'].includes(s.labels))s.labels='minimal';
 if(raw.hudStyle===undefined)s.hudStyle=hasSavedSettings?'classic':defaultVideoSettings.hudStyle;else if(!['futuristic','classic','minimal','none'].includes(s.hudStyle))s.hudStyle=defaultVideoSettings.hudStyle;
 if(!['project-name','connection-summary','none'].includes(s.closingLabel))s.closingLabel=defaultVideoSettings.closingLabel;
 if(!VIDEO_BACKGROUND_PRESETS.some(p=>p.id===s.backgroundPresetId))s.backgroundPresetId='dark-studio';
 if(s.backgroundPresetId==='transparent'&&s.format!=='png')s.backgroundPresetId='dark-studio';
 s.customSolidColor=normalizeHex(s.customSolidColor,defaultVideoSettings.customSolidColor);s.gradientStartColor=normalizeHex(s.gradientStartColor,defaultVideoSettings.gradientStartColor);s.gradientEndColor=normalizeHex(s.gradientEndColor,defaultVideoSettings.gradientEndColor);s.floorColor=normalizeHex(s.floorColor,defaultVideoSettings.floorColor);
 if(!['vertical','horizontal','diagonal'].includes(s.gradientDirection))s.gradientDirection='vertical';
 s.gradientPosition=Number.isFinite(s.gradientPosition)?Math.max(5,Math.min(95,s.gradientPosition)):50;
 s.showFloor=!!s.showFloor;s.showGrid=!!s.showGrid;s.groundShadows=!!s.groundShadows;
 for(const k of ['fillLightIntensity','rimLightIntensity'] as const)s[k]=Number.isFinite(s[k])?Math.max(0,Math.min(1.5,s[k])):defaultVideoSettings[k];
 if(!['balanced','elevated'].includes(s.cameraStyle))s.cameraStyle='balanced';
 for(const k of ['reveal','hold','opening','closing','finalHold'] as const)s[k]=Number.isFinite(s[k])?Math.max(k==='reveal'?.1:0,Math.min(30,s[k])):defaultVideoSettings[k];
 s.selectedOnly=!!s.selectedOnly;s.keepCompleted=s.keepCompleted!==false;s.fadeUnrelated=!!s.fadeUnrelated;s.tipGlow=!!s.tipGlow;s.overrides=s.overrides&&typeof s.overrides==='object'?s.overrides:{};
 return s;
}
export function videoFilename(name:string,settings:VideoSettings){return `${name.replace(/[<>:"/\\|?*\x00-\x1f]/g,'-').trim().slice(0,110)||'Circuit'}_Wiring_${Math.round(settings.width*9/16)}p${settings.fps}.${settings.format==='png'?'zip':settings.format}`}
