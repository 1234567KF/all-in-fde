# 来源说明

## 基本信息

| 项 | 内容 |
| --- | --- |
| 技能名 | `sunshower-harbor`（晴雨渔港 · Sunshower Harbor） |
| 版本 | 0.1.0（候选风格） |
| 性质 | 本机原创实现的设计系统技能；不是上游仓库的复制品 |
| 设计参考 | <https://github.com/loaff123/SunshowerHarbor>，commit `33729ef7067fcb479de89f5b4f53afc6061d8a6c` |
| 参考日期 | 2026-12-31 |
| 迁入维护仓库 | 2027-01-02 |
| 本机来源 | `deliverables/sunshower-harbor/skill/`（18 个文件，完整迁入） |

## 参考范围与原创部分

- 从参考项目的 28 张官方预览、`shots/index.html` 的 CSS 与 Three.js 的 `light.js` / `lighthouse.js` / `flowers.js` 中提取**数值倾向**：高调青绿主色、朱红点睛、深青墨线、三阶手绘光、宋体标题与无衬线正文的搭配。
- 技能内的 `assets/sunshower-tokens.json`（217 个变量）、`assets/sunshower.css`、`assets/sh-assets.js` 的 Canvas 渔港插画、`assets/sh-motion.js` 的天气循环、示例页与 PPTX 模块均为原创代码与原创重绘。
- **不包含**上游项目的截图、模型、贴图、字体文件或源代码。上游未发现 LICENSE；因此本技能只分发原创实现与数值 token，不随附上游素材。
- `references/provenance.md` 记录了证据等级（实测 / 转译 / 原创）与具体的色彩测量结果。

## 许可证

本技能的原创代码、文本与插画采用 MIT（© 2026 1234567KF），见 `LICENSE`，可随仓库分发并保留版权声明。上游项目的名称与预览仅作来源标注，不改变其原有权利。

## 跨技能关系

- `/hypit` 与 `/hypit-minimax`：作为候选风格被引用；默认仍是澄光，只有点名或题材明显契合才启用。
- `/pptx-crimson-formal`：Style G = Sunshower Harbor，模块位于 `pptx-crimson-formal/assets/sunshower-pptx.cjs`，示例位于 `examples/sunshower-demo.cjs`。

## 更新方式

维护源码只有 `.dsh/skills/sunshower-harbor/` 这一份；修改后运行 `python scripts/validate.py` 与 `node scripts/selftest.cjs`，并同步更新交付目录与压缩包（如仍需保留交付快照）。
