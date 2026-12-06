// 勇者大道 联网：用 PeerJS（手机对手机直连），模拟 Claude 的 room 接口（改自 tafang/qnet.js）
// 房主转发名单：客人把自己的“国家/身份”发给房主，房主把全体名单发回给每个客人
(function(){
  const qs=new URLSearchParams(location.search);const ps=qs.get('ps');
  const TURN=window.GTFX_TURN||[];
  const OPT={debug:0,config:{iceServers:[{urls:['stun:stun.l.google.com:19302','stun:stun1.l.google.com:19302']},{urls:'stun:stun.miwifi.com:3478'},{urls:'stun:stun.qq.com:3478'},{urls:'stun:stun.cloudflare.com:3478'}].concat(TURN)}};
  if(ps){const [h,p]=ps.split(':');Object.assign(OPT,{host:h,port:+(p||9000),path:'/',secure:false})}
  const note=t=>{try{window.QNET_NOTE&&window.QNET_NOTE(t)}catch(e){}};
  function mkRoom(name,role){return new Promise((resolve,reject)=>{
    const isHost=role==='host';const L={},P=[];const conns=new Map();let host=null,dead=false,tries=0,timer=null,myId=null;
    let mine={};const pres=new Map();let roster=[];
    const deliver=(from,m)=>{if(!m||typeof m.topic!=='string')return;
      if(m.topic==='_pres'){if(isHost&&conns.has(from)){pres.set(from,m.data||{});sendRoster();fire([],[]);}return}
      if(m.topic==='_roster'){if(!isHost&&Array.isArray(m.data)){roster=m.data;fire([],[]);}return}
      (L[m.topic]||[]).forEach(f=>{try{f({topic:m.topic,data:m.data,peer:from,isMe:false,sameTab:false,kind:'viewer',guest:false,by:null})}catch(e){console.error(e)}})};
    const mkp=(peer,presence)=>({peer,presence:presence||{},isMe:peer===myId,sameTab:peer===myId,kind:'viewer',guest:false,by:null,updatedAt:Date.now()});
    function peers(){
      if(isHost){const out=[mkp(myId,mine)];for(const [id,c] of conns)if(c.open)out.push(mkp(id,pres.get(id)));return out;}
      const out=roster.map(r=>mkp(r.peer,r.presence));if(!out.some(p=>p.peer===myId)&&myId)out.push(mkp(myId,mine));return out;
    }
    function fire(joined,left){const ch={peers:peers(),joined:joined.map(id=>mkp(id,pres.get(id))),left:left.map(id=>mkp(id,{})),updated:[]};P.forEach(f=>{try{f(ch)}catch(e){console.error(e)}})}
    function sendRoster(){if(!isHost)return;const list=peers().map(p=>({peer:p.peer,presence:p.presence}));for(const c of conns.values())if(c.open)try{c.send({topic:'_roster',data:list})}catch(e){}}
    let lastRx=Date.now(),rt=0,rtT=null,everJoined=false;
    const lost=c=>{if(conns.get(c.peer)!==c)return;conns.delete(c.peer);if(c===host)host=null;
      if(isHost){pres.delete(c.peer);fire([],[c.peer]);sendRoster();return}
      if(!everJoined||dead){fire([],[c.peer]);return}
      if(rtT)return;rt=0;note('网络断了一下，正在重新连接房主……（别关页面）');
      const again=()=>{rtT=null;if(dead||(host&&host.open))return;if(++rt>30){note('重连失败');roster=roster.filter(r=>r.peer!==name);fire([],[name]);return}
        try{if(peer.disconnected&&!peer.destroyed)peer.reconnect()}catch(e){}connect();rtT=setTimeout(again,2000)};again()};
    const wire=c=>{c.on('data',d=>{lastRx=Date.now();deliver(c.peer,d)});c.on('close',()=>lost(c));c.on('error',()=>{});
      try{c.peerConnection&&c.peerConnection.addEventListener('iceconnectionstatechange',()=>{const s=c.peerConnection.iceConnectionState;if(s==='failed'||s==='closed')lost(c)})}catch(e){}};
    if(!isHost){
      setInterval(()=>{if(dead||!host||!everJoined)return;if(document.visibilityState==='visible'&&Date.now()-lastRx>8000){const c=host;try{c.close()}catch(e){}lost(c)}},2000);
      document.addEventListener('visibilitychange',()=>{if(document.visibilityState!=='visible'||dead||!everJoined)return;lastRx=Date.now();if(!(host&&host.open)&&!rtT){try{if(peer.disconnected&&!peer.destroyed)peer.reconnect()}catch(e){}connect()}})}
    const peer=isHost?new Peer(name,OPT):new Peer(OPT);
    let warnT=null;
    const connect=()=>{if(dead)return;const c=peer.connect(name,{reliable:true,serialization:'json'});
      clearTimeout(warnT);warnT=setTimeout(()=>{if(!dead&&!(host&&host.open))note('找到房间了，但这台手机和房主连不上。可以试试：都连同一个 Wi-Fi，或者换手机流量再试。')},20000);
      c.on('open',()=>{clearTimeout(warnT);if(dead||(host&&host.open&&host!==c)){try{c.close()}catch(e){}return}const back=everJoined;everJoined=true;lastRx=Date.now();host=c;conns.set(c.peer,c);wire(c);if(rtT){clearTimeout(rtT);rtT=null}
        try{c.send({topic:'_pres',data:mine})}catch(e){}
        if(back)note('重新连上房主了！');})};
    peer.on('open',id=>{myId=id;if(!isHost)connect();room._ok=true;resolve(room)});
    peer.on('connection',c=>{if(!isHost){c.close();return}
      c.on('open',()=>{const old=conns.get(c.peer);conns.set(c.peer,c);if(old&&old!==c)try{old.close()}catch(e){}wire(c);if(!pres.has(c.peer))pres.set(c.peer,{});fire([c.peer],[]);sendRoster()})});
    peer.on('error',err=>{const t=err&&err.type;if(t==='peer-unavailable'&&!isHost){if(everJoined)return;if(++tries<40)timer=setTimeout(connect,2000);else note('找不到这个房间，房间号对吗？');return}
      if(!room._ok){reject(err);return}console.warn('peer error',t)});
    peer.on('disconnected',()=>{if(!dead)try{peer.reconnect()}catch(e){}});
    const room={name,_ok:false,
      emit:async(topic,data)=>{const m={topic,data};const snap=topic==='su'||topic==='sb';
        const busy=c=>{try{return c.dataChannel&&c.dataChannel.bufferedAmount>64000}catch(e){return false}};
        if(isHost){for(const c of conns.values()){if(!c.open||(snap&&busy(c)))continue;try{c.send(m)}catch(e){}}}
        else if(host&&host.open)try{host.send(m)}catch(e){}},
      on:(t,f)=>{(L[t]=L[t]||[]).push(f);return()=>{L[t]=(L[t]||[]).filter(x=>x!==f)}},
      onPeers:f=>{P.push(f);setTimeout(()=>{try{f({peers:peers(),joined:[],left:[],updated:[]})}catch(e){}},0);return()=>{}},
      presence:async p=>{mine=Object.assign({},mine,p);if(isHost){sendRoster();fire([],[])}else if(host&&host.open){try{host.send({topic:'_pres',data:mine})}catch(e){}}},
      peers,connected:()=>!peer.disconnected,onConnection:()=>()=>{},
      leave:async()=>{dead=true;clearTimeout(timer);try{peer.destroy()}catch(e){}}};
    setTimeout(()=>{if(!peer.open&&!dead){reject(new Error('timeout'))}},15000);
  })}
  const room={join:mkRoom,emit:async()=>{},on:()=>()=>{},onPeers:()=>()=>{},connected:()=>true};
  window.claude={use:async n=>n==='room'&&window.Peer?room:null};
})();
