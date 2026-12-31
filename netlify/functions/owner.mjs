import {liveStore} from '../../lib/live-store.mjs';
import {getStore} from '@netlify/blobs';
import {owner} from '../../lib/owner.mjs';
export const config={rateLimit:{windowLimit:45,windowSize:60,aggregateBy:['ip','domain']}};
export default async function handle(req){
 const strong=name=>getStore({name,consistency:'strong'});
 return owner(req,{guard:strong('vat-private-office'),store:liveStore(strong('winter-arcade'))})
}
