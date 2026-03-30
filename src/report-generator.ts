/**
 * HTML 报告生成器
 * (完整实现见 Task 11)
 */

import { ReportParams } from './types.js';

/**
 * 生成 HTML 报告
 * TODO: 完整实现（Task 11）
 */
export function generateHTMLReport(params: ReportParams): string {
  const { deptStats, doctorStats, ghostOrders, thresholdDays, generatedAt } = params;

  const totalGhost = ghostOrders.length;
  const totalOrders = deptStats.reduce((sum, d) => sum + d.totalOrders, 0);
  const avgGhostRate = totalOrders > 0 ? ((totalGhost / totalOrders) * 100).toFixed(2) : '0.00';

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>幽灵医嘱检测报告</title>
  <script src="https://cdn.jsdelivr.net/npm/echarts@5.4.3/dist/echarts.min.js"></script>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; padding: 20px; background: #f5f5f5; }
    .container { max-width: 1200px; margin: 0 auto; }
    h1 { color: #333; margin-bottom: 20px; }
    .summary { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 15px; margin-bottom: 30px; }
    .card { background: white; border-radius: 8px; padding: 20px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
    .card-title { color: #666; font-size: 14px; margin-bottom: 8px; }
    .card-value { color: #333; font-size: 28px; font-weight: bold; }
    .card-value.danger { color: #e74c3c; }
    .card-value.warning { color: #f39c12; }
    .card-value.success { color: #27ae60; }
    table { width: 100%; border-collapse: collapse; background: white; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.1); margin-top: 20px; }
    th, td { padding: 12px 15px; text-align: left; border-bottom: 1px solid #eee; }
    th { background: #f8f9fa; color: #333; font-weight: 600; }
    tr:hover { background: #f8f9fa; }
    .ghost-rate { padding: 4px 8px; border-radius: 4px; font-weight: 500; }
    .ghost-rate.high { background: #ffeaea; color: #e74c3c; }
    .ghost-rate.medium { background: #fff4e6; color: #f39c12; }
    .ghost-rate.low { background: #e8f5e9; color: #27ae60; }
    .footer { text-align: center; color: #999; font-size: 12px; margin-top: 30px; padding: 20px; }
  </style>
</head>
<body>
  <div class="container">
    <h1>幽灵医嘱检测报告</h1>

    <div class="summary">
      <div class="card">
        <div class="card-title">总医嘱数</div>
        <div class="card-value">${totalOrders}</div>
      </div>
      <div class="card">
        <div class="card-title">幽灵医嘱数</div>
        <div class="card-value danger">${totalGhost}</div>
      </div>
      <div class="card">
        <div class="card-title">平均幽灵率</div>
        <div class="card-value warning">${avgGhostRate}%</div>
      </div>
      <div class="card">
        <div class="card-title">涉及科室数</div>
        <div class="card-value">${deptStats.length}</div>
      </div>
    </div>

    <h2 style="margin: 30px 0 15px; color: #333;">科室幽灵率排名</h2>
    <table>
      <thead>
        <tr>
          <th>排名</th>
          <th>科室</th>
          <th>总医嘱数</th>
          <th>幽灵医嘱数</th>
          <th>幽灵率</th>
        </tr>
      </thead>
      <tbody>
        ${deptStats.map((dept, i) => {
          const rateClass = dept.ghostRate > 8 ? 'high' : dept.ghostRate > 5 ? 'medium' : 'low';
          return `<tr>
            <td>${i + 1}</td>
            <td>${dept.deptName}</td>
            <td>${dept.totalOrders}</td>
            <td>${dept.ghostOrders}</td>
            <td><span class="ghost-rate ${rateClass}">${dept.ghostRate}%</span></td>
          </tr>`;
        }).join('')}
      </tbody>
    </table>

    <h2 style="margin: 30px 0 15px; color: #333;">医生幽灵率排名 Top 10</h2>
    <table>
      <thead>
        <tr>
          <th>排名</th>
          <th>医生</th>
          <th>科室</th>
          <th>总医嘱数</th>
          <th>幽灵医嘱数</th>
          <th>幽灵率</th>
        </tr>
      </thead>
      <tbody>
        ${doctorStats.slice(0, 10).map((doc, i) => {
          const rateClass = doc.ghostRate > 10 ? 'high' : doc.ghostRate > 5 ? 'medium' : 'low';
          const deptName = deptStats.find(d => d.deptId === doc.deptId)?.deptName || doc.deptId;
          return `<tr>
            <td>${i + 1}</td>
            <td>${doc.doctorName}</td>
            <td>${deptName}</td>
            <td>${doc.totalOrders}</td>
            <td>${doc.ghostOrders}</td>
            <td><span class="ghost-rate ${rateClass}">${doc.ghostRate}%</span></td>
          </tr>`;
        }).join('')}
      </tbody>
    </table>

    <h2 style="margin: 30px 0 15px; color: #333;">幽灵医嘱明细</h2>
    <table>
      <thead>
        <tr>
          <th>医嘱ID</th>
          <th>科室</th>
          <th>医生</th>
          <th>医嘱类型</th>
          <th>创建时间</th>
          <th>悬停天数</th>
        </tr>
      </thead>
      <tbody>
        ${ghostOrders.slice(0, 50).map(ghost => {
          const deptName = deptStats.find(d => d.deptId === ghost.deptId)?.deptName || ghost.deptId;
          const doctorName = doctorStats.find(d => d.doctorId === ghost.doctorId)?.doctorName || ghost.doctorId;
          return `<tr>
            <td>${ghost.orderId}</td>
            <td>${deptName}</td>
            <td>${doctorName}</td>
            <td>${ghost.orderType}</td>
            <td>${new Date(ghost.createTime).toLocaleDateString('zh-CN')}</td>
            <td><span class="ghost-rate high">${ghost.daysPending}天</span></td>
          </tr>`;
        }).join('')}
      </tbody>
    </table>

    <div class="footer">
      <p>生成时间: ${new Date(generatedAt).toLocaleString('zh-CN')}</p>
      <p>阈值: ${thresholdDays}天未执行的 pending 医嘱视为幽灵医嘱</p>
      <p>@医务科内部使用 数据仅供参考</p>
    </div>
  </div>
</body>
</html>`;
}
