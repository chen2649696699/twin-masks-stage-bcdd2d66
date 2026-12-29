# 双面戏

**一道可离线复现的 Phaser 3.90.0 专家级横版格斗开发题。**

![月下水榭，两名面具武生正在候场](evidence/stage.png)

两位武生，三种招式，一座能换边复演的戏台。甲第 6 步出拳，乙第 4 步出棍，招式同在第 9 步生效。把距离从两格拉到三格，或者把防反提前一步，结果就会变。训练里能逐步看见差别，实战里得自己抓时机。

## 先玩一局

下载整个目录，在根目录运行以下命令。无需安装包依赖。

```sh
node serve.mjs
```

打开终端显示的「参考成品」地址。选择「拆招训练」先试两格互击，再点「末帧防反」。Q 快手，H 长棍，P 亮相，方向键左右移动。对战按 Esc 暂停、R 重试。镜像挑战先朝对手走一步，按空格跳过一拍。触控时使用画面下方的同名按钮。

![第九步，长棍换成亮相，乙在最后一个有效步接住快手](evidence/last-frame.png)

## 作为出题者

- [原始需求](REQUIREMENTS.md) 定义格位、时间、攻防规则及 R1 至 R6。
- [直接下载学员包](TwinMasks-Starter-1.0.zip) 或查看 [起始说明](STARTER.md) 与 [起始工程](starter/)。在根目录运行 `python3 -IB make_starter.py ../student` 可导出独立学员版。目标目录须在题包之外且尚不存在。只分发导出的目录即可。
- [参考实现](final/) 与起始工程共用本地引擎和舞台。学员版不包含最终角色、判定内核、电脑策略、考官脚本或参考回放。
- [复现环境](ENVIRONMENT.md) 列出实测版本、浏览器设置及离线启动方式。

## 作为验收人

在未修改的完整目录依次运行。最后一条只破坏临时副本，不修改本目录。

```sh
python3 -IB verify_sources.py
node verify.mjs --package
node verify.mjs
python3 -IB tests/mutations.py
```

完整验证包含输入、命中、打断、冻结、换位、不同帧率、回放、两条镜像路线和真实浏览器操作。命令失败退出码非零。使用 [试玩操作与百分制量表](AGENT_PLAY.md) 复核可读性与操作感受，结合 [逐项映射](TRACE.csv) 评分。程序不会自动替人评定主观体验。两张 PNG 供对照画面，逐张校验文件摘要。自动测试从输入重算四份数据证据，另在浏览器检查真实画布和交互，不要求不同操作系统的字体逐像素相同。

| 证据 | 读法 |
| --- | --- |
| [手算例](fixtures/exchanges.json) 与 [逐步结果](evidence/exchanges.json) | 从第 0 步到第 14 步，列名见 JSON 的 columns |
| [全格结果](evidence/grid.csv) | 每行给出格距、乙相对甲的方向、两招、相对步差、初始体力与判定。无命中记 −1。双倒计在互击内 |
| [整局记录](evidence/match.json) | 输入、体力、位置、姿态年龄、事件、冻结余量及胜负。30、60、120 Hz 三次逐步相等后保留一份 |
| [双侧挑战](evidence/mirror.json) | 每条路线各两次。side 为 1 表示甲在左，−1 表示甲在右 |
| [故障测试](tests/mutations.py) | 验证漏项、边界偏差、回放不符、未登记文件与许可缺失都能被定位 |

**判定与授权**　[设计修订](design/CHANGES.md) · [AI 开发轨迹](design/AI_WORK.md) · [试玩反馈](design/PLAYTEST.md) · [逐文件来源与摘要](SOURCES.csv) · [原创授权](LICENSES/Original.md) · [Phaser](LICENSES/Phaser.txt) · [EventEmitter3](LICENSES/EventEmitter3.txt)。

清单按原始字节计算。验证前请保持解压目录不变，将个人文件、截图和运行日志保存在目录外。
