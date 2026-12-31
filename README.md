# GBA Web Mask

一个独立的横版网页掌机。复制 [gba-mask.js](./gba-mask.js) 就能给游戏装上外壳、液晶屏、按键和外观面板。组件使用原生 Web Components 和 Shadow DOM，运行时无需安装依赖。游戏自行管理自己的画面、规则、存档和音频。

- **体验外观**　下载项目后直接打开 [index.html](./index.html)。用 L / R 切换六个像素场景，SELECT 模拟电量，START 进入按键测试。点击屏幕返回。
- **开发新游戏**　从 [examples/starter.html](./examples/starter.html) 开始。方向键移动角色，A 换色，B 归位，START 暂停。把模板和 `gba-mask.js` 放在同一目录时，把脚本路径改为 `./gba-mask.js`。
- **React 项目**　参考 [examples/ReactDemo.tsx](./examples/ReactDemo.tsx) 和 [src/App.tsx](./src/App.tsx)。保留组件脚本、同名类型文件和适配器的相对路径。

## 最小接入

将以下页面和 `gba-mask.js` 放在一起。默认画布为 480 × 320，屏幕固定为 3∶2。手机竖屏时保持横版机身，旋转手机可以获得更大的按键。

```html
<!doctype html>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>body { margin: 0 }</style>
<gba-mask page storage-key="my-game.shell"></gba-mask>
<script src="./gba-mask.js"></script>
<script>
  const device = document.querySelector('gba-mask')
  const ctx = device.screen.getContext('2d')
  const draw = text => {
    ctx.fillStyle = '#1a1938'
    ctx.fillRect(0, 0, 480, 320)
    ctx.fillStyle = '#9fffd9'
    ctx.font = 'bold 26px monospace'
    ctx.textAlign = 'center'
    ctx.fillText(text, 240, 170)
  }
  draw('READY')
  device.addEventListener('gba-input', ({detail}) => {
    draw(detail.pressed.join(' + ').toUpperCase() || 'READY')
  })
</script>
```

已有画布时，直接把画布放进屏幕。WebGL、DOM 容器也可以使用同一个插槽。组件会将内容铺满屏幕，建议由游戏自行处理其他宽高比的留白。

```html
<gba-mask bare>
  <canvas slot="screen" width="720" height="480"></canvas>
  <span slot="badge">PIXEL</span>
  <span slot="model">ARCADE SYSTEM</span>
</gba-mask>
```

| 属性 | 用途 |
| --- | --- |
| `page` | 铺满页面，含背景、工具栏和按键提示 |
| `bare` | 嵌入现有布局，隐藏页眉和页脚，背景透明 |
| `storage-key` | 指定 localStorage 键，首次连接时读取设置。省略时仅在内存中保存 |
| `no-keyboard` | 关闭内置键盘映射与快捷键，适合游戏已有输入系统的情况 |
| `swipe` | 开启屏幕滑动换向。游戏自行处理屏幕触控时请省略 |

显示内容优先使用 `slot="screen"`，其次使用未命名的子元素，最后使用内置画布。每次只提供一个画面根元素。页眉可使用 `brand`、`tools`，页脚使用 `hints`，机身铭牌使用 `badge`、`model`。通过 `settings` 添加游戏选项，使用 `help` 自定义操作说明。工具栏以外的选项由游戏自己读写。

需要更多界面时，可把按钮放入 `actions`，将对话框放入 `overlays`，全屏下也能打开。使用 `keymap` 替换帮助中的按键表，`mini-start` 和 `mini-select` 可调整触屏放大模式下的按钮文字。紧凑布局下，宿主设置 `--gba-brand-display: none` 可为工具栏让出空间。

有独立混音器的游戏可设置 `external-audio` 属性，关闭组件内置的点击音和音量条。通过 `gba-settings` 读取 `muted`，调用 `configure({muted: true})` 同步静音状态。游戏的音量数据由游戏保存。

## 操作与事件

| 键盘 | 输入值或功能 |
| --- | --- |
| 方向键 / WASD | `up`、`down`、`left`、`right` |
| Z 或 Enter / X 或 Esc | `a` / `b` |
| Q / E | `l` / `r` |
| 空格 / I 或右 Shift | `start` / `select` |
| V / M / H | 外观、按键音、帮助 |
| G / F | 放大屏幕、全屏 |

十字键支持滑动换向，动作键支持同时按住。多台掌机共存时，默认由第一台接收键盘输入，点击或聚焦另一台即可切换。弹窗、文本编辑和组合快捷键有独立处理。

| 事件 | `event.detail` |
| --- | --- |
| `gba-input` | `{key, down, source, pressed}`。首次按下和最后松开时各发一次 |
| `gba-settings` | 修改后的完整设置。接入时可直接读取 `device.settings` |
| `gba-pause` / `gba-resume` | `{reason}`。弹窗、窗口失焦、页面隐藏及电源状态可叠加，最后一个原因解除后恢复 |
| `gba-zoom` | `{zoomed}` |

**游戏循环需要响应暂停。** 在更新逻辑中检查 `device.suspended || gamePaused`，恢复时重置时间基准。这样打开设置再关闭时，游戏自己暂停的对局仍会保持暂停。按键状态可通过 `device.isDown('a')` 或 `device.pressed` 查询。

```js
device.configure({
  skin: 'ice', glass: 78, frost: 25, display: 'lcd',
  motion: true, volume: 60, muted: false
})
device.notify('第一关', 1500)
device.setBattery(20)         // 0–100，电源灯从绿渐变到红
device.setPower('warning')    // 暂停并显示低电量提示
device.setPower('off')        // 模拟熄屏
device.setPower('on')         // 解除电源暂停
device.setInput('pad:0', 'a') // 可接外部手柄，每个物理按键使用唯一来源
device.setInput('pad:0', null)
device.indicate('left')       // 仅联动十字键，不触发输入
device.indicate(null)
```

电量和断电分别控制。游戏决定耗电和断电的时机，零电量本身不会中断游戏。按键音量只调节外壳的按键音。颜色可选 `purple`、`clear`、`ice`、`pearl`、`black`。透光度、磨砂度、音量范围均为 0–100，屏幕可选 `lcd` 或 `hd`。完整接口见 [gba-mask.d.ts](./gba-mask.d.ts)。

## 维护与验证

使用 Node.js 20 或更新版本。在仓库目录执行以下命令，原生组件的构建与测试仅使用 Node 内置模块。

```sh
node scripts/build.mjs
node scripts/build.mjs --check
node tests/board.cjs
node --test tests/inputs.cjs
node scripts/serve.mjs
```

访问 [本地演示](http://127.0.0.1:8996/) 和 [浏览器测试](http://127.0.0.1:8996/tests/browser.html)。浏览器测试覆盖输入隔离、暂停恢复、插槽替换、桌面和手机布局。使用 `node scripts/build.mjs --site` 生成静态演示目录 `dist/`。React 适配器可通过 `npm install` 后运行 `npm run typecheck` 检查。

| 路径 | 维护内容 |
| --- | --- |
| `src/mask.html`、`src/index.css` | SVG 壳体、膜片、键帽、屏幕和弹窗 |
| `src/board.js` | 按机身坐标绘制的示意 PCB，用于视觉展示 |
| `src/input.js`、`src/click.js` | 键盘、多点触控、按键音 |
| `src/mask.js` | 组件生命周期、设置、状态与事件 |
| `demo/` | 六套独立演示场景和按键测试画面 |
| `design/shell.svg` | 原始外壳轮廓设计稿 |

修改组件源码后请重新生成并提交 `gba-mask.js`。旧 React 页面使用者可继续导入 `src/App.tsx`，将原先写在组件内部的画面改为子元素。外壳样式已经内置，请移除旧入口对 `src/index.css` 的全局导入。

代码许可沿用 Apache-2.0。机身上的品牌标识归各自权利人所有，可以通过铭牌插槽替换。
