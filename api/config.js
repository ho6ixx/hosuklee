// Only expose Supabase's public key. Never accept service_role or secret keys.
module.exports = function handler(req,res) {
  res.setHeader('Cache-Control','no-store');
  if(req.method!=='GET') return res.status(405).json({error:'Method not allowed'});
  const url=String(process.env.SUPABASE_URL||'').replace(/\/+$/,'');
  const key=String(process.env.SUPABASE_PUBLISHABLE_KEY||'');
  let publicKey=key.startsWith('sb_publishable_');
  try{if(!publicKey)publicKey=JSON.parse(Buffer.from(key.split('.')[1],'base64url').toString()).role==='anon';}catch{}
  if(!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url)||!publicKey)return res.status(200).json({configured:false});
  return res.status(200).json({url,key});
};
