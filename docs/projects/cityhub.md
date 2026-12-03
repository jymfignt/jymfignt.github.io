# CityHub 本地生活服务平台

CityHub 是本地生活服务的学习项目，围绕模拟的优惠券秒杀场景，用 JMeter 观察缓存和订单链路在并发下的表现。

项目使用 Redis 缓存商铺信息。秒杀活动详情读取频繁、更新较少，增加了 Caffeine 进程内缓存，形成 Caffeine、Redis、数据库三层读取路径。项目还使用 RocketMQ 将订单处理从请求路径中拆出。

[查看项目源码](https://github.com/jymfignt/1) · [阅读缓存设计笔记](../posts/cityhub-cache)
