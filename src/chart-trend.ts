/**
 * 幽灵率趋势折线图
 * 按时间统计各科室幽灵率变化趋势
 */

import { Order, GhostOrderResult, TrendPoint, AggregatedStats } from './types.js';
import { calculateGhostRate } from './aggregator.js';

// 科室ID到名称映射
const DEPT_NAMES: Record<string, string> = {
  'D01': '内科',
  'D02': '外科',
  'D03': '儿科',
  'D04': '妇产科',
  'D05': '急诊科'
};

// 科室颜色映射
const DEPT_COLORS: Record<string, string> = {
  'D01': '#5470c6', // 内科 - 蓝色
  'D02': '#91cc75', // 外科 - 绿色
  'D03': '#fac858', // 儿科 - 黄色
  'D04': '#ee6666', // 妇产科 - 红色
  'D05': '#73c0de'  // 急诊科 - 浅蓝色
};

/**
 * 从 ISO 时间字符串中提取日期部分 (YYYY-MM-DD)
 */
function extractDate(isoString: string): string {
  return isoString.split('T')[0];
}

/**
 * 计算幽灵率趋势数据
 * @param orders 全部医嘱
 * @param ghostOrders 幽灵医嘱
 * @returns 趋势数据点数组
 */
export function computeTrend(
  orders: Order[],
  ghostOrders: GhostOrderResult[]
): TrendPoint[] {
  // 获取所有科室ID
  const deptIds = [...new Set(orders.map(o => o.deptId))];

  // 按日期分组统计
  const dateStats = new Map<string, Map<string, { total: number; ghost: number }>>();

  // 初始化每个科室每天的统计数据
  orders.forEach(order => {
    const date = extractDate(order.createTime);
    if (!dateStats.has(date)) {
      dateStats.set(date, new Map());
    }
    const deptMap = dateStats.get(date)!;
    if (!deptMap.has(order.deptId)) {
      deptMap.set(order.deptId, { total: 0, ghost: 0 });
    }
    const stats = deptMap.get(order.deptId)!;
    stats.total++;
  });

  // 统计幽灵医嘱
  ghostOrders.forEach(ghost => {
    const date = extractDate(ghost.createTime);
    const deptMap = dateStats.get(date);
    if (deptMap) {
      const stats = deptMap.get(ghost.deptId);
      if (stats) {
        stats.ghost++;
      }
    }
  });

  // 构建 TrendPoint 数组
  const trendPoints: TrendPoint[] = [];

  dateStats.forEach((deptMap, date) => {
    deptMap.forEach((stats, deptId) => {
      trendPoints.push({
        date,
        deptId,
        deptName: DEPT_NAMES[deptId] || deptId,
        ghostRate: calculateGhostRate(stats.total, stats.ghost),
        totalOrders: stats.total,
        ghostOrders: stats.ghost
      });
    });
  });

  // 按日期排序
  trendPoints.sort((a, b) => a.date.localeCompare(b.date));

  return trendPoints;
}

/**
 * 生成幽灵率趋势折线图 HTML
 * @param trend 趋势数据
 */
export function renderTrendChart(trend: TrendPoint[]): string {
  if (trend.length === 0) {
    return '<div style="text-align: center; color: #999; padding: 40px;">暂无趋势数据</div>';
  }

  // 生成唯一容器ID
  const containerId = `trend-chart-${Date.now()}`;

  // 获取所有日期（去重并排序）
  const dates = [...new Set(trend.map(t => t.date))].sort();

  // 获取所有科室
  const deptIds = [...new Set(trend.map(t => t.deptId))];

  // 准备每个科室的系列数据
  const seriesData: Record<string, (number | null)[]> = {};
  deptIds.forEach(deptId => {
    seriesData[deptId] = dates.map(date => {
      const point = trend.find(t => t.date === date && t.deptId === deptId);
      return point ? point.ghostRate : null;
    });
  });

  // 构建 ECharts series 配置
  const series = deptIds.map(deptId => ({
    name: DEPT_NAMES[deptId] || deptId,
    type: 'line',
    data: seriesData[deptId],
    smooth: true,
    symbol: 'circle',
    symbolSize: 6,
    lineStyle: {
      width: 2,
      color: DEPT_COLORS[deptId] || '#999'
    },
    itemStyle: {
      color: DEPT_COLORS[deptId] || '#999'
    },
    areaStyle: undefined // 暂时不设置
  }));

  return `
<div id="${containerId}" style="width: 100%; height: 400px; margin: 20px 0;"></div>
<script>
(function() {
  const chart_${containerId} = echarts.init(document.getElementById('${containerId}'));

  const option = {
    tooltip: {
      trigger: 'axis',
      axisPointer: {
        type: 'cross'
      },
      formatter: function(params) {
        if (!params || params.length === 0) return '';
        const date = params[0].axisValue;
        let html = '<div style="font-weight: bold; margin-bottom: 8px;">' + date + '</div>';
        params.forEach(function(item) {
          if (item.value !== null && item.value !== undefined) {
            html += '<div style="margin: 4px 0;">';
            html += '<span style="display: inline-block; width: 10px; height: 10px; border-radius: 50%; background: ' + item.color + '; margin-right: 6px;"></span>';
            html += item.seriesName + ': <strong style="color: ' + item.color + ';">' + item.value + '%</strong>';
            html += '</div>';
          }
        });
        return html;
      }
    },
    legend: {
      data: ${JSON.stringify(deptIds.map(id => DEPT_NAMES[id] || id))},
      bottom: 10,
      textStyle: {
        color: '#333'
      }
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '15%',
      top: '10%',
      containLabel: true
    },
    xAxis: {
      type: 'category',
      data: ${JSON.stringify(dates)},
      name: '日期',
      nameLocation: 'center',
      nameGap: 30,
      axisLabel: {
        color: '#666',
        rotate: 45,
        formatter: function(value) {
          return value.substring(5); // 只显示 MM-DD
        }
      },
      boundaryGap: false,
      axisLine: {
        lineStyle: {
          color: '#ddd'
        }
      }
    },
    yAxis: {
      type: 'value',
      name: '幽灵率 (%)',
      nameLocation: 'center',
      nameGap: 40,
      axisLabel: {
        formatter: '{value}%',
        color: '#666'
      },
      splitLine: {
        lineStyle: {
          color: '#eee',
          type: 'dashed'
        }
      },
      max: function(value) {
        return Math.max(20, Math.ceil(value.max * 1.2));
      }
    },
    dataZoom: [
      {
        type: 'inside',
        start: 0,
        end: 100
      },
      {
        type: 'slider',
        start: 0,
        end: 100,
        height: 20,
        bottom: 60,
        borderColor: '#ddd',
        fillerColor: 'rgba(100, 150, 255, 0.2)',
        handleStyle: {
          color: '#5499de'
        },
        textStyle: {
          color: '#666'
        }
      }
    ],
    series: ${JSON.stringify(series)}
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
