/**
 * HTML 报告生成器
 * 组装所有图表和表格，生成完整的HTML报告页面
 */

import { ReportParams } from './types.js';
import { renderDeptChart } from './chart-dept.js';
import { renderDoctorChart } from './chart-doctor.js';
import { renderTrendChart } from './chart-trend.js';
import { renderGhostTable } from './table-ghost.js';
import { renderRadarChart, computeRadarData } from './chart-radar.js';
import { renderTop10Cards } from './card-top10.js';
import { renderTypePieChart } from './chart-type.js';
import { sortByGhostRate } from './aggregator.js';

/**
 * 生成幽灵率颜色类名
 */
function getRateClass(rate: number, highThreshold = 10, mediumThreshold = 5): string {
  if (rate > highThreshold) return 'high';
  if (rate > mediumThreshold) return 'medium';
  return 'low';
}

/**
 * 生成幽灵率颜色值
 */
function getRateColor(rate: number): string {
  if (rate > 10) return '#e74c3c';
  if (rate > 5) return '#f39c12';
  return '#27ae60';
}

/**
 * 生成 HTML 报告
 */
export function generateHTMLReport(params: ReportParams): string {
  const { deptStats, doctorStats, trendData, ghostOrders, thresholdDays, generatedAt } = params;

  const totalGhost = ghostOrders.length;
  const totalOrders = deptStats.reduce((sum, d) => sum + d.totalOrders, 0);
  const avgGhostRate = totalOrders > 0 ? ((totalGhost / totalOrders) * 100).toFixed(2) : '0.00';
  const avgRateValue = totalOrders > 0 ? (totalGhost / totalOrders) * 100 : 0;

  // 排序数据用于图表
  const sortedDeptStats = sortByGhostRate(deptStats);
  const sortedDoctorStats = sortByGhostRate(doctorStats);

  // 准备趋势图数据
  const trendChartHtml = trendData.length > 0 ? renderTrendChart(trendData) :
    '<div style="text-align: center; color: #999; padding: 40px; background: white; border-radius: 8px; margin: 20px 0;">暂无趋势数据</div>';

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>幽灵医嘱检测报告</title>
  <script src="https://cdn.jsdelivr.net/npm/echarts@5.4.3/dist/echarts.min.js"></script>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      padding: 20px;
      background: #f5f7fa;
      color: #333;
    }
    .container { max-width: 1400px; margin: 0 auto; }

    /* 页眉 */
    .header {
      background: linear-gradient(135deg, #2c3e50 0%, #3498db 100%);
      color: white;
      padding: 30px;
      border-radius: 12px;
      margin-bottom: 30px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.15);
    }
    .header h1 { font-size: 28px; margin-bottom: 8px; }
    .header .subtitle { opacity: 0.9; font-size: 14px; margin-bottom: 12px; }
    .header-meta {
      display: flex;
      gap: 24px;
      font-size: 13px;
      opacity: 0.85;
      flex-wrap: wrap;
    }
    .header-meta span { display: flex; align-items: center; gap: 6px; }

    /* 摘要区 KPI 卡片 */
    .summary {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 20px;
      margin-bottom: 30px;
    }
    .kpi-card {
      background: white;
      border-radius: 12px;
      padding: 24px;
      box-shadow: 0 2px 8px rgba(0,0,0,0.08);
      transition: transform 0.2s, box-shadow 0.2s;
    }
    .kpi-card:hover {
      transform: translateY(-2px);
      box-shadow: 0 4px 16px rgba(0,0,0,0.12);
    }
    .kpi-icon {
      width: 48px;
      height: 48px;
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 24px;
      margin-bottom: 16px;
    }
    .kpi-icon.orders { background: #e8f4fd; color: #3498db; }
    .kpi-icon.ghost { background: #fdeaea; color: #e74c3c; }
    .kpi-icon.rate { background: #fff4e6; color: #f39c12; }
    .kpi-icon.dept { background: #e8f5e9; color: #27ae60; }
    .kpi-label { color: #666; font-size: 14px; margin-bottom: 8px; }
    .kpi-value { font-size: 32px; font-weight: bold; color: #333; }
    .kpi-value.danger { color: #e74c3c; }
    .kpi-value.warning { color: #f39c12; }
    .kpi-value.success { color: #27ae60; }

    /* 阈值信息 */
    .threshold-info {
      background: #fff9e6;
      border: 1px solid #f39c12;
      border-radius: 8px;
      padding: 12px 20px;
      margin-bottom: 30px;
      display: flex;
      align-items: center;
      gap: 10px;
      font-size: 14px;
      color: #856404;
    }
    .threshold-info strong { color: #f39c12; }

    /* 区块标题 */
    .section-title {
      font-size: 20px;
      font-weight: 600;
      color: #2c3e50;
      margin: 40px 0 20px;
      padding-bottom: 10px;
      border-bottom: 2px solid #3498db;
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .section-title .icon { font-size: 24px; }

    /* 图表容器 */
    .chart-container {
      background: white;
      border-radius: 12px;
      padding: 24px;
      box-shadow: 0 2px 8px rgba(0,0,0,0.08);
      margin-bottom: 30px;
    }
    .chart-title {
      font-size: 16px;
      font-weight: 600;
      color: #333;
      margin-bottom: 16px;
      padding-bottom: 8px;
      border-bottom: 1px solid #eee;
    }

    /* 表格样式 */
    .table-wrapper {
      background: white;
      border-radius: 12px;
      box-shadow: 0 2px 8px rgba(0,0,0,0.08);
      overflow: hidden;
      margin-bottom: 30px;
    }
    table { width: 100%; border-collapse: collapse; }
    th, td { padding: 14px 16px; text-align: left; border-bottom: 1px solid #eee; }
    th {
      background: #f8f9fa;
      color: #333;
      font-weight: 600;
      font-size: 14px;
      position: sticky;
      top: 0;
    }
    tr:hover { background: #f8f9fa; }
    tr:last-child td { border-bottom: none; }

    /* 幽灵率标签 */
    .ghost-rate {
      display: inline-block;
      padding: 4px 10px;
      border-radius: 20px;
      font-weight: 500;
      font-size: 13px;
    }
    .ghost-rate.high { background: #fdeaea; color: #e74c3c; }
    .ghost-rate.medium { background: #fff4e6; color: #f39c12; }
    .ghost-rate.low { background: #e8f5e9; color: #27ae60; }

    /* 页脚 */
    .footer {
      text-align: center;
      color: #999;
      font-size: 13px;
      margin-top: 50px;
      padding: 30px;
      border-top: 1px solid #e0e0e0;
    }
    .footer .internal {
      background: #fff3cd;
      border: 1px solid #ffc107;
      border-radius: 8px;
      padding: 16px;
      margin-top: 16px;
      color: #856404;
      font-size: 14px;
      font-weight: 500;
    }
    .footer .hospital-info {
      margin-top: 12px;
      color: #aaa;
      font-size: 12px;
    }

    /* 打印按钮 */
    .print-btn {
      position: fixed;
      bottom: 30px;
      right: 30px;
      background: #3498db;
      color: white;
      border: none;
      padding: 12px 24px;
      border-radius: 30px;
      font-size: 14px;
      cursor: pointer;
      box-shadow: 0 4px 12px rgba(52, 152, 219, 0.4);
      transition: all 0.2s;
    }
    .print-btn:hover {
      background: #2980b9;
      transform: translateY(-2px);
      box-shadow: 0 6px 16px rgba(52, 152, 219, 0.5);
    }

    /* 响应式 */
    @media (max-width: 768px) {
      body { padding: 10px; }
      .header h1 { font-size: 22px; }
      .kpi-value { font-size: 24px; }
      .summary { grid-template-columns: repeat(2, 1fr); gap: 12px; }
    }

    /* 打印样式 */
    @media print {
      body { background: white; padding: 0; }
      .print-btn { display: none !important; }
      .chart-container, .table-wrapper, .kpi-card { box-shadow: none !important; border: 1px solid #ddd; page-break-inside: avoid; }
      .header { background: #2c3e50 !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      .header h1 { color: white !important; }
      .section-title { border-bottom-color: #333 !important; color: #333 !important; }
      .threshold-info { background: #f5f5f5 !important; border-color: #ccc !important; color: #333 !important; }
      .threshold-info strong { color: #333 !important; }
      .footer { border-top: 2px solid #2c3e50 !important; }
      .footer .internal { background: #f5f5f5 !important; border-color: #ccc !important; color: #333 !important; }
      @page { margin: 15mm; size: A4 landscape; }
      .kpi-card { break-inside: avoid; }
      .chart-container { break-inside: avoid; }
      .table-wrapper { break-inside: auto; }
    }
  </style>
</head>
<body>
  <div class="container">
    <!-- 页眉 -->
    <div class="header">
      <h1>🛡️ 幽灵医嘱检测报告</h1>
      <div class="subtitle">帮助医务科快速识别长期未执行的医嘱，优化工作流程</div>
      <div class="header-meta">
        <span>📅 生成时间：${new Date(generatedAt).toLocaleString('zh-CN')}</span>
        <span>⏱️ 判定阈值：幽灵医嘱 = 悬停 ≥ ${thresholdDays} 天</span>
        <span>🏥 涉及科室：${deptStats.length} 个</span>
      </div>
    </div>

    <!-- 摘要区 KPI 卡片 -->
    <div class="summary">
      <div class="kpi-card">
        <div class="kpi-icon orders">📋</div>
        <div class="kpi-label">总医嘱数</div>
        <div class="kpi-value">${totalOrders.toLocaleString()}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-icon ghost">👻</div>
        <div class="kpi-label">幽灵医嘱数</div>
        <div class="kpi-value danger">${totalGhost.toLocaleString()}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-icon rate">📊</div>
        <div class="kpi-label">平均幽灵率</div>
        <div class="kpi-value ${getRateClass(avgRateValue)}">${avgGhostRate}%</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-icon dept">🏥</div>
        <div class="kpi-label">涉及科室数</div>
        <div class="kpi-value">${deptStats.length}</div>
      </div>
    </div>

    <!-- 阈值信息 -->
    <div class="threshold-info">
      ⏱️ 判定阈值：<strong>${thresholdDays} 天</strong> 未执行的 pending 医嘱视为幽灵医嘱
    </div>

    <!-- 幽灵医嘱 Top10 高亮卡片 -->
    <div class="section-title">
      <span class="icon">🚨</span> 幽灵医嘱 Top10（悬停天数最长）
    </div>
    ${renderTop10Cards(ghostOrders, deptStats, doctorStats)}

    <!-- 科室幽灵率排名图表 -->
    <div class="section-title">
      <span class="icon">📈</span> 科室幽灵率排名
    </div>
    <div class="chart-container">
      <div class="chart-title">各科室幽灵率对比（降序排列）</div>
      ${renderDeptChart(sortedDeptStats)}
    </div>
    <div class="table-wrapper">
      <table>
        <thead>
          <tr>
            <th>排名</th>
            <th>科室</th>
            <th>总医嘱数</th>
            <th>幽灵医嘱数</th>
            <th>幽灵率</th>
            <th>风险等级</th>
          </tr>
        </thead>
        <tbody>
          ${sortedDeptStats.map((dept, i) => {
            const rateClass = getRateClass(dept.ghostRate);
            return `<tr>
              <td>${i + 1}</td>
              <td>${dept.deptName}</td>
              <td>${dept.totalOrders}</td>
              <td>${dept.ghostOrders}</td>
              <td><strong style="color: ${getRateColor(dept.ghostRate)}">${dept.ghostRate}%</strong></td>
              <td><span class="ghost-rate ${rateClass}">${rateClass === 'high' ? '高风险' : rateClass === 'medium' ? '中风险' : '低风险'}</span></td>
            </tr>`;
          }).join('')}
        </tbody>
      </table>
    </div>

    <!-- 科室幽灵率雷达图 -->
    <div class="section-title">
      <span class="icon">🎯</span> 科室多维度对比分析
    </div>
    <div class="chart-container">
      <div class="chart-title">各科室幽灵率、执行率、平均执行天数、医嘱总量、长期医嘱占比综合对比</div>
      ${renderRadarChart(computeRadarData(sortedDeptStats, ghostOrders, thresholdDays), thresholdDays)}
    </div>

    <!-- 医生幽灵率排名图表 -->
    <div class="section-title">
      <span class="icon">👨‍⚕️</span> 医生幽灵率排名
    </div>
    <div class="chart-container">
      <div class="chart-title">各医生幽灵率对比（降序排列，显示前 10 名）</div>
      ${renderDoctorChart(sortedDoctorStats.slice(0, 10), deptStats)}
    </div>

    <!-- 幽灵医嘱类型分布饼图 -->
    <div class="section-title">
      <span class="icon">🥧</span> 幽灵医嘱类型分布
    </div>
    <div class="chart-container">
      <div class="chart-title">各类型幽灵医嘱占比分析</div>
      ${renderTypePieChart(ghostOrders)}
    </div>

    <!-- 幽灵率趋势图表 -->
    <div class="section-title">
      <span class="icon">📉</span> 幽灵率趋势分析
    </div>
    <div class="chart-container">
      <div class="chart-title">各科室幽灵率随时间变化趋势</div>
      ${trendChartHtml}
    </div>

    <!-- 幽灵医嘱明细表格 -->
    <div class="section-title">
      <span class="icon">📋</span> 幽灵医嘱明细
    </div>
    <div class="table-wrapper">
      ${renderGhostTable(ghostOrders, deptStats, doctorStats)}
    </div>

    <!-- 页脚 -->
    <div class="footer">
      <div class="internal">
        ⚠️ @医务科内部使用 · 数据仅供参考 · 如有疑问请联系信息科
      </div>
      <div class="hospital-info">
        幽灵医嘱检测报告 · Ghost Order Detector · 医务科工作辅助工具
      </div>
    </div>
  </div>

  <!-- 打印按钮 -->
  <button class="print-btn" onclick="window.print()">🖨️ 打印报告</button>
</body>
</html>`;
}
