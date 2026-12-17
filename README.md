<h1 align="center">Breezebrook · 风起溪湾</h1>

<p align="center"><em>Draw a path. Build a world.</em></p>

<p align="center">
  <a href="https://xiaozilee.github.io/breezebrook/"><strong>在线试玩 · Play now</strong></a>
  · <a href="https://github.com/XiaoziLee/breezebrook/archive/refs/heads/master.zip">下载 ZIP</a>
  · <a href="#三笔造一座桥和一道门">动手建造</a>
  · <a href="#一条路如何变成一座桥">实现原理</a>
  · <a href="#english">English</a>
</p>

**想架一座桥，先选「小路」。** 从岸边起笔，停在水里，路的尽头是一段栈桥。拖到对岸，木板就拱起一道弧线，连通两岸。让路再穿过一面石墙，墙上就会留出一道门。

我和 AI 用 Three.js 做了这个网页建造沙盘，模仿了 Pounce Light 开发的[《林间小世界》（Tiny Glade）](https://store.steampowered.com/app/2198150/Tiny_Glade/?l=schinese)里的拖拽建造玩法。房屋、桥梁和草木都由浏览器在本地生成，游玩时无需登录或调用 AI 服务。

## 开始玩

在手机或电脑上，用支持 WebGL 2 的浏览器[打开风起溪湾](https://xiaozilee.github.io/breezebrook/)。手机上用单指建造，双指平移或缩放。

第一次打开就是短片里的山城。点上方的 **河岸** 看桥，切到 **石阶** 沿路望向拱门，再依次点 **三翼院** 和 **背面** 看三栋房子的屋顶怎么接在一起。最后去 **灯市** 看窗灯亮起来。镇上的 31 栋房屋和 16 座塔都能继续改。

也可以直接从下面的地点开始。每个入口在同一浏览器里单独保存进度。

| 直达场景 | 可以试试 |
| --- | --- |
| [晴川原野](https://xiaozilee.github.io/breezebrook/#home) | 找一片开阔草地，跟着下面的教程从头造桥。 |
| [溪桥试建](https://xiaozilee.github.io/breezebrook/#bridge) | 从桥头看木板和栏杆，挪动小路，看看桥怎么变。 |
| [溪湾镇](https://xiaozilee.github.io/breezebrook/#town) | 在河边选一栋房子，给它加一层，再换个屋顶。 |
| [溪湾山城](https://xiaozilee.github.io/breezebrook/#hills) | 沿坡街铺一段石阶，把上下两层台地连起来。 |

**离线玩**　[下载 ZIP](https://github.com/XiaoziLee/breezebrook/archive/refs/heads/master.zip)，解压后用浏览器打开根目录的 `index.html`。程序和场景都在这个文件里，单独复制它就够了。

## 三笔造一座桥和一道门

打开[晴川原野](https://xiaozilee.github.io/breezebrook/#home)。如果草场上已有想保留的作品，先从左上角菜单选择 **保存场景文件**。再点 **新空地**，这一步只清空当前草场，影片里的山城会保留。

1. **水景**　从左往右，在草地中间横着画一条河。
2. **小路**　从河下方的草地往上拖，跨过水面后再往前留一段路，松手看木桥。
3. **围墙**　在对岸横着画一道墙，让小路穿过墙的中段，看看石拱门出现在哪里。

换回 **选取**，拖住路面，把整条小路向旁边挪一点。留意桥头和门洞，它们会一起跟着路移动。

想把桥头变成一条街？用 **房屋** 沿路拖出几块长短不同的地基。选中临街的一栋，把 **立面** 换成 **街铺**。用 **地形 → 台地** 抬高街道尽头的草地，再用 **小路 → 石阶** 从坡脚铺到坡顶。

<details>
<summary>直接试一份三笔存档，改一个坐标把木桥变成栈桥</summary>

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

## 操作与存档

| 想做什么 | 鼠标和键盘 | 触屏 |
| --- | --- | --- |
| 盖房屋、建圆塔 | 左键拖出房屋占地，或从塔心往外拖 | 选工具后单指拖动 |
| 给房屋加层 | 选中房屋，向上拖屋顶箭头 | 点选房屋，上拉同一个箭头 |
| 转动视角 | 在「选取」模式下左键拖动空地 | 在「选取」模式下单指拖动空地 |
| 移动视角 | 右键拖动，或按住空格拖动 | 双指同向滑动 |
| 拉近或拉远 | 滚轮 | 双指张开或合拢 |
| 撤销、重做 | `Ctrl` / `⌘` + `Z`，重做时加 `Shift` | 点顶部的左右弯箭头 |

- **装修**　选中房屋后点 **细节**，可以换门窗颜色、挂花箱或给外墙添上爬藤。按 `R` 旋转 45°，也可以直接输入角度。
- **取景**　点太阳调到清晨、夕照或薄暮。按 `H` 或点眼睛图标隐藏界面，轻点空地恢复。密集塔群附近如果卡顿，可以在太阳面板里暂停动效。
- **保存**　游戏会尝试把进度存进当前浏览器。换设备或清理浏览器数据前，先用 **保存场景文件** 导出 JSON，再在新设备上用 **打开场景文件** 导入。要恢复片中的布局，回到[风起溪湾](https://xiaozilee.github.io/breezebrook/)，从左上角菜单选择 **恢复影片山城**。

## 一条路如何变成一座桥

上面的存档只有水、路、墙三个物件。桥的跨度和门洞的位置都可以从这三笔算出来。

1. [编辑器](src/scene.js)把拖动采样点投到地面上。[路径计算](src/layout.js)保留转弯，去掉多余采样点，再用平滑曲线连接控制点。
2. [桥梁生成](src/bridge.js)沿路寻找进入和离开水面的区间。两端都接岸时，中间的桥面隆起。若终点还在水中，就为伸入水面的那一端铺栈桥。木板和栏杆跟随每一段路的方向。
3. [墙体规划](src/layout.js)沿墙寻找被道路覆盖的区间。[砌墙代码](src/wall.js)根据开口宽度和墙高排布拱石。墙太矮或路太靠近墙端时，会直接让出缺口。

| 从哪里读代码 | 可以追踪的问题 |
| --- | --- |
| [地形](src/terrain.js) · [石阶](src/stairs.js) | 弯路爬坡时，台阶的两侧怎样贴住地面？ |
| [建筑连接](src/joins.js) · [屋面](src/roof-space.js) · [塔尖](src/spire.js) | 两翼斜接或多座塔相叠时，哪些瓦片应当保留？ |
| [风场](src/wind.js) · [植被](src/garden.js) | 同一阵风经过草叶、树冠和旗帜，为什么摆幅各不相同？ |
| [场景更新](src/world.js) · [山城存档](src/风起溪湾.json) | 修改一栋房子时，哪些模型可以继续复用？ |

## 本地开发

在仓库根目录使用 Node.js 24 或更高版本和 npm。

```sh
npm ci
npm run build
npm test
```

修改 [src/app.html](src/app.html)、[src/style.css](src/style.css) 和 `src/` 下的 JavaScript 模块。[构建脚本](build.mjs)会重新生成根目录的 `index.html`，直接编辑它的改动会在下次构建时被覆盖。

测试覆盖道路与围墙相交、斜接屋顶、密集塔群、台阶与地基。极端角度下，多座不同高度的建筑重叠时仍可能出现局部接缝。

本站通过 GitHub Pages 发布。`master` 保存源码和构建结果，[`gh-pages`](https://github.com/XiaoziLee/breezebrook/tree/gh-pages) 只放 `index.html` 和 `.nojekyll`。更新试玩版时，将构建并测试过的 `index.html` 同步到 `gh-pages` 根目录即可。

## English

**Breezebrook** is a small town builder made with AI and Three.js, inspired by [Tiny Glade](https://store.steampowered.com/app/2198150/Tiny_Glade/) by Pounce Light. It runs locally in a WebGL 2 browser, even offline.

[Explore the hill town](https://xiaozilee.github.io/breezebrook/) or [start building in the meadow](https://xiaozilee.github.io/breezebrook/#home) on a phone or computer. Each link has its own save in your browser. To play offline, [download the ZIP](https://github.com/XiaoziLee/breezebrook/archive/refs/heads/master.zip), extract it and open the top-level `index.html`. The interface is in Chinese.

Choose **新空地** (new clearing), draw a river with **水景** (water) and drag **小路** (path) from bank to bank. Draw a **围墙** (wall) across the path on the far bank. Switch to **选取** (select) and move the path to see the bridge and arch move with it.

Use **保存场景文件** (export) and **打开场景文件** (import) in the top-left menu to move a save between devices.

---

本项目与原作团队无隶属关系。渲染使用 [Three.js](https://threejs.org/)，其许可见 [THREE-LICENSE.txt](THREE-LICENSE.txt)。
