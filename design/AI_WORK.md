# AI 辅助开发记录

这里只保留可核实的工作步骤与产物。输入均为本题规则、原创实现或合成例子。

| 阶段 | 分工与结果 | 复核入口 |
| --- | --- | --- |
| 原型 | 主控独立编写一次交锋的矩形试验和离散反算，定位旧边界的 840 处偏差 | tests/grid.mjs 与 tests/oracle.mjs |
| 设计 | 主控先写方案。Gemini Neon 独立复议，指出同格抢位、初始步 0、击停输入和打断后手的风险 | final/engine.mjs 与 tests/core.mjs |
| 方案讨论 | 主控提出镜像逐拍采样，保留原裁判。Neon 给出站在三格外仍能防反、第 8 步同血量、失误未倒地等反例 | final/modes.mjs 与两幕回放 |
| 开发 | 主控用 Phaser 场景管理绘图与渲染，编写关节武生、戏台、三种玩法、独立起始工程、命令行测试和浏览器试玩 | art、starter、final、tests |
| 自测修订 | 主控在实际浏览器检查首屏、遮挡、冻结读数、右幕重试和回看。对比出招过早、过迟和正确时刻 | design/CHANGES.md 与 design/PLAYTEST.md |
| 独立代码复审 | Gemini Neon 分开审阅裁判与交互代码，提出卡顿跳步、走位冷却、指针残留和失焦时打开帮助等反例。主控按输入时序复现后修改，另核查初态和回看定位 | tests/core.mjs 的 clockChecks、dynamicEdges 与 tests/browser.mjs 的 match |

交付中不含账号信息、模型会话标识、个人文件或其他项目源码。

独立试玩由 GPT-6.3 Astra 在单独会话中完成，操作起始版、训练、实战、镜像两幕和回看。主控对终局计数、输入采样与双棍互击提示逐项复测，补入边界断言。详见 design/PLAYTEST.md。
