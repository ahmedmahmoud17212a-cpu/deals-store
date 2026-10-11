import { database, local } from './store';
import { usesLocalDemo } from './connection';
import { newSharedTracking, openTrackingToken } from './tracking';
import { ownsOrder } from './customer-cancellation';
import type { Order } from './store';
export async function manageSharing(id: string, action:'get'|'regenerate'|'revoke', owner:string|null, admin:boolean) {
  if (process.env.SHARED_TRACKING_ENABLED !== 'true') throw new Error('Sharing is not enabled yet.');
  const update = (order?:Order) => {
    if (!order || (!admin && !ownsOrder(order,{owner}))) throw new Error('Order not found.');
    let token:string|undefined;
    if(action === 'revoke') {delete order.shareTokenHash;delete order.shareTokenCipher;}
    else if(action === 'regenerate' || !order.shareTokenCipher) {
      const shared=newSharedTracking(order.id); token=shared.token;
      order.shareTokenHash=shared.shareTokenHash;order.shareTokenCipher=shared.shareTokenCipher;
    } else token=openTrackingToken(order.shareTokenCipher,order.id);
    return {reference:order.reference,token};
  };
  if(usesLocalDemo()) return local(d=>update(d.orders.find(o=>o.id===id)));
  return database().begin(async tx=>{
    const rows=await tx<{payload:Order}[]>`SELECT payload FROM orders WHERE id=${id} FOR UPDATE`;
    const result=update(rows[0]?.payload);
    await tx`UPDATE orders SET payload=${tx.json(rows[0].payload)} WHERE id=${id}`;
    return result;
  });
}
