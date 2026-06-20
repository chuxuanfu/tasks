# Chuxuan Fu
# Task Timeline Planner - Web Version

一个美观的任务时间线规划器 Web 应用，支持手机、iPad、Mac 访问。

## 快速开始

```bash
cd /Users/chuxuanfu/tasks
./start_server.sh
```

访问: http://localhost:5050

## 登录密码

**默认密码**: `timeline123`

### 修改密码

编辑 `app.py` 文件，修改这一行：

```python
APP_PASSWORD = "timeline123"  # 改为你的密码
```

修改后重启服务器生效。

## 功能特性

- ✅ **响应式设计** - 手机/iPad/Mac 自适应
- ✅ **密码保护** - 登录后才能访问
- ✅ **任务管理** - 创建、编辑、删除任务
- ✅ **多阶段支持** - 每个任务可有多个 Phase
- ✅ **进度追踪** - 自动计算平均进度
- ✅ **重叠显示** - Phase 时间重叠时自动错开
- ✅ **优先级颜色** - 高(红)/中(黄)/低(绿)
- ✅ **时间线视图** - 甘特图样式展示
- ✅ **缩放功能** - 放大/缩小时间线
- ✅ **Today 定位** - 默认滚动到今天
- ✅ **侧边栏折叠** - 可隐藏任务列表
- ✅ **导入/导出** - JSON 格式

## 访问地址

| 设备 | 地址 |
|------|------|
| Mac 本地 | http://localhost:5050 |
| iPhone/iPad | http://YOUR_MAC_IP:5050 |

查看 Mac IP: `ipconfig getifaddr en0`

## 文件结构

```
/Users/chuxuanfu/tasks/
├── app.py              # Flask 服务器 (含密码设置)
├── start_server.sh     # 启动脚本
├── requirements.txt    # Python 依赖
├── data/
│   └── tasks.db        # SQLite 数据库
├── static/
│   ├── css/style.css
│   └── js/app.js
└── templates/
    ├── index.html      # 主页面
    └── login.html      # 登录页面
```

## 常用命令

```bash
# 启动服务器
./start_server.sh

# 或通过全局管理器
webapps start task-timeline
webapps stop task-timeline
webapps status

# 查看日志
tail -f server.log
```

## 快捷键

| 快捷键 | 功能 |
|--------|------|
| `Cmd/Ctrl + N` | 新建任务 |
| `Esc` | 关闭弹窗 |

## 端口配置

默认端口: `5050`

如需修改，编辑 `app.py` 最后的 `PORT` 变量，或设置环境变量：

```bash
PORT=8080 python3 app.py
```

## 数据备份

数据库位置: `data/tasks.db`

备份方法：
```bash
cp data/tasks.db data/tasks_backup_$(date +%Y%m%d).db
```

## 添加到 iPhone 主屏幕

1. Safari 打开 http://YOUR_MAC_IP:5050
2. 点击分享按钮
3. 选择「添加到主屏幕」

---
*Last updated: 2025-02-22*
