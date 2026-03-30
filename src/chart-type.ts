/**
 * 幽灵医嘱类型分布饼图
 * 使用 ECharts 生成饼图展示各类型幽灵医嘱占比
 */

import { GhostOrderResult, OrderType } from './types.js';

/**
 * 医嘱类型颜色映射
 */
const TYPE_COLORS: Record<OrderType, string> = {
  '药品医嘱': '#e74c3c',   // 红色
  '检查医嘱': '#3498db',   // 蓝色
  '护理医嘱': '#2ecc71',   // 绿色
  '膳食医嘱': '#f39c12'    // 黄色
};

/**
 * 医嘱类型图标
 */
const TYPE_ICONS: Record<OrderType, string> = {
  '药品医嘱': '💊',
  '检查医嘱': '🔬',
  '护理医嘱': '🩺',
  '膳食医嘱': '🍽️'
};

/**
 * 计算各类型幽灵医嘱统计数据
 * @param ghostOrders 幽灵医嘱列表
 */
function computeTypeStats(ghostOrders: GhostOrderResult[]): { type: OrderType; count: number; rate: number }[] {
  const typeCount: Record<OrderType, number> = {
    '药品医嘱': 0,
    '检查医嘱': 0,
    '护理医嘱': 0,
    '膳食医嘱': 0
  };

  // 统计各类型数量
  for (const order of ghostOrders) {
    typeCount[order.orderType]++;
  }

  const total = ghostOrders.length;

  // 转换为数组并计算占比
  const result: { type: OrderType; count: number; rate: number }[] = [];
  for (const [type, count] of Object.entries(typeCount)) {
    if (count > 0) {
      result.push({
        type: type as OrderType,
        count,
        rate: total > 0 ? (count / total) * 100 : 0
      });
    }
  }

  // 按数量降序排列
  result.sort((a, b) => b.count - a.count);

  return result;
}

/**
 * 生成幽灵医嘱类型分布饼图的 HTML
 * @param ghostOrders 幽灵医嘱列表
 */
export function renderTypePieChart(ghostOrders: GhostOrderResult[]): string {
  // 生成唯一容器ID
  const containerId = `type-pie-${Date.now()}`;

  // 计算统计数据
  const typeStats = computeTypeStats(ghostOrders);

  // 如果没有数据，返回空提示
  if (typeStats.length === 0) {
    return `<div style="text-align: center; color: #999; padding: 40px; background: white; border-radius: 8px; margin: 20px 0;">暂无幽灵医嘱数据</div>`;
  }

  const types = typeStats.map(s => s.type);
  const counts = typeStats.map(s => s.count);
  const rates = typeStats.map(s => s.rate);
  const colors = typeStats.map(s => TYPE_COLORS[s.type]);
  const icons = typeStats.map(s => TYPE_ICONS[s.type]);

  // 计算总幽灵医嘱数
  const total = ghostOrders.length;

  return `
<div id="${containerId}" style="width: 100%; height: 350px; margin: 20px 0;"></div>
<script>
(function() {
  const chart_${containerId} = echarts.init(document.getElementById('${containerId}'));

  const option = {
    tooltip: {
      trigger: 'item',
      formatter: function(params) {
        const idx = params.dataIndex;
        return '<div style="font-weight: bold; margin-bottom: 8px;">' + params.name + '</div>' +
               '<div>幽灵医嘱数: <strong>' + params.value + '</strong> 条</div>' +
               '<div>占比: <strong>' + params.percent.toFixed(1) + '%</strong></div>';
      }
    },
    legend: {
      orient: 'vertical',
      right: '5%',
      top: 'center',
      itemWidth: 14,
      itemHeight: 14,
      textStyle: {
        color: '#333',
        fontSize: 13
      },
      formatter: function(name) {
        const idx = ${JSON.stringify(types)}.indexOf(name);
        if (idx >= 0) {
          return name + '  ' + ${JSON.stringify(counts)}[idx] + '条 (' + ${JSON.stringify(rates)}[idx].toFixed(1) + '%)';
        }
        return name;
      }
    },
    series: [
      {
        name: '幽灵医嘱类型分布',
        type: 'pie',
        radius: ['40%', '70%'],
        center: ['35%', '50%'],
        avoidLabelOverlap: true,
        itemStyle: {
          borderRadius: 6,
          borderColor: '#fff',
          borderWidth: 2
        },
        label: {
          show: false,
          position: 'outside',
          formatter: '{b}: {c}条 ({d}%)',
          color: '#333',
          fontSize: 12
        },
        emphasis: {
          label: {
            show: true,
            fontSize: 14,
            fontWeight: 'bold'
          },
          itemStyle: {
            shadowBlur: 10,
            shadowColor: 'rgba(0, 0, 0, 0.3)'
          }
        },
        labelLine: {
          show: false,
          length: 15,
          length2: 10
        },
        data: ${JSON.stringify(typeStats.map(s => ({
          name: s.type,
          value: s.count,
          itemStyle: { color: TYPE_COLORS[s.type] },
          emphasis: {
            itemStyle: {
              shadowBlur: 10,
              shadowColor: 'rgba(0, 0, 0, 0.3)'
            }
          }
        })))}
      }
    ],
    graphic: [
      {
        type: 'text',
        left: '28%',
        top: '45%',
        style: {
          text: ${JSON.stringify(total.toString())},
          textAlign: 'center',
          fill: '#333',
          fontSize: 28,
          fontWeight: 'bold'
        }
      },
      {
        type: 'text',
        left: '28%',
        top: '55%',
        style: {
          text: '总幽灵医嘱',
          textAlign: 'center',
          fill: '#999',
          fontSize: 12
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