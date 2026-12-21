import type {Lod} from './modelCache';

/** Active model instances register the detail preparer used by image/video export. */
export const exportPreparers=new Set<(detail:Lod)=>Promise<void>>();

export async function prepareExportModels(detail:Lod){
 await import('./RuntimeModel');
 // Imported CAD views mount after the first canvas paint to keep the model
 // decoder out of the initial transfer. Give those views time to register.
 await new Promise<void>(resolve=>setTimeout(resolve,300));
 await Promise.all([...exportPreparers].map(prepare=>prepare(detail)));
}
