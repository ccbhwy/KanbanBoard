# Flux PDCA 周度看板

Flux 自動化評価PDCA 的周度进度看板：**当前任务**（Expansion Wave1 脚本作成 + 用例自动化筛选）与**历史归档**（266 件迁移任务）双视角，回归质量全史连续曲线。

## 快速开始（Windows）

1. 安装 [Node.js LTS](https://nodejs.org/zh-cn/download/)（20.19+ 或 22.12+，自带 npm）
2. 双击仓库根目录的 **`run.bat`**
   - 首次运行自动安装依赖（几分钟）
   - 自动启动并打开浏览器 → <http://127.0.0.1:5173/>
   - 关闭窗口即停止服务

手动运行（macOS / Linux / Windows 通用）：

```bash
cd WeeklyKanbanBoard
npm install    # 首次
npm run dev    # http://127.0.0.1:5173/
```

## 克隆到新电脑

```bash
git clone https://github.com/ccbhwy/KanbanBoard.git
cd KanbanBoard
```

然后双击 `run.bat` 即可。**无需其他配置**——纯前端应用，没有后端 / 数据库 / 环境变量；数据来自内置基线 + 浏览器 localStorage。

## 更新周报数据

页头「**更新 PDCA**」→ 拖入周报 Excel（或粘贴文本）→ 确认。数据保存在本机浏览器，可随时「恢复内置数据」。

根目录的 `BSDD…*.xlsx` 是真实周报文件，**有意不入库**（`.gitignore`）。换电脑后把新周报文件拖进对话框即可，不影响看板运行。

## 校验与构建

```bash
npm run check    # 类型检查 + 构建 + Lint（提交前跑一次）
npm run build    # 生产构建 → dist/
```

## 常见问题

| 现象 | 处理 |
| --- | --- |
| `npm install` 失败 / 超时（公司网络） | `npm config set registry https://registry.npmmirror.com` 后重跑 `run.bat` |
| 提示端口 5173 被占用 | 关闭已运行的看板实例后重试 |
| Node 版本报错 | 安装 LTS 20.19+ 或 22.12+ |
| 想跑解析校验脚本 | `scripts/test-wave1-parse.ts` 为本地脚本，有意不入库；执行方式见 `WeeklyKanbanBoard/RESTORE.md` 末尾 |

## 目录说明

| 目录 / 文件 | 说明 | 入库 |
| --- | --- | --- |
| `WeeklyKanbanBoard/` | 应用本体（React 19 + Vite 7） | ✅ |
| `samples/` | PDCA 解析测试样例 | ✅ |
| `pic/` | 文档截图 | ✅ |
| `scripts/` | 本地校验 / 调试脚本 | ❌（有意） |
| `BSDD…*.xlsx` | 真实周报数据 | ❌（有意） |
| `run.bat` | 一键启动脚本 | ✅ |

详细数据口径、解析规则与代码结构见 [WeeklyKanbanBoard/RESTORE.md](WeeklyKanbanBoard/RESTORE.md)。
