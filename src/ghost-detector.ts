/**
 * 幽灵医嘱检测模块
 * 筛选 status='pending' 且 createTime 距今超过 N 天（如7天）且无执行记录的医嘱
 */

import { Order, ExecutionRecord, GhostOrderResult } from './types.js';

/**
 * 计算从给定时间戳到当前时刻的天数
 */
export function getDaysSince(timestamp: string): number {
  const then = new Date(timestamp).getTime();
  const now = Date.now();
  const diffMs = now - then;
  return Math.floor(diffMs / (1000 * 60 * 60 * 24));
}

/**
 * 检查某医嘱是否有已执行的记录
 */
export function hasExecuted(orderId: string, executions: Map<string, ExecutionRecord[]>): boolean {
  const records = executions.get(orderId);
  if (!records || records.length === 0) return false;
  return records.some(r => r.execStatus === 'success');
}

/**
 * 检测幽灵医嘱
 * 判定条件：status === 'pending' AND daysSince(createTime) > daysThreshold AND 无已执行的 ExecutionRecord
 */
export function detectGhostOrders(
  orders: Order[],
  executions: Map<string, ExecutionRecord[]>,
  daysThreshold: number
): GhostOrderResult[] {
  const now = Date.now();

  return orders
    .filter(order => {
      // 必须是 pending 状态
      if (order.status !== 'pending') return false;

      // 计算距今天数
      const daysPending = getDaysSince(order.createTime);

      // 必须超过阈值
      if (daysPending <= daysThreshold) return false;

      // 必须无已执行的记录
      if (hasExecuted(order.orderId, executions)) return false;

      return true;
    })
    .map(order => ({
      orderId: order.orderId,
      patientId: order.patientId,
      deptId: order.deptId,
      doctorId: order.doctorId,
      createTime: order.createTime,
      daysPending: getDaysSince(order.createTime),
      orderType: order.orderType
    }));
}
