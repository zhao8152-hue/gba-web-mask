# GBA Web Mask

给网页游戏加上一台可操作的横版掌机。把 Canvas、WebGL 画布或 HTML 内容放进屏幕，游戏就能通过同一个事件接收键盘、鼠标和触控输入。

[在线体验 · 贪吃蛇](https://zhao8152-hue.github.io/pocket-snake-play/) · [HTML 模板](./examples/starter.html) · [React 示例](./examples/ReactDemo.tsx) · [API 参考](./docs/api.md)

## 快速开始

将 [gba-mask.js](./gba-mask.js) 下载到 HTML 文件旁边。组件自带样式和图形，无需安装运行时依赖。下面的例子会在掌机屏幕上显示当前按住的按键。

```html
<!doctype html>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>body { margin: 0 }</style>

<gba-mask page></gba-mask>
<script src="./gba-mask.js"></script>
<script>
  const device = document.querySelector('gba-mask')
  const ctx = device.screen.getContext('2d')

  function draw(keys) {
    ctx.fillStyle = '#191634'
    ctx.fillRect(0, 0, 480, 320)
    ctx.fillStyle = '#91ffcf'
    ctx.font = 'bold 24px monospace'
    ctx.textAlign = 'center'
    ctx.fillText(keys.join(' + ').toUpperCase() || 'READY', 240, 168, 440)
  }

  draw([])
  device.addEventListener('gba-input', event => draw(event.detail.pressed))
</script>
```

## 接入已有游戏

把现有画布放入 `screen` 插槽，游戏继续使用自己的渲染循环。默认画布为 480 × 320，屏幕比例为 3∶2。

```html
<gba-mask bare>
  <canvas slot="screen" id="game" width="720" height="480"></canvas>
</gba-mask>
```

用 `page` 显示完整页面和工具栏，用 `bare` 将机身嵌入现有布局。下载仓库后打开 [index.html](./index.html)，可以试用五种机身配色、调节透光度与磨砂度，按 START 测试按键。

[TypeScript 类型](./gba-mask.d.ts) · [开发与测试](./docs/CONTRIBUTING.md) · [更新日志](./docs/CHANGELOG.md)

代码许可为 Apache-2.0。机身品牌标识归各自权利人所有。
