# Task Timeline Planner - Web Version

## 项目概述

这是一个任务时间线规划器的 Web 版本，从原有的 Python 桌面应用（CustomTkinter）转换而来，支持手机、iPad、Mac 远程访问。

**原项目位置**: `/Users/chuxuanfu/task-timeline-planner/` (Python 桌面版)
**Web 版位置**: `/Users/chuxuanfu/tasks/` (本项目)

## 技术栈

| 组件 | 技术 |
|------|------|
| 后端 | Python Flask |
| 数据库 | SQLite (本地存储) |
| 前端 | HTML + CSS + JavaScript (原生) |
| 样式 | 响应式设计，支持移动端 |

## 文件结构

```
/Users/chuxuanfu/tasks/
├── app.py                  # Flask 后端服务器 (所有 API)
├── start_server.sh         # 启动脚本 (自动 kill 旧进程)
├── config.sh               # 端口配置 (PORT=5050)
├── requirements.txt        # Python 依赖 (flask, flask-cors)
├── README.md               # 使用说明
├── CONTEXT.md              # 本文件
├── data/
│   └── tasks.db            # SQLite 数据库
├── static/
│   ├── css/
│   │   └── style.css       # 响应式样式 (~21KB)
│   └── js/
│       └── app.js          # 前端逻辑 (~25KB)
├── templates/
│   └── index.html          # 主页面
└── venv/                   # Python 虚拟环境
```

## 功能特性

### 已实现 ✅
- [x] 任务 CRUD (创建、读取、更新、删除)
- [x] 多阶段任务支持 (每个任务可有多个 Phase)
- [x] 进度追踪 (任务级别 + 阶段级别)
- [x] 检查点 (Checkpoints) 和提醒 (Reminders)
- [x] 时间线可视化 (甘特图样式)
- [x] 缩放功能 (Zoom in/out)
- [x] 跳转到今天
- [x] 导入/导出 JSON (兼容桌面版格式)
- [x] 响应式设计 (手机/iPad/Mac)
- [x] 侧边栏任务列表
- [x] 优先级/紧急度筛选
- [x] 搜索功能

### 待实现 🔲
- [ ] 拖拽调整任务时间
- [ ] 深色模式
- [ ] 任务排序
- [ ] 数据自动备份
- [ ] 通知提醒

## API 端点

| 方法 | 端点 | 描述 |
|------|------|------|
| GET | `/api/tasks` | 获取所有任务 |
| POST | `/api/tasks` | 创建新任务 |
| PUT | `/api/tasks/<id>` | 更新任务 |
| DELETE | `/api/tasks/<id>` | 删除任务 |
| PUT | `/api/tasks/<id>/progress` | 更新进度 |
| PUT | `/api/checkpoints/<id>/toggle` | 切换检查点状态 |
| POST | `/api/import` | 导入 JSON 数据 |
| GET | `/api/export` | 导出所有数据 |

## 数据库表结构

```sql
-- 任务表
tasks (task_id, name, description, priority, urgency, 
       overall_progress, row_position, created_date, modified_date, progress_log)

-- 阶段表
phases (phase_id, task_id, phase_name, color, priority, urgency,
        start_date, start_time, end_date, end_time, progress, deadline)

-- 检查点表
checkpoints (checkpoint_id, phase_id, name, date, time, completed, notes, completed_date)

-- 提醒表
reminders (reminder_id, phase_id, name, date, time, triggered, notes, triggered_date)
```

## 启动方式

```bash
# 方式 1: 直接启动
cd /Users/chuxuanfu/tasks
./start_server.sh

# 方式 2: 通过全局管理器
webapps start task-timeline

# 方式 3: 后台运行
cd /Users/chuxuanfu/tasks && source venv/bin/activate
nohup python3 app.py > server.log 2>&1 &
```

## 访问地址

- **本地**: http://localhost:5050
- **局域网**: http://YOUR_MAC_IP:5050 (同一 WiFi 下的手机/iPad 可访问)

## 全局 Web Apps 管理器

位置: `/Users/chuxuanfu/local-web-apps.sh`

```bash
# 已注册的应用
APPS=(
    "task-timeline:5050:/Users/chuxuanfu/tasks:start_server.sh"
    "flashcard:8000:/Users/chuxuanfu/flashcard:start.sh"
)

# 常用命令
webapps status      # 查看所有应用状态
webapps start xxx   # 启动应用
webapps stop xxx    # 停止应用
webapps stop-all    # 停止所有
```

## Shell 别名 (在 ~/.zshrc)

```bash
alias webapps='/Users/chuxuanfu/local-web-apps.sh'
alias timeline-start='cd /Users/chuxuanfu/tasks && ./start_server.sh'
alias timeline-stop='/Users/chuxuanfu/local-web-apps.sh stop task-timeline'
```

## 端口分配

| 端口 | 应用 | 状态 |
|------|------|------|
| 5050 | Task Timeline Planner | ✅ |
| 8000 | Flashcard | ✅ |
| 5000 | (避免使用 - macOS AirPlay) | - |

## 开发备注

1. **启动脚本会自动 kill 旧进程** - 无需手动停止
2. **数据库自动创建** - 首次运行会初始化
3. **端口可配置** - 通过环境变量 `PORT=xxxx` 或修改 app.py
4. **独立部署** - 此文件夹可移动到任意位置运行

## 从桌面版导入数据

```bash
# 导入原有的 sample_project.json
curl -X POST http://localhost:5050/api/import \
  -H "Content-Type: application/json" \
  -d @/Users/chuxuanfu/task-timeline-planner/data/sample_project.json
```

## 上次会话进度

- ✅ 创建了完整的 Web 版本
- ✅ Flask 后端 + SQLite 数据库
- ✅ 响应式前端 UI
- ✅ 时间线可视化
- ✅ 启动脚本（自动 kill 旧进程）
- ✅ 全局 Web Apps 管理器
- ✅ 导入了 sample 数据测试通过

## 下一步可做

1. 添加拖拽功能调整任务时间
2. 实现深色模式
3. 添加键盘快捷键
4. PWA 支持（离线使用）
5. 数据自动备份

---
*最后更新: 2025-02-22*

## 2025-02-22 更新

### 新增功能
- ✅ **登录密码保护** - 默认密码 `timeline123`，在 `app.py` 中修改
- ✅ **登出按钮** - 右上角
- ✅ **侧边栏折叠** - logo 旁边的 ◀ 按钮可隐藏侧边栏
- ✅ **点击任务定位** - 点击左侧任务自动滚动到 timeline 对应位置
- ✅ **默认定位 Today** - 每次打开自动滚动到今天
- ✅ **Overall Progress 自动计算** - 所有 Phase 进度的平均值
- ✅ **Phase 重叠错开显示** - 时间重叠的 phase 会垂直排列
- ✅ **Priority 颜色** - 高红/中黄/低绿
- ✅ **删除 Urgency** - 只保留 Priority

### 密码修改方法
编辑 `/Users/chuxuanfu/tasks/app.py`:
```python
APP_PASSWORD = "timeline123"  # 修改这里
```
