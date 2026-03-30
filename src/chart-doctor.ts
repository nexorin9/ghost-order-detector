/**
 * 医生幽灵率排名图表
 * 使用 ECharts 生成水平柱状图展示各医生幽灵率，按科室分组着色
 */

import { DoctorStats, AggregatedStats } from './types.js';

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
    return '#27ae60';
  } else if (rate <= 10) {
    return '#f39c12';
  } else {
    return '#e74c3c';
  }
}

/**
 * 生成医生幽灵率排名图表的 HTML
 * @param doctors 医生统计数据（已按幽灵率降序排列）
 * @param depts 科室统计数据（用于获取科室颜色）
 */
export function renderDoctorChart(doctors: DoctorStats[], depts: AggregatedStats[]): string {
  const containerId = `doctor-chart-${Date.now()}`;

  // 构建科室ID到颜色映射
  const deptColorMap: Record<string, string> = {};
  depts.forEach(d => {
    deptColorMap[d.deptId] = DEPT_COLORS[d.deptId] || '#999999';
  });

  // 按幽灵率降序排列
  const sortedDoctors = [...doctors].sort((a, b) => b.ghostRate - a.ghostRate);

  // 准备数据
  const doctorNames = sortedDoctors.map(d => d.doctorName);
  const ghostRates = sortedDoctors.map(d => d.ghostRate);
  const totalOrders = sortedDoctors.map(d => d.totalOrders);
  const ghostOrders = sortedDoctors.map(d => d.ghostOrders);
  const deptIds = sortedDoctors.map(d => d.deptId);
  const deptNames = sortedDoctors.map(d => {
    const dept = depts.find(dpt => dpt.deptId === d.deptId);
    return dept ? dept.deptName : d.deptId;
  });

  // 为每个医生生成颜色（基于科室颜色，但根据幽灵率深浅调整）
  const barColors = sortedDoctors.map(d => {
    const baseColor = deptColorMap[d.deptId] || '#999999';
    return getGhostRateColor(d.ghostRate);
  });

  return `
<div id="${containerId}" style="width: 100%; height: 500px; margin: 20px 0;"></div>
<script>
(function() {
  const chart_${containerId} = echarts.init(document.getElementById('${containerId}'));

  // 科室颜色映射
  const deptColorMap = ${JSON.stringify(deptColorMap)};

  const option = {
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      formatter: function(params) {
        const idx = params[0].dataIndex;
        const data = params[0];
        const deptName = ${JSON.stringify(deptNames)}[idx];
        const deptId = ${JSON.stringify(deptIds)}[idx];
        const total = ${JSON.stringify(totalOrders)}[idx];
        const ghost = ${JSON.stringify(ghostOrders)}[idx];
        return '<div style="font-weight: bold; margin-bottom: 8px;">' + data.name + '</div>' +
               '<div style="color: #666;">科室: ' + deptName + '</div>' +
               '<div>总医嘱数: ' + total + '</div>' +
               '<div>幽灵医嘱数: ' + ghost + '</div>' +
               '<div style="color: ' + data.color + '; font-weight: bold;">幽灵率: ' + data.value + '%</div>';
      }
    },
    legend: {
      data: ${JSON.stringify(deptNames)},
      top: 10,
      type: 'scroll',
      textStyle: { color: '#333' }
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '3%',
      top: 60,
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
      max: Math.max(20, Math.ceil(Math.max(...${JSON.stringify(ghostRates)}) || 0) * 1.2),
      splitLine: {
        lineStyle: { color: '#eee', type: 'dashed' }
      }
    },
    yAxis: {
      type: 'category',
      data: ${JSON.stringify(doctorNames)},
      name: '医生',
      nameLocation: 'center',
      nameGap: 50,
      axisLabel: {
        color: '#333'
      },
      inverse: true
    },
    series: [
      {
        name: '幽灵率',
        type: 'bar',
        data: ${JSON.stringify(ghostRates)},
        itemStyle: {
          color: function(params) {
            return ${JSON.stringify(barColors)}[params.dataIndex];
          },
          borderRadius: [0, 4, 4, 0]
        },
        barWidth: '60%',
        label: {
          show: true,
          position: 'right',
          formatter: '{c}%',
          color: '#666',
          fontSize: 11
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

  window.addEventListener('resize', function() {
    chart_${containerId}.resize();
  });
})();
</script>
`;
}
