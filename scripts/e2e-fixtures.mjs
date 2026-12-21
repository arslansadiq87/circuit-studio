export async function loadDemoProject(page,storeUrl='/src/store.ts'){
 await page.waitForFunction(()=>!!window.__circuitExportState);
 await page.evaluate(async requestedStoreUrl=>{
  const storeModuleUrl=requestedStoreUrl??performance.getEntriesByType('resource').map(item=>item.name).find(url=>url.includes('/src/store.ts'));
  if(!storeModuleUrl)throw new Error('The running application store module was not loaded');
  window.__circuitStoreUrl=storeModuleUrl;
  const [{useEditor},{demoProject}]=await Promise.all([import(storeModuleUrl),import('/src/model.ts')]);
  useEditor.getState().loadProject(structuredClone(demoProject));
 },storeUrl);
}
