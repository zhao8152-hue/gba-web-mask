# GBA Web Mask API

[快速开始](../README.md) · [TypeScript 类型](../gba-mask.d.ts) · [最小示例](../examples/starter.html) · [React 示例](../examples/ReactDemo.tsx)

加载 `gba-mask.js` 后，通过 `document.querySelector('gba-mask')` 获取组件实例。以下示例用 `device` 表示该实例。

## 属性

| HTML 属性 | 功能 |
| --- | --- |
| `page` | 铺满页面，显示背景、工具栏和按键提示 |
| `bare` | 仅显示掌机，背景透明 |
| `storage-key` | 指定 localStorage 键。首次连接时读取，省略时仅在内存中保存 |
| `no-keyboard` | 关闭组件的键盘映射和快捷键 |
| `swipe` | 将屏幕上的滑动转换为方向输入 |
| `external-audio` | 关闭内置点击音并隐藏音量条，保留静音按钮供游戏同步声音状态 |

## 屏幕与插槽

`device.screen` 返回屏幕里的元素。组件优先使用 `slot="screen"`，其次是未命名子元素，最后是内置的 480 × 320 画布。画面会铺满 3∶2 屏幕，其他比例的内容可由游戏在容器内居中显示。

| 插槽 | 内容 |
| --- | --- |
| `screen` | 单个画布或游戏根元素 |
| `brand`、`tools`、`actions` | 页眉品牌、工具区、工具栏附加按钮 |
| `badge`、`model` | 机身铭牌和屏幕下方的型号文字 |
| `hints` | 页脚操作提示 |
| `settings` | 外观面板中的游戏选项，数据由游戏保存 |
| `keymap`、`help` | 帮助面板中的按键表和补充说明 |
| `overlays` | 游戏自己的对话框，可在全屏时打开 |
| `mini-start`、`mini-select` | 触屏放大模式下的按钮文字 |

紧凑布局下，可在宿主元素设置 `--gba-brand-display: none` 为工具栏留出空间。

## 输入

| 键盘 | 按键值或功能 |
| --- | --- |
| 方向键或 WASD | `up`、`down`、`left`、`right` |
| Z 或 Enter | `a` |
| X 或 Esc | `b` |
| Q / E | `l` / `r` |
| 空格 | `start` |
| I 或右 Shift | `select` |
| V / M / H | 外观、静音、帮助 |
| G / F | 放大屏幕、全屏 |

多台掌机共存时，第一台默认接收键盘输入。点击或聚焦另一台即可切换。十字键支持按住滑动换向，也可以同时按住动作键。

```js
device.addEventListener('gba-input', ({detail}) => {
  const {key, down, source, pressed} = detail
  console.log(key, down, source, pressed)
})
```

- `device.pressed` 返回所有按住的键，`device.isDown('a')` 查询单个按键。
- `device.setInput('pad:0', 'a')` 模拟按下，`device.setInput('pad:0', null)` 松开。同一来源同时对应一个动作，每个独立按键使用不同的来源标识。
- `device.releaseAll()` 释放所有输入并清除方向指示。
- `device.indicate('left')` 只改变十字键显示，适合回放或自动操作。`device.indicate(null)` 清除指示。

## 事件与暂停

| 事件 | `event.detail` | 触发条件 |
| --- | --- | --- |
| `gba-input` | `{key, down, source, pressed}` | 同一动作首次按下或最后松开。多个来源同时按住时，只释放其中一个不会触发松开 |
| `gba-settings` | 完整设置对象 | 修改设置 |
| `gba-pause` | `{reason}` | 进入暂停状态 |
| `gba-resume` | `{reason}` | 最后一个暂停原因解除 |
| `gba-zoom` | `{zoomed}` | 调用屏幕缩放操作 |

内置对话框、页面隐藏、窗口失焦和电源状态都可能让组件暂停。游戏循环应同时检查 `device.suspended` 和游戏自身的暂停标记。收到 `gba-resume` 时重置帧计时基准，避免把暂停期间的时间算进下一帧。

## 设置与显示

`device.settings` 返回当前设置。用 `configure()` 更新指定字段。

```js
device.configure({skin: 'ice', glass: 78, frost: 25, display: 'lcd'})
device.notify('第一关', 1500)
```

| 字段 | 可选值 | 默认值 |
| --- | --- | --- |
| `skin` | `purple`、`clear`、`ice`、`pearl`、`black` | `purple` |
| `glass`、`frost` | 透光度、磨砂度，各为 0–100 | 68、22 |
| `display` | `lcd` 或 `hd` | `lcd` |
| `motion` | 布尔值 | `true` |
| `volume` | 按键音量，0–100 | 68 |
| `muted` | 布尔值 | `false` |

- `openSettings()` 和 `openHelp()` 打开内置面板。
- `setZoom(true)` 放大屏幕，`setZoom(false)` 返回机身视图。`zoomed` 表示当前状态。
- `notify(text, ms)` 在屏幕下方显示提示，默认持续 2 秒。
- `setBattery(percent)` 设置模拟电量，范围为 0–100。`battery` 返回当前电量。零电量只改变指示灯颜色。
- `setPower('warning')` 暂停并提示低电量，`setPower('off')` 模拟熄屏，`setPower('on')` 解除电源引起的暂停。

使用独立混音器时，设置 `external-audio` 并在 `gba-settings` 事件中读取 `detail.muted`。游戏端改变静音状态后，通过 `device.configure({muted: true})` 或 `device.configure({muted: false})` 同步按钮。

## React

[React 适配器](../src/App.tsx) 接受 `page`、`bare`、`swipe`、`noKeyboard` 和 `storageKey` 等属性。用 `onInput`、`onSettings` 和 `onSuspendedChange` 分别接收按键数据、完整设置和暂停状态。传入 `ref` 可访问底层组件实例。
