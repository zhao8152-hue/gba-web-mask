# 开发与测试

开发环境使用 Node.js 20 或更高版本。原生组件的构建和测试只使用 Node 内置模块。

## 本地运行

在仓库根目录运行 `node scripts/serve.mjs`，打开 [掌机演示](http://127.0.0.1:8996/) 或 [浏览器测试](http://127.0.0.1:8996/tests/browser.html)。演示页中 L / R 切换场景，SELECT 切换模拟电量，START 打开按键测试。

## 源码结构

| 文件 | 职责 |
| --- | --- |
| [mask.html](../src/mask.html)、[index.css](../src/index.css) | 机壳、屏幕、按键、插槽与设置面板 |
| [board.js](../src/board.js) | 电路板示意图、走线和元件布局 |
| [input.js](../src/input.js)、[click.js](../src/click.js) | 键盘、指针、触控与按键声 |
| [mask.js](../src/mask.js) | 自定义元素、生命周期、状态和事件 |
| [App.tsx](../src/App.tsx) | React 适配器 |
| [demo/](../demo/) | 场景和按键演示 |

## 构建与验证

```sh
node scripts/build.mjs
node scripts/build.mjs --check
node tests/board.cjs
node --test tests/inputs.cjs
```

[构建脚本](../scripts/build.mjs) 将模板、样式和脚本打包为 [gba-mask.js](../gba-mask.js)。修改组件时，将源码和生成的脚本一起提交。`--check` 只校验文件是否一致。使用 `node scripts/build.mjs --site` 将演示页和原生示例输出到 `dist/`。

电路板测试检查元件间距和走线。输入测试覆盖按键映射、设置校验、重复注册及场景绘制。浏览器测试检查屏幕插槽、多实例焦点、按键行程、暂停恢复和不同屏幕尺寸下的布局。

修改 React 适配器或 [类型声明](../gba-mask.d.ts) 时，先执行 `npm install`，再运行 `npm run typecheck`。
