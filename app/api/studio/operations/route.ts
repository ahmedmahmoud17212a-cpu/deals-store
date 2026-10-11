import { NextResponse } from 'next/server';
import { assertOrigin,isAdmin,errorResponse,readBody } from '@/lib/http';
import { operationsSummary,setLowStockThreshold,sendSandboxSlackTest } from '@/lib/store-operations';
import { rateLimit } from '@/lib/store';
const headers={'Cache-Control':'no-store'};
export async function GET(){
  if(!await isAdmin())return NextResponse.json({error:'Sign in to Store Studio.'},{status:401,headers});
  try{return NextResponse.json(await operationsSummary(),{headers});}catch(e){return errorResponse(e,503);}
}
export async function PATCH(request:Request){
  if(!await isAdmin())return NextResponse.json({error:'Sign in to Store Studio.'},{status:401,headers});
  try{
    assertOrigin(request);await rateLimit('studio-operations',10);const body=await readBody(request);
    if(body.action==='threshold'){await setLowStockThreshold(body.threshold);return NextResponse.json({ok:true},{headers});}
    if(body.action==='slack-test'){await rateLimit('slack-sandbox-test',1);return NextResponse.json(await sendSandboxSlackTest(),{headers});}
    throw new Error('Invalid action.');
  }catch(e){return errorResponse(e);}
}
