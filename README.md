# 钢铁前线 · 海军版（独立联网版）

打开就能玩的网页即时战略游戏，不需要登录任何账号。

- 网址：https://gltlifts-us.github.io/gangtie/
- 联网：一个人点“开房间”，最多另外 2 个人输入房间号“加入”（手机直连，借用 PeerJS 公共牵线服务器）
- 存档：存在各自浏览器里

文件：index.html（游戏）、adapter.js（联网）、peerjs.min.js（联网库）、music/（背景音乐，OpenGameArt CC0/CC-BY）


## 群岛争霸（独立联网版）

- 网址：https://gltlifts-us.github.io/gangtie/qundao/
- 文件：qundao/index.html（游戏）、qundao/qnet.js（联网，改自 adapter.js）、qundao/peerjs.min.js、qundao/turn.js
- 联网：一人点“开房间”拿 4 位房间号，另一台输入房间号点“加入”（PeerJS 手机直连，连不上时走 Metered 中转）

## 城堡保卫战（三人联网塔防）

- 网址：https://gltlifts-us.github.io/gangtie/tafang/
- 文件：tafang/index.html（画面、操作、联网）、tafang/sim.js（游戏规则，房主运行）、tafang/qnet.js（联网，改自 qundao/qnet.js）；PeerJS、中转设置、音乐用上一层的 peerjs.min.js、turn.js、music/
- 玩法：3 张地图（15/20/25 波）+ 无尽模式，4 个难度，5 种塔各 4 级，10 种怪，2 个技能（火雨、援军）
- 联网：房主开房间拿 4 位房间号，另外 2 人输入加入；房主算游戏，客人每秒收 8 次画面；客人刷新页面会自动回到房间
