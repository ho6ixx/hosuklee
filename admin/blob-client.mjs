import { upload } from '@vercel/blob/client';
export async function uploadMedia(file,slug,progress){
 const filename=file.name.replace(/[^a-zA-Z0-9_.-]/g,'_').slice(-140)||'media';
 return upload('portfolio/'+slug+'/'+filename,file,{
   access:'public',handleUploadUrl:'/api/cms?action=upload',multipart:file.size>5*1024*1024,onUploadProgress:progress
 });
}
