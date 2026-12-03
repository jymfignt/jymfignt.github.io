---
title: 正在学习
---

# 正在学习

这里记录正在探索的技术问题，也收录过去自学时留下的练习。下面的学习方向从 [repository1](https://github.com/jymfignt/repository1) 里的公开材料整理而来。

## 学习方向

### Git 分支与提交历史

从 merge、rebase 和 cherry-pick 入手，观察同一组提交经过不同操作后，提交图会怎么变化。练习时也可以对照 `reset` 和 `revert`，看看它们如何影响本地历史和团队共享的分支。

[查看 Git 分支练习与日常速查](https://github.com/jymfignt/repository1/tree/main/LearnGit-main)

### 多人游戏的状态同步

用多人贪吃蛇练习拆分客户端输入和服务器状态更新。规划里由客户端发送方向，服务器按固定时间步推进坐标。可以继续观察玩家同时加入、断线和发生碰撞时，客户端看到的状态是否一致。

[查看多人贪吃蛇开发计划](https://github.com/jymfignt/repository1/blob/main/multiplayer_online_snake/planner.md)

### Vue 与 TypeScript 的交互状态

用分支剧情原型练习状态设计。重点是剧情节点、角色属性和选择历史如何组织，以及存档、恢复和撤销时需要还原哪些状态。

[查看理想工作模拟器](https://github.com/jymfignt/repository1/tree/main/game_starting-2D--main)

## 其他自学练习

- [C++ 迷宫游戏](https://github.com/jymfignt/repository1/tree/main/Cplus_game-main)记录了屏幕坐标与迷宫坐标的映射、移动边界和路径显示遇到的问题。
- [PDF 图片图库生成器](https://github.com/jymfignt/repository1/tree/main/pdfAbstractImages-main)练习用 Poppler 批量提取 PDF 中的图片，再生成可在 Obsidian 中浏览的 Markdown 索引。
