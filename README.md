# Clash Atlas · 九角色互动图鉴

解压整个 ZIP，使用近期版本的 Edge 或 Chrome 打开根目录的 `index.html`。所有图像、字体和交互数据均可离线使用。浏览器需要支持 JavaScript 和 DecompressionStream。

## 浏览

- **Home** 点击头像、分页圆点或方向按钮选人。也可以按左右方向键。中央人物从下方进场，两侧头像逐级虚化。悬停中央人物可查看光环旋转。点击人物进入介绍页。
- **Introduction** 角色按原稿时间轴待机。点击 View Details 查看战术卡，点击画廊图打开作品，再选 Inside the artwork 查看细节、构图或光影。按 Esc 关闭弹窗。
- **Weapon** 在介绍页点击 Weapon 进入武器图鉴。移动指针观察玻璃反光，点击武器或 Upgrade 升级，查看六轴评分变化。Replay 重播，Reset 复位，Esc 关闭。评分为设计演示值。暂停动画或开启系统减少动态效果时直接展示升级结果。
- **World** 从地图选择地点。角色页上用 1、2、3 触发三个姿态，用左右方向键切换地点。进入 Explore region 并打开地点故事即可收集印章。印章在本次网页会话中有效，刷新后恢复初始状态。
- **Stone** 按照原型连线进入魂石典藏志、起源、三段觉醒、搭档战术和共鸣星图。
- **Community** 在 Fan art 和 Battle guides 间切换。原画与战术卡按各自的原型连线打开。

全站以 1440 × 810（16:9）为设计基准，桌面导航栏在该尺寸下高 54 像素。各栏目背景延伸至浏览器边缘，人物和文字保持比例，地图标记随地形定位。非 16:9 窗口下全景背景会有少量裁切。战术卡与单张作品的小弹窗保留原有大小。原型页沿用单行导航，手机建议横屏查看。Home 左上角开关控制网页动画，系统偏好减少动态效果时默认暂停。

## 代码与资源

| 文件 | 用途 |
| --- | --- |
| index.html | 网页入口，保持相对路径 |
| app.js、heroes.js、motion.js、style.css | Home 的选人、角色数据、光环和入场动画，以及公共样式 |
| armory-data.js、armory.js、glass.css、assets/armory/ | 九种武器的原型状态、升级动效、图鉴布局和 Home 控件素材 |
| prototype.js、prototype.css | 其余四个栏目的分层绘制、控件、键盘、拖动、弹窗和路由 |
| timelines.js | 以 Figma 图层编号索引的待机和魂石动画关键帧，时间单位为秒 |
| figma-data.js | 页面路由、组件与数据文件的索引 |
| scenes/ | 按需加载的公共数据、四个栏目、画廊与作品解析数据 |
| assets/figma/ | 原型图像与小尺寸卡片专用的 thumbs 缩略图 |
| assets/fonts/、assets/rings/ | 首页字体与悬停光环 |

交给 Copilot 时保留全部目录结构。路由表可直接在 figma-data.js 中查看。在项目目录用 Node.js 执行以下示例可读取角色介绍数据与共用图层。

```js
const data = {}
for (const name of ['common','intro']) {
  const source = require('node:fs').readFileSync('scenes/'+name+'.js','utf8')
  const encoded = source.split('"')[3]
  const part = JSON.parse(require('node:zlib').gunzipSync(Buffer.from(encoded,'base64')))
  for (const key in part) Object.assign(data[key] ??= {}, part[key])
}
console.log(Object.keys(data.views))
```

`views` 按 Figma 编号保存画框，`c` 是子图层，`r` 是交互，`v` 对应 visuals，`a` 是变换矩阵。可选的 `placement` 矩阵将整组内容和点击区域一起适配到 16:9 画框，保留动画坐标和时长。排版文字使用矢量轮廓，单改辅助阅读标签不会改变显示字形。设计稿中的智能动画在浏览器中用同名图层和关键帧模拟。

## 发布

如需使用 GitHub Pages，将解压后的文件放到所选发布目录，确保 index.html 和 assets 同级。公开发布前请确认图像、角色与标志的使用权限。字体授权文件保存在 assets/fonts。
