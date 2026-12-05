// 独立版联网：用 PeerJS（手机对手机直连），模拟 Claude 的 room 接口
(function(){
  const qs=new URLSearchParams(location.search);const ps=qs.get('ps');
  // 中转服务器（TURN）：网络严的时候用；填好后设备之间直连不上会自动走中转
  const TURN=window.GTFX_TURN||[];
  const st=t=>{try{if(typeof netStat==='function')netStat(t)}catch(e){}};
  const OPT={debug:0,config:{iceServers:[{urls:['stun:stun.l.google.com:19302','stun:stun1.l.google.com:19302']},{urls:'stun:stun.miwifi.com:3478'},{urls:'stun:stun.qq.com:3478'},{urls:'stun:stun.cloudflare.com:3478'}].concat(TURN)}};
  if(ps){const [h,p]=ps.split(':');Object.assign(OPT,{host:h,port:+(p||9000),path:'/',secure:false})}
  function mkRoom(name){return new Promise((resolve,reject)=>{
    const isHost=typeof NET!=='undefined'&&NET.role==='host';const L={},P=[];const conns=new Map();let host=null,dead=false,tries=0,timer=null;
    const peerEv=(kind,id)=>{const ch={peers:[],joined:[],left:[],updated:[]};ch[kind].push({peer:id,isMe:false,sameTab:false,kind:'viewer',guest:false,by:null,presence:{}});P.forEach(f=>{try{f(ch)}catch(e){console.error(e)}})};
    const deliver=(from,m)=>{if(!m||typeof m.topic!=='string')return;(L[m.topic]||[]).forEach(f=>{try{f({topic:m.topic,data:m.data,peer:from,isMe:false,sameTab:false,kind:'viewer',guest:false,by:null})}catch(e){console.error(e)}})};
    let lastRx=Date.now(),rt=0,rtT=null,everJoined=false;
    const note=t=>{try{if(typeof running!=='undefined'&&running&&typeof msg==='function')msg(t);else st(t)}catch(e){}};
    // 客人和房主断开：先自己重连 60 秒，实在连不上才算房主离开
    const lost=c=>{if(conns.get(c.peer)!==c)return;conns.delete(c.peer);if(c===host)host=null;
      if(isHost||!everJoined||dead){peerEv('left',c.peer);return}
      if(rtT)return;rt=0;note('🌐 网络断了一下，正在重新连接房主…（别关页面）');
      const again=()=>{rtT=null;if(dead||(host&&host.open))return;if(++rt>30){note('🌐 重连失败');peerEv('left',c.peer);return}
        try{if(peer.disconnected&&!peer.destroyed)peer.reconnect()}catch(e){}connect();rtT=setTimeout(again,2000)};again()};
    // 快速通道：兵的位置用“不重发、不排队”的通道，丢一包就用下一包，不会整体卡住
    const fastOf=c=>{if(c._fast!==undefined)return c._fast;c._fast=null;try{const pc=c.peerConnection;if(pc&&pc.createDataChannel){const f=pc.createDataChannel('gtfx-fast',{negotiated:true,id:1013,ordered:false,maxRetransmits:0});f.onmessage=ev=>{lastRx=Date.now();try{deliver(c.peer,JSON.parse(ev.data))}catch(e){}};c._fast=f}}catch(e){}return c._fast};
    const wire=c=>{fastOf(c);c.on('data',d=>{lastRx=Date.now();deliver(c.peer,d)});c.on('close',()=>lost(c));c.on('error',()=>{});
      try{c.peerConnection&&c.peerConnection.addEventListener('iceconnectionstatechange',()=>{const s=c.peerConnection.iceConnectionState;if(s==='failed'||s==='closed')lost(c)})}catch(e){}};
    if(!isHost){
      // 心跳：游戏中 8 秒收不到房主任何数据，就当断了，主动重连
      setInterval(()=>{if(dead||!host||!everJoined)return;const r=typeof running!=='undefined'&&running;if(r&&document.visibilityState==='visible'&&Date.now()-lastRx>8000){const c=host;try{c.close()}catch(e){}lost(c)}},2000);
      document.addEventListener('visibilitychange',()=>{if(document.visibilityState!=='visible'||dead||!everJoined)return;lastRx=Date.now();if(!(host&&host.open)&&!rtT){try{if(peer.disconnected&&!peer.destroyed)peer.reconnect()}catch(e){}connect()}})}
    const peer=isHost?new Peer(name,OPT):new Peer(OPT);
    let warnT=null;
    const connect=()=>{if(dead)return;const c=peer.connect(name,{reliable:true,serialization:'json'});
      clearTimeout(warnT);warnT=setTimeout(()=>{if(!dead&&!(host&&host.open))st('⚠️ 找到房间了，但这台设备和房主连不上（网络不让两台设备直接连）。可以试试：都连同一个 Wi-Fi，或者换手机流量再试。')},20000);
      c.on('open',()=>{clearTimeout(warnT);if(dead||(host&&host.open&&host!==c)){try{c.close()}catch(e){}return}const back=everJoined;everJoined=true;lastRx=Date.now();host=c;conns.set(c.peer,c);wire(c);if(rtT){clearTimeout(rtT);rtT=null}
        if(back){note('🌐 重新连上房主了！');try{window.onNetBack&&window.onNetBack()}catch(e){}}else peerEv('joined',c.peer);if(!(typeof running!=='undefined'&&running))st('✅ 已连上房主，等人到齐就自动开始…')})};
    peer.on('open',()=>{if(!isHost)connect();resolve(room)});
    peer.on('connection',c=>{if(!isHost){c.close();return}const t=setTimeout(()=>{if(!c.open&&!dead&&!(typeof running!=='undefined'&&running))st('⚠️ 有人想加入，但网络直连失败，进不来。房间号：'+name.replace('gtfx-','')+'（可以试试都连同一个 Wi-Fi）')},20000);
      c.on('open',()=>{clearTimeout(t);const old=conns.get(c.peer);conns.set(c.peer,c);if(old&&old!==c)try{old.close()}catch(e){}wire(c);peerEv('joined',c.peer)})});
    peer.on('error',err=>{const t=err&&err.type;if(t==='peer-unavailable'&&!isHost){if(everJoined)return;if(++tries<40)timer=setTimeout(connect,2000);return}
      if(t==='unavailable-id'||t==='network'||t==='server-error'||t==='socket-error'||t==='browser-incompatible'||t==='ssl-unavailable'){if(!room._ok){reject(err);return}}console.warn('peer error',t)});
    peer.on('disconnected',()=>{if(!dead)try{peer.reconnect()}catch(e){}});
    const room={name,_ok:false,
      emit:async(topic,data)=>{const m={topic,data};const snap=topic==='u'||topic==='b'||(topic==='m'&&!(data&&data.run===0));
        const busy=c=>{try{return c.dataChannel&&c.dataChannel.bufferedAmount>(topic==='m'?96000:32000)}catch(e){return false}};
        if(isHost){let tgt=null;try{if(data&&data.to&&NET.G&&NET.G[data.to]&&NET.G[data.to].peer)tgt=NET.G[data.to].peer}catch(e){}
          for(const c of conns.values()){if(!c.open||(tgt&&c.peer!==tgt))continue;if(topic==='u'){const f=fastOf(c);if(f&&f.readyState==='open'){if(f.bufferedAmount<24000)try{f.send(JSON.stringify(m));continue}catch(e){}else{room.skipped=(room.skipped||0)+1;continue}}}if(snap&&busy(c)){room.skipped=(room.skipped||0)+1;continue}try{c.send(m)}catch(e){}}}
        else if(host&&host.open)try{host.send(m)}catch(e){}},
      on:(t,f)=>{(L[t]=L[t]||[]).push(f);return()=>{L[t]=(L[t]||[]).filter(x=>x!==f)}},
      onPeers:f=>{P.push(f);return()=>{}},presence:async()=>{},peers:()=>[],connected:()=>!peer.disconnected,onConnection:()=>()=>{},
      leave:async()=>{dead=true;clearTimeout(timer);try{peer.destroy()}catch(e){}}};
    room._peer=peer;setTimeout(()=>{room._ok=true},100);
    setTimeout(()=>{if(!peer.open&&!dead){reject(new Error('timeout'))}},15000);
  })}
  const room={join:mkRoom,emit:async()=>{},on:()=>()=>{},onPeers:()=>()=>{},connected:()=>true};
  window.claude={use:async n=>n==='room'&&window.Peer?room:null};
})();
