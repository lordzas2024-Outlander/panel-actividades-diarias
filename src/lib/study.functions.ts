import { createServerFn } from '@tanstack/react-start';
import { progressSchema } from './study';
export const getStudyProgress = createServerFn({method:'GET'}).handler(async () => {
 const {readProgress}=await import('./study.server');
 return readProgress();
});
export const saveStudyProgress = createServerFn({method:'POST'}).inputValidator((value: unknown)=>progressSchema.parse(value)).handler(async ({data})=>{
 const {writeProgress}=await import('./study.server');
 return writeProgress(data);
});
