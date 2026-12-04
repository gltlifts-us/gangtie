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
