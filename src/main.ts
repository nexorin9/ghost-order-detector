/**
 * 主入口文件
 * 用于测试数据加载模块
 */

import { loadOrders, loadExecutions } from './data-loader.js';
import { detectGhostOrders } from './ghost-detector.js';
import { aggregateByDept, aggregateByDoctor, sortByGhostRate } from './aggregator.js';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

async function main() {
  const dataDir = join(__dirname, '..', 'data');
  const ordersPath = join(dataDir, 'orders.csv');
  const executionsPath = join(dataDir, 'executions.csv');

  console.log('=== 幽灵医嘱检测器 - 数据加载测试 ===\n');

  // 加载医嘱数据
  const orders = await loadOrders(ordersPath);
  console.log(`✓ 医嘱数据加载完成`);
  console.log(`  - 总医嘱数：${orders.length}`);

  // 加载执行记录
  const executions = await loadExecutions(executionsPath);
  console.log(`✓ 执行记录加载完成`);
  console.log(`  - 总执行记录数：${executions.size} (按orderId分组)`);

  // 统计各状态数量
  const statusCount = orders.reduce((acc, order) => {
    acc[order.status] = (acc[order.status] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  console.log(`\n=== 医嘱状态统计 ===`);
  console.log(`  - pending（待执行）：${statusCount['pending'] || 0}`);
  console.log(`  - executed（已执行）：${statusCount['executed'] || 0}`);
  console.log(`  - cancelled（已取消）：${statusCount['cancelled'] || 0}`);

  // 统计各科室医嘱数
  const deptCount = orders.reduce((acc, order) => {
    acc[order.deptId] = (acc[order.deptId] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  console.log(`\n=== 各科室医嘱分布 ===`);
  Object.entries(deptCount).forEach(([deptId, count]) => {
    console.log(`  - ${deptId}：${count}`);
  });

  // 检测幽灵医嘱（阈值7天）
  const daysThreshold = 7;
  const ghostOrders = detectGhostOrders(orders, executions, daysThreshold);
  console.log(`\n=== 幽灵医嘱检测（>${daysThreshold}天未执行且无执行记录） ===`);
  console.log(`  - 幽灵医嘱数：${ghostOrders.length}`);
  console.log(`  - 幽灵率：${(ghostOrders.length / orders.length * 100).toFixed(2)}%`);

  // 科室维度统计
  const deptStats = aggregateByDept(orders, ghostOrders);
  const sortedDeptStats = sortByGhostRate(deptStats);
  console.log(`\n=== 科室幽灵率排名 ===`);
  sortedDeptStats.forEach((dept, idx) => {
    console.log(`  ${idx + 1}. ${dept.deptName}（${dept.deptId}）：${dept.ghostRate}%（${dept.ghostOrders}/${dept.totalOrders}）`);
  });

  // 医生维度统计
  const doctorStats = aggregateByDoctor(orders, ghostOrders);
  const sortedDoctorStats = sortByGhostRate(doctorStats);
  console.log(`\n=== 医生幽灵率排名（Top 10） ===`);
  sortedDoctorStats.slice(0, 10).forEach((doc, idx) => {
    console.log(`  ${idx + 1}. ${doc.doctorName}（${doc.doctorId}）：${doc.ghostRate}%（${doc.ghostOrders}/${doc.totalOrders}）`);
  });
}

main().catch(console.error);
