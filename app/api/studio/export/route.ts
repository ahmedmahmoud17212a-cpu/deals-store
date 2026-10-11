import { NextResponse } from 'next/server';
import { isAdmin,errorResponse } from '@/lib/http';
import { database,local,type Order } from '@/lib/store';
import { usesLocalDemo } from '@/lib/connection';
import { ordersCsv } from '@/lib/store-operations';
import { z } from 'zod';
const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow'};
export async function GET(request:Request){
  if(!await isAdmin())return NextResponse.json({error:'Sign in to Store Studio.'},{status:401,headers});
  try{
    const raw=new URL(request.url).searchParams.get('cursor');
    const cursor=raw ? z.object({date:z.iso.datetime({offset:true}),id:z.uuid()}).parse(JSON.parse(Buffer.from(raw,'base64url').toString())) : null;
    const rows=usesLocalDemo() ? await local(d=>d.orders.filter(o=>!cursor || o.createdAt<cursor.date || (o.createdAt===cursor.date && o.id<cursor.id)).sort((a,b)=>b.createdAt.localeCompare(a.createdAt)||b.id.localeCompare(a.id)).slice(0,1001),false)
      : (await database()<{payload:Order}[]>`SELECT payload FROM orders WHERE ${cursor?.date || null}::timestamptz IS NULL OR (created_at,id)<(${cursor?.date || null}::timestamptz,${cursor?.id || null}::uuid) ORDER BY created_at DESC,id DESC LIMIT 1001`).map(r=>r.payload);
    const orders=rows.slice(0,1000),last=orders.at(-1);
    const next=rows.length>1000 && last ? Buffer.from(JSON.stringify({date:last.createdAt,id:last.id})).toString('base64url'):'';
    return new Response(ordersCsv(orders),{headers:{...headers,'Content-Type':'text/csv; charset=utf-8','Content-Disposition':'attachment; filename="deals-orders.csv"','X-Next-Cursor':next}});
  }catch(e){return errorResponse(e,400);}
}
