<p align="center">
  <a href="https://xiaozilee.github.io/breezebrook/"><img src="docs/brand/breezebrook.webp" width="152" height="152" alt="风起溪湾的蓝顶石塔、红瓦木屋和溪上小桥"></a>
</p>

<h1 align="center">风起溪湾 Breezebrook</h1>

<p align="center">画一条小路，过河搭桥，穿墙开门</p>

<p align="center">
  <a href="https://xiaozilee.github.io/breezebrook/"><img src="docs/brand/play.svg" width="132" height="42" alt="在线试玩"></a>&nbsp;&nbsp;
  <a href="https://github.com/XiaoziLee/breezebrook/archive/refs/heads/master.zip"><img src="docs/brand/download.svg" width="132" height="42" alt="下载 ZIP"></a>
</p>

<p align="center">手机和电脑都能玩，进度保存在本机</p>

<p align="center">
  <a href="https://xiaozilee.github.io/breezebrook/">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="docs/brand/hill-night.jpg">
      <img width="100%" src="docs/brand/hill-day.jpg" alt="风起溪湾实机全景，木桥连着集市，石阶通向山顶的塔群。点图在线试玩">
    </picture>
  </a>
</p>

<p align="center">
  <a href="#开始玩">选场景</a> · <a href="#三笔造一座桥和一道门">学造桥</a> · <a href="#效果展示">逛灯市</a> · <a href="#本地开发">开发</a> · <a href="#english">English</a>
</p>

点开[风起溪湾](https://xiaozilee.github.io/breezebrook/)，先看河岸的木桥，再顺着石阶找到山顶的蓝顶塔。这里的 **31 栋房屋和 16 座塔** 都能改。想从头开始？在[晴川原野](https://xiaozilee.github.io/breezebrook/#home)画出第一条河。

这是我和 AI 用 Three.js 做的网页建造沙盘，模仿了 Pounce Light 开发的[《林间小世界》（Tiny Glade）](https://store.steampowered.com/app/2198150/Tiny_Glade/?l=schinese)里的拖拽建造玩法。房屋、桥梁和草木都由浏览器在本地生成，无需登录或调用 AI 服务。

## 三笔造一座桥和一道门

跟着黄色圆点，看小路的尽头。拖到河中央时，岸边先伸出一段栈桥。再往前一点，路碰到对岸，桥面就拱起来了。

![浏览器建造实录，先画河，再拖小路过河，横画石墙开出拱门，最后把小路向右移动](docs/images/bridge-and-gate.webp)

打开[晴川原野](https://xiaozilee.github.io/breezebrook/#home)。如果草场上已有想保留的作品，先从左上角菜单选择 **保存场景文件**。再点 **新空地**，这一步只清空当前草场，影片里的山城会保留。

1. **水景**　从左往右，在草地中间横着画一条河。
2. **小路**　从河下方的草地往上拖，跨过水面后再往前留一段路，松手看木桥。
3. **围墙**　在对岸横着画一道墙，让小路穿过墙的中段，看看石拱门出现在哪里。

换回 **选取**，拖住桥头的土路就能移动整条路。在电脑上按住 `Shift` 可以画直线。[桥和门洞的位置是怎么算出来的？](#一条路如何变成一座桥)

<details>
<summary>打开示例存档，改一个坐标把桥变成栈桥</summary>

把下面的内容保存为纯文本文件 `bridge.json`，在游戏左上角菜单选择 **打开场景文件** 导入。

```json
{
  "version": 1,
  "preset": "empty",
  "view": { "x": 0, "z": 0, "h": 18, "az": -0.18, "alt": 0.82, "hour": 16 },
  "items": [
    { "id": 1, "kind": "water", "w": 3.6, "points": [[-12, 3], [12, 3]] },
    { "id": 2, "kind": "path", "w": 1.6, "style": 1, "points": [[0, 10], [0, -9]] },
    { "id": 3, "kind": "wall", "h": 3.2, "points": [[-7, -4], [7, -4]] }
  ]
}
```

每个点写成 `[x, z]`，单位是米。把第二笔小路的终点从 `[0, -9]` 改成 `[0, 3]`，保存后再次导入。路现在只伸到河中央，桥变成了栈桥，远处的墙也合拢了。点 **撤销** 可以对照两个版本。

</details>

## 把三栋房子接成一座院子

先拉出红顶主楼，再让左右两栋侧楼朝院心转一点。看左边的绿顶碰到红顶时，两片屋面怎样沿斜线接在一起。

![三翼院建造实录，先拉出主楼，再接上左侧绿顶和右侧红顶的两翼](docs/images/build-courtyard.webp)

打开[山城](https://xiaozilee.github.io/breezebrook/)点 **三翼院**，再切到 **背面**，从两个方向看接缝。图里的主楼是 0°，左翼是 61°，右翼是 −52°。拖动弧形手柄试试别的角度。

<details>
<summary><strong>这两段动图是怎么拍的？</strong></summary>

两段动图都来自浏览器实录。脚本操作了网页里的工具，录制时标出了拖动位置，剪辑时调整了播放速度。

</details>

## 效果展示

在[山城](https://xiaozilee.github.io/breezebrook/)点 **河岸**，找到正对喷泉的木桥。保持视角不动，点太阳，把时间拨到 **薄暮**。留意桥头点亮的灯和河里摇晃的倒影。

| 午后的桥头 | 入夜的桥头 |
| :---: | :---: |
| ![午后的木桥、河岸长椅和广场喷泉](docs/images/market-afternoon.jpg) | ![同一视角下桥头的灯光、窗灯和水面倒影](docs/images/market-evening.jpg) |
| **石阶与拱门** | **坡上的三翼院** |
| ![红顶街铺和绿顶房屋之间的石阶通向拱门](docs/images/market-steps.jpg) | ![两翼斜接主楼，石阶顺坡弯向院门](docs/images/courtyard.jpg) |

[全镇俯瞰](docs/images/breezebrook.jpg) · [傍晚灯市](docs/brand/hill-night.jpg) · [从桥头看集市](docs/images/market-evening.jpg)

### 短片镜头 · 从河面飞到塔尖

| 河面倒影 | 石拱城门 | 塔尖夕照 |
| :---: | :---: | :---: |
| ![贴近水面的木桥与河岸倒影](docs/images/river.jpg) | ![穿过两盏灯之间的石拱门](docs/images/gate.jpg) | ![从蓝色塔尖望向夕阳下的河湾](docs/images/towers.jpg) |

短片《风起溪湾》的航拍镜头用单独编排的 Three.js 相机拍摄。打开[在线试玩](https://xiaozilee.github.io/breezebrook/)，就能在同一座山城里继续建造。按 `H` 或点眼睛图标隐藏界面，给自己的小镇取个景。

## 开始玩

用支持 WebGL 2 的浏览器打开任一场景。手机上单指建造，双指平移或缩放。各入口在同一个浏览器里分别保存进度。

| 直达场景 | 可以试试 |
| --- | --- |
| [风起溪湾](https://xiaozilee.github.io/breezebrook/) | 打开图里的山城，点 **灯市** 看全镇亮灯。 |
| [晴川原野](https://xiaozilee.github.io/breezebrook/#home) | 找一片开阔草地，跟着[三笔教程](#三笔造一座桥和一道门)从头造桥。 |
| [溪桥试建](https://xiaozilee.github.io/breezebrook/#bridge) | 从桥头看木板和栏杆，挪动小路，看看桥怎么变。 |
| [溪湾镇](https://xiaozilee.github.io/breezebrook/#town) | 给临河的房屋加一层，把 **立面** 换成 **街铺**。 |
| [溪湾山城](https://xiaozilee.github.io/breezebrook/#hills) | 用 **地形 → 台地** 抬高草地，再用 **小路 → 石阶** 从坡脚铺到坡顶。 |

**离线玩**　[下载 ZIP](https://github.com/XiaoziLee/breezebrook/archive/refs/heads/master.zip)，解压后用浏览器打开根目录的 `index.html`。程序和场景都在这个文件里，单独复制它就够了。

## 操作与存档

电脑用左键拖出地基，手机选好工具后单指拖动。选中房子，向上拖屋顶箭头就能加层。

<details>
<summary><strong>查看快捷键和触屏手势</strong></summary>

| 想做什么 | 鼠标和键盘 | 触屏 |
| --- | --- | --- |
| 盖房屋、建圆塔 | 左键拖出房屋占地，或从塔心往外拖 | 选工具后单指拖动 |
| 给房屋加层 | 选中房屋，向上拖屋顶箭头 | 点选房屋，上拉同一个箭头 |
| 转动视角 | 在「选取」模式下左键拖动空地 | 在「选取」模式下单指拖动空地 |
| 移动视角 | 右键拖动，或按住空格拖动 | 双指同向滑动 |
| 拉近或拉远 | 滚轮 | 双指张开或合拢 |
| 撤销、重做 | `Ctrl` / `⌘` + `Z`，重做时加 `Shift` | 点顶部的左右弯箭头 |

</details>

- **装修**　选中房屋后点 **细节**，可以换门窗颜色、挂花箱或给外墙添上爬藤。按 `R` 旋转 45°，也可以直接输入角度。
- **取景**　点太阳调到清晨、夕照或薄暮。按 `H` 或点眼睛图标隐藏界面，轻点空地恢复。密集塔群附近如果卡顿，可以在太阳面板里暂停动效。
- **保存**　游戏会尝试把进度存进当前浏览器。换设备或清理浏览器数据前，先用 **保存场景文件** 导出 JSON，再在新设备上用 **打开场景文件** 导入。要恢复片中的布局，回到[风起溪湾](https://xiaozilee.github.io/breezebrook/)，从左上角菜单选择 **恢复影片山城**。

## 一条路如何变成一座桥

[三笔教程](#三笔造一座桥和一道门)里的存档只有水、路、墙三个物件。桥的跨度和门洞的位置都可以从这三笔算出来。

1. [编辑器](src/scene.js)把拖动采样点投到地面上。[路径计算](src/layout.js)保留转弯，去掉多余采样点，再用平滑曲线连接控制点。
2. [桥梁生成](src/bridge.js)沿路寻找进入和离开水面的区间。两端都接岸时，中间的桥面隆起。若终点还在水中，就为伸入水面的那一端铺栈桥。木板和栏杆跟随每一段路的方向。
3. [墙体规划](src/layout.js)沿墙寻找被道路覆盖的区间。[砌墙代码](src/wall.js)根据开口宽度和墙高排布拱石。墙太矮或路太靠近墙端时，会直接让出缺口。

<details>
<summary><strong>继续读代码，看看屋顶、台阶和随风摆动的草木</strong></summary>

| 从哪里读代码 | 可以追踪的问题 |
| --- | --- |
| [地形](src/terrain.js) · [石阶](src/stairs.js) | 弯路爬坡时，台阶的两侧怎样贴住地面？ |
| [建筑连接](src/joins.js) · [屋面](src/roof-space.js) · [塔尖](src/spire.js) | 两翼斜接或多座塔相叠时，哪些瓦片应当保留？ |
| [风场](src/wind.js) · [植被](src/garden.js) | 同一阵风经过草叶、树冠和旗帜，为什么摆幅各不相同？ |
| [场景更新](src/world.js) · [山城存档](src/风起溪湾.json) | 修改一栋房子时，哪些模型可以继续复用？ |

</details>

## 本地开发

在仓库根目录使用 Node.js 24 或更高版本和 npm。

```sh
npm ci
npm run build
npm test
```

修改 [src/app.html](src/app.html)、[src/style.css](src/style.css) 和 `src/` 下的 JavaScript 模块。[构建脚本](build.mjs)会重新生成根目录的 `index.html`，直接编辑它的改动会在下次构建时被覆盖。

测试覆盖道路与围墙相交、斜接屋顶、密集塔群、台阶与地基。极端角度下，多座不同高度的建筑重叠时仍可能出现局部接缝。

<details>
<summary><strong>更新 GitHub Pages 试玩版</strong></summary>

本站通过 GitHub Pages 发布。`master` 保存源码和构建结果，[`gh-pages`](https://github.com/XiaoziLee/breezebrook/tree/gh-pages) 只放 `index.html` 和 `.nojekyll`。更新试玩版时，将构建并测试过的 `index.html` 同步到 `gh-pages` 根目录即可。

</details>

## English

**Breezebrook** is a small town builder made with AI and Three.js, inspired by [Tiny Glade](https://store.steampowered.com/app/2198150/Tiny_Glade/) by Pounce Light. It runs locally in a WebGL 2 browser, even offline. [Watch a path turn into a bridge](#三笔造一座桥和一道门) or [see how the courtyard fits together](#把三栋房子接成一座院子).

[Explore the hill town](https://xiaozilee.github.io/breezebrook/) or [start building in the meadow](https://xiaozilee.github.io/breezebrook/#home) on a phone or computer. Each link has its own save in your browser. To play offline, [download the ZIP](https://github.com/XiaoziLee/breezebrook/archive/refs/heads/master.zip), extract it and open the top-level `index.html`. The interface is in Chinese.

Choose **新空地** (new clearing), draw a river with **水景** (water) and drag **小路** (path) from bank to bank. Draw a **围墙** (wall) across the path on the far bank. Switch to **选取** (select) and move the path to see the bridge and arch move with it.

Use **保存场景文件** (export) and **打开场景文件** (import) in the top-left menu to move a save between devices.

---

本项目与原作团队无隶属关系。渲染使用 [Three.js](https://threejs.org/)，其许可见 [THREE-LICENSE.txt](THREE-LICENSE.txt)。

<p align="center">想从林间小镇搬到海边？去看看 <a href="https://github.com/XiaoziLee/Cityloom">城屿 · Cityloom</a></p>
