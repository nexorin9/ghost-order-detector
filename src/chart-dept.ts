/**
 * 科室幽灵率排名图表
 * 使用 ECharts 生成水平柱状图展示各科室幽灵率
 */

import { AggregatedStats } from './types.js';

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
 * 根据幽灵率获取颜色（渐变：绿色->黄色->红色）
 * @param rate 幽灵率 (0-100)
 */
function getGhostRateColor(rate: number): string {
  if (rate <= 5) {
    // 低幽灵率 - 绿色
    return '#27ae60';
  } else if (rate <= 10) {
    // 中幽灵率 - 黄色/橙色
    return '#f39c12';
  } else {
    // 高幽灵率 - 红色
    return '#e74c3c';
  }
}

/**
 * 生成科室幽灵率排名图表的 HTML
 * @param stats 科室统计数据（已按幽灵率降序排列）
 */
export function renderDeptChart(stats: AggregatedStats[]): string {
  // 生成唯一容器ID
  const containerId = `dept-chart-${Date.now()}`;

  // 准备数据（已排序）
  const deptNames = stats.map(s => s.deptName);
  const ghostRates = stats.map(s => s.ghostRate);
  const totalOrders = stats.map(s => s.totalOrders);
  const ghostOrders = stats.map(s => s.ghostOrders);
  const colors = stats.map(s => getGhostRateColor(s.ghostRate));

  // 医生详情（用于 tooltip）
  const doctorDetails = stats.map(s => {
    const sortedDoctors = [...s.doctors].sort((a, b) => b.ghostRate - a.ghostRate);
    return sortedDoctors.map(d =>
      `${d.doctorName}: ${d.ghostRate}% (${d.ghostOrders}/${d.totalOrders})`
    ).join('<br>');
  });

  return `
<div id="${containerId}" style="width: 100%; height: 400px; margin: 20px 0;"></div>
<script>
(function() {
  const chart_${containerId} = echarts.init(document.getElementById('${containerId}'));

  const option = {
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      formatter: function(params) {
        const idx = params[0].dataIndex;
        const data = params[0];
        return '<div style="font-weight: bold; margin-bottom: 8px;">' + data.name + '</div>' +
               '<div>总医嘱数: ' + ${JSON.stringify(totalOrders)}[idx] + '</div>' +
               '<div>幽灵医嘱数: ' + ${JSON.stringify(ghostOrders)}[idx] + '</div>' +
               '<div style="color: ' + data.color + '; font-weight: bold;">幽灵率: ' + data.value + '%</div>' +
               '<div style="margin-top: 8px; font-size: 12px; color: #666;">医生详情:<br>' +
               ${JSON.stringify(doctorDetails)}[idx] + '</div>';
      }
    },
    grid: {
      left: '3%',
      right: '10%',
      bottom: '3%',
      top: '3%',
      containLabel: true
    },
    xAxis: {
      type: 'value',
      name: '幽灵率 (%)',
      nameLocation: 'center',
      nameGap: 30,
      axisLabel: {
        formatter: '{value}%',
        color: '#666'
      },
      max: Math.max(20, Math.ceil(Math.max(...${JSON.stringify(ghostRates)})) * 1.2),
      splitLine: {
        lineStyle: { color: '#eee', type: 'dashed' }
      }
    },
    yAxis: {
      type: 'category',
      data: ${JSON.stringify(deptNames)},
      name: '科室',
      nameLocation: 'center',
      nameGap: 50,
      axisLabel: {
        color: '#333',
        fontWeight: 'bold'
      },
      inverse: true // 幽灵率高的在上面
    },
    series: [
      {
        name: '幽灵率',
        type: 'bar',
        data: ${JSON.stringify(ghostRates)},
        itemStyle: {
          color: function(params) {
            return ${JSON.stringify(colors)}[params.dataIndex];
          },
          borderRadius: [0, 4, 4, 0]
        },
        barWidth: '60%',
        label: {
          show: true,
          position: 'right',
          formatter: '{c}%',
          color: '#666',
          fontSize: 12
        },
        emphasis: {
          itemStyle: {
            shadowBlur: 10,
            shadowColor: 'rgba(0, 0, 0, 0.3)'
          }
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
</script>
`;
}
