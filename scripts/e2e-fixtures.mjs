export async function loadDemoProject(page){
 await page.waitForFunction(()=>!!window.__circuitExportState);
 await page.evaluate(async()=>{
  const [{useEditor},{demoProject}]=await Promise.all([import('/src/store.ts'),import('/src/model.ts')]);
  useEditor.getState().loadProject(structuredClone(demoProject));
 });
}
