---
title: 正在学习
---

# 正在学习

## 近期学习

### Fortran 转 Python

沿着旧程序的数据读取、插值计算和结果写出逐段迁移。阅读 Fortran 实现时，重点记下数组下标、维度顺序和边界处理，再用小规模样例检查 Python 实现是否延续了这些约定。

### NetCDF 数据处理

练习读取网格变量和坐标，区分起报时间、预报时效与有效时间。写出文件后重新读回，核对经纬度、时间轴、单位和缺测标记。

### 预报结果的对照验证

以总云量为例，固定输入和预报时效，按时间与网格坐标对齐两套输出。先核对缺测位置，再统计有效格点上的最大误差和超差位置。若最终结果有偏差，就逐段对照中间结果，定位差异最早出现的环节。

[阅读数值迁移对照验证笔记](./fortran-python-validation)

### OSSU 计算机科学自学路线

最近 fork 了 OSSU 的 computer-science 课程路线，用它梳理编程、数学和计算机系统的学习顺序。

[我的 fork](https://github.com/jymfignt/computer-science) · [OSSU 上游课程](https://github.com/ossu/computer-science)

## 以往自学练习

这些练习来自 [repository1](https://github.com/jymfignt/repository1)。

### Git 分支与提交历史

从 merge、rebase 和 cherry-pick 入手，观察同一组提交经过不同操作后，提交图会怎么变化。练习时也可以对照 `reset` 和 `revert`，看看它们如何影响本地历史和团队共享的分支。

[查看 Git 分支练习与日常速查](https://github.com/jymfignt/repository1/tree/main/LearnGit-main)

### 多人游戏的状态同步

用多人贪吃蛇练习拆分客户端输入和服务器状态更新。规划里由客户端发送方向，服务器按固定时间步推进坐标。可以继续观察玩家同时加入、断线和发生碰撞时，客户端看到的状态是否一致。

[查看多人贪吃蛇开发计划](https://github.com/jymfignt/repository1/blob/main/multiplayer_online_snake/planner.md)

### Vue 与 TypeScript 的交互状态

用分支剧情原型练习状态设计。重点是剧情节点、角色属性和选择历史如何组织，以及存档、恢复和撤销时需要还原哪些状态。

[查看理想工作模拟器](https://github.com/jymfignt/repository1/tree/main/game_starting-2D--main)

### C++ 迷宫游戏

[C++ 迷宫游戏](https://github.com/jymfignt/repository1/tree/main/Cplus_game-main)记录了屏幕坐标与迷宫坐标的映射、移动边界和路径显示遇到的问题。
