/**
 * 统计聚合模块
 * 按科室和医生维度计算幽灵率，生成排名
 */

import { Order, GhostOrderResult, AggregatedStats, DoctorStats } from './types.js';

// 科室ID到名称映射
const DEPT_NAMES: Record<string, string> = {
  'D01': '内科',
  'D02': '外科',
  'D03': '儿科',
  'D04': '妇产科',
  'D05': '急诊科'
};

// 医生ID到名称映射
const DOCTOR_NAMES: Record<string, string> = {
  'DOC001': '张医生',
  'DOC002': '李医生',
  'DOC003': '王医生',
  'DOC004': '赵医生',
  'DOC005': '刘医生',
  'DOC006': '陈医生',
  'DOC007': '杨医生',
  'DOC008': '黄医生',
  'DOC009': '周医生',
  'DOC010': '吴医生'
};

/**
 * 计算幽灵率（保留2位小数）
 */
export function calculateGhostRate(total: number, ghost: number): number {
  if (total === 0) return 0;
  return Math.round((ghost / total) * 10000) / 100; // 保留2位小数
}

/**
 * 按科室聚合统计
 */
export function aggregateByDept(
  orders: Order[],
  ghostOrders: GhostOrderResult[]
): AggregatedStats[] {
  // 获取所有科室ID
  const deptIds = [...new Set(orders.map(o => o.deptId))];

  // 构建幽灵医嘱的科室统计
  const ghostByDept = new Map<string, number>();
  ghostOrders.forEach(ghost => {
    ghostByDept.set(ghost.deptId, (ghostByDept.get(ghost.deptId) || 0) + 1);
  });

  // 构建每个科室的医生统计
  const deptStats: AggregatedStats[] = deptIds.map(deptId => {
    const deptOrders = orders.filter(o => o.deptId === deptId);
    const totalOrders = deptOrders.length;
    const ghostCount = ghostByDept.get(deptId) || 0;

    // 医生级别统计
    const doctorMap = new Map<string, { total: number; ghost: number }>();

    deptOrders.forEach(order => {
      const docStat = doctorMap.get(order.doctorId) || { total: 0, ghost: 0 };
      docStat.total++;
      if (ghostOrders.some(g => g.orderId === order.orderId)) {
        docStat.ghost++;
      }
      doctorMap.set(order.doctorId, docStat);
    });

    const doctors: DoctorStats[] = Array.from(doctorMap.entries()).map(([doctorId, stat]) => ({
      doctorId,
      doctorName: DOCTOR_NAMES[doctorId] || doctorId,
      deptId,
      totalOrders: stat.total,
      ghostOrders: stat.ghost,
      ghostRate: calculateGhostRate(stat.total, stat.ghost)
    }));

    return {
      deptId,
      deptName: DEPT_NAMES[deptId] || deptId,
      totalOrders,
      ghostOrders: ghostCount,
      ghostRate: calculateGhostRate(totalOrders, ghostCount),
      doctors
    };
  });

  return deptStats;
}

/**
 * 按医生聚合统计
 */
export function aggregateByDoctor(
  orders: Order[],
  ghostOrders: GhostOrderResult[]
): DoctorStats[] {
  // 获取所有医生ID
  const doctorIds = [...new Set(orders.map(o => o.doctorId))];

  // 构建幽灵医嘱的医生统计
  const ghostByDoctor = new Map<string, number>();
  ghostOrders.forEach(ghost => {
    ghostByDoctor.set(ghost.doctorId, (ghostByDoctor.get(ghost.doctorId) || 0) + 1);
  });

  // 构建医生统计
  const doctorStats: DoctorStats[] = doctorIds.map(doctorId => {
    const doctorOrders = orders.filter(o => o.doctorId === doctorId);
    const totalOrders = doctorOrders.length;
    const ghostCount = ghostByDoctor.get(doctorId) || 0;

    // 获取该医生所属科室（取第一个医嘱的科室）
    const deptId = doctorOrders[0]?.deptId || '';

    return {
      doctorId,
      doctorName: DOCTOR_NAMES[doctorId] || doctorId,
      deptId,
      totalOrders,
      ghostOrders: ghostCount,
      ghostRate: calculateGhostRate(totalOrders, ghostCount)
    };
  });

  return doctorStats;
}

/**
 * 按幽灵率降序排列
 */
export function sortByGhostRate<T extends { ghostRate: number }>(stats: T[]): T[] {
  return [...stats].sort((a, b) => b.ghostRate - a.ghostRate);
}
