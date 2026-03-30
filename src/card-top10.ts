/**
 * 幽灵医嘱 Top10 高亮卡片
 * 生成幽灵率最高的10条医嘱的详情高亮卡片，帮助快速定位问题医嘱
 */

import { GhostOrderResult, AggregatedStats, DoctorStats } from './types.js';

/**
 * 脱敏患者ID（保留后4位）
 */
function maskPatientId(patientId: string): string {
  if (patientId.length <= 4) return patientId;
  return '***' + patientId.slice(-4);
}

/**
 * 根据科室ID获取科室名称
 */
function getDeptName(deptId: string, deptStats: AggregatedStats[]): string {
  const dept = deptStats.find(d => d.deptId === deptId);
  return dept ? dept.deptName : deptId;
}

/**
 * 根据医生ID获取医生名称
 */
function getDoctorName(doctorId: string, doctorStats: DoctorStats[]): string {
  const doctor = doctorStats.find(d => d.doctorId === doctorId);
  return doctor ? doctor.doctorName : doctorId;
}

/**
 * 获取幽灵率危险等级样式
 */
function getDaysClass(days: number): string {
  if (days >= 30) return 'critical';
  if (days >= 14) return 'warning';
  return 'normal';
}

/**
 * 获取幽灵率危险等级标签
 */
function getDaysLabel(days: number): string {
  if (days >= 30) return '危急';
  if (days >= 14) return '预警';
  return '关注';
}

/**
 * 生成 Top10 幽灵医嘱卡片 HTML
 */
export function renderTop10Cards(
  ghostOrders: GhostOrderResult[],
  deptStats: AggregatedStats[],
  doctorStats: DoctorStats[]
): string {
  // 按悬停天数降序排列，取前10
  const top10 = [...ghostOrders]
    .sort((a, b) => b.daysPending - a.daysPending)
    .slice(0, 10);

  if (top10.length === 0) {
    return `
      <div style="text-align: center; color: #999; padding: 40px; background: white; border-radius: 8px; margin: 20px 0;">
        暂无幽灵医嘱数据
      </div>
    `;
  }

  const cardsHtml = top10.map((order, index) => {
    const deptName = getDeptName(order.deptId, deptStats);
    const doctorName = getDoctorName(order.doctorId, doctorStats);
    const daysClass = getDaysClass(order.daysPending);
    const daysLabel = getDaysLabel(order.daysPending);

    return `
      <div class="top10-card ${daysClass}">
        <div class="card-rank">#${index + 1}</div>
        <div class="card-content">
          <div class="card-header">
            <span class="card-order-id">${order.orderId}</span>
            <span class="card-order-type">${order.orderType}</span>
          </div>
          <div class="card-body">
            <div class="card-info">
              <span class="info-label">患者ID</span>
              <span class="info-value patient-id">${maskPatientId(order.patientId)}</span>
            </div>
            <div class="card-info">
              <span class="info-label">科室</span>
              <span class="info-value">${deptName}</span>
            </div>
            <div class="card-info">
              <span class="info-label">医生</span>
              <span class="info-value">${doctorName}</span>
            </div>
          </div>
          <div class="card-footer">
            <div class="days-pending ${daysClass}">
              <span class="days-number">${order.daysPending}</span>
              <span class="days-unit">天</span>
            </div>
            <span class="days-badge ${daysClass}">${daysLabel}</span>
          </div>
        </div>
      </div>
    `;
  }).join('');

  return `
    <div class="top10-container">
      <style>
        .top10-container {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
          gap: 16px;
          margin-bottom: 30px;
        }
        .top10-card {
          background: white;
          border-radius: 12px;
          box-shadow: 0 2px 8px rgba(0,0,0,0.08);
          overflow: hidden;
          transition: transform 0.2s, box-shadow 0.2s;
          border-left: 4px solid #27ae60;
        }
        .top10-card:hover {
          transform: translateY(-3px);
          box-shadow: 0 6px 20px rgba(0,0,0,0.12);
        }
        .top10-card.warning { border-left-color: #f39c12; }
        .top10-card.critical { border-left-color: #e74c3c; }

        .card-rank {
          background: #f8f9fa;
          padding: 8px 16px;
          font-size: 13px;
          font-weight: 600;
          color: #666;
          border-bottom: 1px solid #eee;
        }
        .top10-card.warning .card-rank { background: #fff4e6; color: #f39c12; }
        .top10-card.critical .card-rank { background: #fdeaea; color: #e74c3c; }

        .card-content { padding: 16px; }
        .card-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 12px;
        }
        .card-order-id {
          font-size: 13px;
          font-weight: 600;
          color: #2c3e50;
          font-family: 'Courier New', monospace;
        }
        .card-order-type {
          font-size: 11px;
          padding: 3px 8px;
          border-radius: 10px;
          background: #e8f4fd;
          color: #3498db;
        }
        .card-body {
          display: flex;
          flex-direction: column;
          gap: 8px;
          margin-bottom: 16px;
        }
        .card-info {
          display: flex;
          justify-content: space-between;
          font-size: 13px;
        }
        .info-label { color: #999; }
        .info-value { color: #333; font-weight: 500; }
        .info-value.patient-id { font-family: 'Courier New', monospace; }

        .card-footer {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding-top: 12px;
          border-top: 1px solid #eee;
        }
        .days-pending {
          display: flex;
          align-items: baseline;
          gap: 2px;
        }
        .days-number {
          font-size: 28px;
          font-weight: bold;
          color: #27ae60;
        }
        .days-unit {
          font-size: 12px;
          color: #999;
        }
        .days-pending.warning .days-number { color: #f39c12; }
        .days-pending.critical .days-number { color: #e74c3c; }

        .days-badge {
          font-size: 11px;
          padding: 4px 10px;
          border-radius: 12px;
          background: #e8f5e9;
          color: #27ae60;
          font-weight: 500;
        }
        .days-badge.warning { background: #fff4e6; color: #f39c12; }
        .days-badge.critical { background: #fdeaea; color: #e74c3c; }
      </style>
      ${cardsHtml}
    </div>
  `;
}
