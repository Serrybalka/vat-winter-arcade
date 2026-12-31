// Historic Netlify deploys retain the old game handler. Freeze its writable
// leaderboard at the version boundary. Both current endpoints see the same
// strongly consistent snapshot and use the new key for all subsequent CAS.
const previous='players.v2', current='players.v3';
const physical=name=>name===previous?current:name;
export function liveStore(store){
  return {
    async getWithMetadata(name,opts){
      const record=await store.getWithMetadata(physical(name),opts);
      if(name!==previous||record)return record;
      const snapshot=await store.getWithMetadata(previous,{type:'json'});
      if(!snapshot)return null;
      await store.setJSON(current,snapshot.data,{onlyIfNew:true});
      // Another instance may have copied or updated it already. Read its ETag.
      const winner=await store.getWithMetadata(current,opts);
      if(!winner)throw Error('Storage unavailable during migration');
      return winner
    },
    setJSON(name,data,opts){return store.setJSON(physical(name),data,opts)},
    delete(name){
      if(!name.startsWith('test-v2/'))throw Error('Expected a test group');
      return store.delete(name)
    }
  }
}
