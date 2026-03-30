/**
 * 科室幽灵率雷达图
 * 使用 ECharts 生成多维度科室对比雷达图
 * 维度：幽灵率、执行率、平均执行天数、医嘱总量、长期医嘱占比
 */

import { AggregatedStats, GhostOrderResult } from './types.js';

/**
 * 科室颜色映射（按科室ID）
 */
const DEPT_COLORS: Record<string, string> = {
  'D01': '#5470c6', // 内科 - 蓝色
  'D02': '#91cc75', // 外科 - 绿色
  'D03': '#fac858', // 儿科 - 黄色
  'D04': '#ee6666', // 妇产科 - 红色
  'D05': '#73c0de'  // 急诊科 - 浅蓝色
};

/**
 * 计算科室的雷达图数据
 * @param stats 科室统计数据
 * @param ghostOrders 幽灵医嘱列表
 * @param thresholdDays 判定阈值天数
 */
export function computeRadarData(
  stats: AggregatedStats[],
  ghostOrders: GhostOrderResult[],
  thresholdDays: number
): AggregatedStats[] {
  // 找出最大医嘱数量用于归一化
  const maxOrders = Math.max(...stats.map(s => s.totalOrders), 1);

  // 找出最大悬停天数用于归一化
  const maxPendingDays = Math.max(
    ...ghostOrders.map(g => g.daysPending),
    thresholdDays * 2
  );

  return stats.map(dept => {
    // 计算执行率 (100 - 幽灵率)
    const executionRate = 100 - dept.ghostRate;

    // 计算平均执行天数（估算）
    // 幽灵医嘱的平均悬停天数
    const deptGhostOrders = ghostOrders.filter(g => g.deptId === dept.deptId);
    const avgGhostPendingDays = deptGhostOrders.length > 0
      ? deptGhostOrders.reduce((sum, g) => sum + g.daysPending, 0) / deptGhostOrders.length
      : thresholdDays / 2;

    // 假设已执行医嘱平均在 thresholdDays/2 天内完成
    const executedOrders = dept.totalOrders - dept.ghostOrders;
    const estimatedAvgExecDays = executedOrders > 0
      ? (executedOrders * (thresholdDays / 2) + deptGhostOrders.reduce((sum, g) => sum + g.daysPending, 0)) / dept.totalOrders
      : avgGhostPendingDays;

    // 归一化到 0-100 (假设14天为基准)
    const normalizedAvgDays = Math.min((estimatedAvgExecDays / (thresholdDays * 2)) * 100, 100);

    // 计算长期医嘱占比（幽灵医嘱占总医嘱的比例）
    const longTermRatio = dept.totalOrders > 0
      ? (dept.ghostOrders / dept.totalOrders) * 100
      : 0;

    // 医嘱总量归一化
    const normalizedOrders = (dept.totalOrders / maxOrders) * 100;

    return {
      ...dept,
      executionRate: Math.round(executionRate * 100) / 100,
      avgExecutionDays: Math.round(normalizedAvgDays * 100) / 100,
      longTermOrderRatio: Math.round(longTermRatio * 100) / 100,
      // 保存原始值用于 tooltip
      _normalizedOrders: Math.round(normalizedOrders * 100) / 100
    };
  });
}

/**
 * 生成科室幽灵率雷达图的 HTML
 * @param stats 科室统计数据（已计算雷达图数据）
 * @param thresholdDays 判定阈值天数
 */
export function renderRadarChart(
  stats: AggregatedStats[],
  thresholdDays: number
): string {
  // 生成唯一容器ID
  const containerId = `radar-chart-${Date.now()}`;

  // 准备雷达图数据
  const radarData = stats.map(dept => ({
    name: dept.deptName,
    value: [
      dept.ghostRate,                           // 幽灵率
      dept.executionRate || (100 - dept.ghostRate), // 执行率
      dept.avgExecutionDays || 0,               // 平均执行天数(归一化)
      dept._normalizedOrders || 0,              // 医嘱总量(归一化)
      dept.longTermOrderRatio || 0              // 长期医嘱占比
    ],
    deptId: dept.deptId,
    deptName: dept.deptName,
    ghostRate: dept.ghostRate,
    executionRate: dept.executionRate || (100 - dept.ghostRate),
    avgExecutionDays: dept.avgExecutionDays || 0,
    totalOrders: dept.totalOrders,
    normalizedOrders: dept._normalizedOrders || 0,
    longTermOrderRatio: dept.longTermOrderRatio || 0,
    ghostOrders: dept.ghostOrders
  }));

  // 获取颜色数组
  const colors = stats.map(s => DEPT_COLORS[s.deptId] || '#5470c6');

  // 雷达图指示器配置
  const indicator = [
    { name: '幽灵率', max: 100, unit: '%' },
    { name: '执行率', max: 100, unit: '%' },
    { name: '平均执行天数', max: 100, unit: '(归一化)' },
    { name: '医嘱总量', max: 100, unit: '(归一化)' },
    { name: '长期医嘱占比', max: 100, unit: '%' }
  ];

  return `
<div id="${containerId}" style="width: 100%; height: 500px; margin: 20px 0;"></div>
<script>
(function() {
  const chart_${containerId} = echarts.init(document.getElementById('${containerId}'));

  const option = {
    tooltip: {
      trigger: 'item',
      backgroundColor: 'rgba(255, 255, 255, 0.95)',
      borderColor: '#ddd',
      borderWidth: 1,
      padding: [12, 16],
      textStyle: {
        color: '#333'
      },
      formatter: function(params) {
        const data = params.data;
        return '<div style="font-weight: bold; font-size: 16px; margin-bottom: 12px; color: ' + params.color + ';">' + data.name + '</div>' +
               '<div style="display: grid; grid-template-columns: auto auto; gap: 8px 16px; font-size: 13px;">' +
               '<div style="color: #666;">幽灵率:</div><div style="font-weight: bold;">' + data.value[0].toFixed(2) + '%</div>' +
               '<div style="color: #666;">执行率:</div><div style="font-weight: bold;">' + (data.executionRate || 0).toFixed(2) + '%</div>' +
               '<div style="color: #666;">平均执行天数:</div><div style="font-weight: bold;">' + ((data.avgExecutionDays || 0) / 100 * ${thresholdDays * 2}).toFixed(1) + ' 天</div>' +
               '<div style="color: #666;">医嘱总量:</div><div style="font-weight: bold;">' + data.totalOrders + '</div>' +
               '<div style="color: #666;">长期医嘱占比:</div><div style="font-weight: bold;">' + (data.longTermOrderRatio || 0).toFixed(2) + '%</div>' +
               '</div>';
      }
    },
    legend: {
      data: ${JSON.stringify(stats.map(s => s.deptName))},
      bottom: 10,
      textStyle: {
        color: '#666',
        fontSize: 13
      },
      itemGap: 20
    },
    color: ${JSON.stringify(colors)},
    radar: {
      indicator: ${JSON.stringify(indicator)},
      shape: 'polygon',
      splitNumber: 5,
      axisName: {
        color: '#333',
        fontSize: 13,
        fontWeight: 'bold'
      },
      splitLine: {
        lineStyle: {
          color: '#e0e0e0',
          type: 'dashed'
        }
      },
      splitArea: {
        show: true,
        areaStyle: {
          color: ['#fafafa', '#f0f0f0', '#e8e8e8', '#e0e0e0', '#d8d8d8'].reverse()
        }
      },
      axisLine: {
        lineStyle: {
          color: '#ccc'
        }
      }
    },
    series: [
      {
        type: 'radar',
        data: ${JSON.stringify(radarData)},
        emphasis: {
          lineStyle: {
            width: 3
          },
          areaStyle: {
            opacity: 0.3
          }
        },
        lineStyle: {
          width: 2
        },
        areaStyle: {
          opacity: 0.15
        },
        label: {
          show: false
        }
      }
    ]
  };

  chart_${containerId}.setOption(option);

  // 响应式调整
  window.addEventListener('resize', function() {
    chart_${containerId}.resize();
  });
})();
</script>`;
}
