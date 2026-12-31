# 更新日志

## 2026-12-31

- 提供 `<gba-mask>` 自定义元素、单文件脚本、TypeScript 类型和 React 适配器。
- 支持自定义工具栏按钮、帮助内容和放大模式下的按键文字。游戏可通过 `external-audio` 接管音频。
- 修复 START 和 SELECT 按压时机身印字变形的问题。

### React 项目迁移

入口仍为 [src/App.tsx](../src/App.tsx)。将游戏画面作为子元素传入，移除入口文件中对 `src/index.css` 的全局导入。组件样式由 `gba-mask.js` 加载到 Shadow DOM 中。

[React 接入示例](../examples/ReactDemo.tsx)
