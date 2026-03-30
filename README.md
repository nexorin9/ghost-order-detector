# 幽灵医嘱检测器

## 项目简介

幽灵医嘱检测器是一款用于自动识别医院信息系统中长期未执行医嘱（俗称"幽灵医嘱"）的工具。通过分析HIS医嘱数据和执行记录，按科室和医生维度统计幽灵率，生成直观的HTML可视化报告，帮助医务科优化工作流、减少医疗隐患。

## 功能特性

- **数据读取**：支持CSV格式的医嘱数据和执行记录
- **幽灵医嘱判定**：基于时间阈值自动识别长期未执行的医嘱
- **多维度统计**：按科室、医生、医嘱类型等维度聚合分析
- **可视化报告**：生成包含多种图表的HTML报告（柱状图、折线图、雷达图、饼图等）
- **CLI工具**：命令行操作，方便集成到现有工作流
- **JSON输出**：支持结构化JSON输出，便于其他系统对接

## 使用方法

### 安装

```bash
npm install
npm run build
```

### 命令行使用

```bash
# 默认参数
node dist/cli.js

# 指定数据和阈值
node dist/cli.js -i data/orders.csv -e data/executions.csv -d 7 -o report.html

# 输出JSON格式
node dist/cli.js -i data/orders.csv -e data/executions.csv --json

# 查看帮助
node dist/cli.js --help
```

### 命令行参数

| 参数 | 说明 | 默认值 |
|------|------|--------|
| -i, --input | 医嘱数据文件路径 | data/orders.csv |
| -e, --executions | 执行记录文件路径 | data/executions.csv |
| -d, --days | 幽灵医嘱判定天数阈值 | 7 |
| -o, --output | HTML报告输出路径 | ./report.html |
| --json | 输出JSON格式 | false |

## 数据格式

### orders.csv（医嘱数据）

| 字段 | 说明 |
|------|------|
| orderId | 医嘱唯一标识 |
| patientId | 患者ID |
| deptId | 科室ID |
| doctorId | 医生ID |
| orderType | 医嘱类型（药品/检查/护理/膳食） |
| createTime | 医嘱创建时间（YYYY-MM-DD HH:mm:ss） |
| status | 医嘱状态（pending/completed/cancelled） |
| expectedExecTime | 预计执行时间 |

### executions.csv（执行记录）

| 字段 | 说明 |
|------|------|
| executionId | 执行记录ID |
| orderId | 关联的医嘱ID |
| execTime | 执行时间 |
| execStatus | 执行状态 |
| execDept | 执行科室 |

## 输出报告解读

报告包含以下部分：
- **摘要区**：总医嘱数、幽灵医嘱数、平均幽灵率、涉及科室数
- **科室幽灵率排名**：各科室幽灵率水平对比
- **医生幽灵率排名**：各医生幽灵率水平对比
- **幽灵率趋势**：按时间统计的幽灵率变化趋势
- **科室雷达图**：多维度科室综合对比
- **医嘱类型分布**：各类型医嘱的幽灵率占比
- **幽灵医嘱明细**：可排序、可搜索的幽灵医嘱列表
- **Top10高亮**：悬停天数最长的10条幽灵医嘱

## 对接真实HIS数据

如需对接真实HIS系统数据，需要：
1. 将HIS数据导出为CSV格式（字段名需与上述格式一致）
2. 或修改 `src/data-loader.ts` 中的解析逻辑以适配实际数据格式

---

## 支持作者

如果您觉得这个项目对您有帮助，欢迎打赏支持！
Wechat:gdgdmp
![Buy Me a Coffee](buymeacoffee.png)

**Buy me a coffee (crypto)**

| 币种 | 地址 |
|------|------|
| BTC | `bc1qc0f5tv577z7yt59tw8sqaq3tey98xehy32frzd` |
| ETH / USDT | `0x3b7b6c47491e4778157f0756102f134d05070704` |
| SOL | `6Xuk373zc6x6XWcAAuqvbWW92zabJdCmN3CSwpsVM6sd` |
