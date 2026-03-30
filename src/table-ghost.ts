/**
 * 幽灵医嘱明细表格
 * 实现可排序、可搜索的幽灵医嘱明细表
 */

import { GhostOrderResult, AggregatedStats, DoctorStats } from './types.js';

export interface GhostTableParams {
  ghostOrders: GhostOrderResult[];
  deptStats: AggregatedStats[];
  doctorStats: DoctorStats[];
}

/**
 * 生成幽灵医嘱明细表格的 HTML
 * @param results 幽灵医嘱结果数组
 * @param deptStats 科室统计数据（用于名称映射）
 * @param doctorStats 医生统计数据（用于名称映射）
 */
export function renderGhostTable(
  results: GhostOrderResult[],
  deptStats: AggregatedStats[],
  doctorStats: DoctorStats[]
): string {
  const containerId = `ghost-table-${Date.now()}`;

  // 准备科室名称映射
  const deptNameMap = new Map(deptStats.map(d => [d.deptId, d.deptName]));
  // 准备医生名称映射
  const doctorNameMap = new Map(doctorStats.map(d => [d.doctorId, d.doctorName]));

  // 预渲染所有行数据
  const rowsData = results.map(ghost => {
    const deptName = deptNameMap.get(ghost.deptId) || ghost.deptId;
    const doctorName = doctorNameMap.get(ghost.doctorId) || ghost.doctorId;
    const daysPending = ghost.daysPending;
    const createDate = new Date(ghost.createTime).toLocaleDateString('zh-CN');

    return {
      orderId: ghost.orderId,
      patientId: ghost.patientId,
      deptName,
      doctorName,
      orderType: ghost.orderType,
      createDate,
      daysPending,
      // 用于排序的原始值
      createTime: new Date(ghost.createTime).getTime()
    };
  });

  // 转换为 JSON 供 JavaScript 使用
  const rowsJson = JSON.stringify(rowsData);

  return `
<div class="ghost-table-container" id="${containerId}">
  <div class="table-controls" style="margin-bottom: 15px; display: flex; gap: 10px; flex-wrap: wrap;">
    <input
      type="text"
      id="${containerId}-filter"
      placeholder="搜索科室或医生名称..."
      style="padding: 8px 12px; border: 1px solid #ddd; border-radius: 4px; min-width: 200px; font-size: 14px;"
    />
    <select
      id="${containerId}-order-type"
      style="padding: 8px 12px; border: 1px solid #ddd; border-radius: 4px; font-size: 14px;"
    >
      <option value="">全部医嘱类型</option>
      <option value="药品医嘱">药品医嘱</option>
      <option value="检查医嘱">检查医嘱</option>
      <option value="护理医嘱">护理医嘱</option>
      <option value="膳食医嘱">膳食医嘱</option>
    </select>
    <span style="color: #666; font-size: 13px; align-self: center;">
      共 <strong id="${containerId}-count">${results.length}</strong> 条幽灵医嘱
    </span>
  </div>

  <table class="ghost-table" style="width: 100%; border-collapse: collapse; background: white; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
    <thead>
      <tr>
        <th data-sort="orderId" style="padding: 12px 15px; text-align: left; background: #f8f9fa; color: #333; font-weight: 600; cursor: pointer; user-select: none;">
          医嘱ID <span class="sort-icon">↕</span>
        </th>
        <th data-sort="patientId" style="padding: 12px 15px; text-align: left; background: #f8f9fa; color: #333; font-weight: 600; cursor: pointer; user-select: none;">
          患者ID <span class="sort-icon">↕</span>
        </th>
        <th data-sort="deptName" style="padding: 12px 15px; text-align: left; background: #f8f9fa; color: #333; font-weight: 600; cursor: pointer; user-select: none;">
          科室 <span class="sort-icon">↕</span>
        </th>
        <th data-sort="doctorName" style="padding: 12px 15px; text-align: left; background: #f8f9fa; color: #333; font-weight: 600; cursor: pointer; user-select: none;">
          医生 <span class="sort-icon">↕</span>
        </th>
        <th data-sort="orderType" style="padding: 12px 15px; text-align: left; background: #f8f9fa; color: #333; font-weight: 600; cursor: pointer; user-select: none;">
          医嘱类型 <span class="sort-icon">↕</span>
        </th>
        <th data-sort="createDate" style="padding: 12px 15px; text-align: left; background: #f8f9fa; color: #333; font-weight: 600; cursor: pointer; user-select: none;">
          创建时间 <span class="sort-icon">↕</span>
        </th>
        <th data-sort="daysPending" style="padding: 12px 15px; text-align: left; background: #f8f9fa; color: #333; font-weight: 600; cursor: pointer; user-select: none;">
          悬停天数 <span class="sort-icon">↕</span>
        </th>
      </tr>
    </thead>
    <tbody id="${containerId}-tbody">
    </tbody>
  </table>
  <div id="${containerId}-no-data" style="display: none; text-align: center; padding: 40px; color: #999;">
    没有找到符合条件的幽灵医嘱
  </div>
</div>

<style>
.ghost-table th.sort-asc .sort-icon::after { content: '↑'; }
.ghost-table th.sort-desc .sort-icon::after { content: '↓'; }
.ghost-table tbody tr:hover { background: #f8f9fa; }
.ghost-table td { padding: 12px 15px; text-align: left; border-bottom: 1px solid #eee; }
</style>

<script>
(function() {
  const containerId = '${containerId}';
  const rowsData = ${rowsJson};

  let currentSort = { field: 'daysPending', direction: 'desc' };
  let currentFilter = { text: '', orderType: '' };

  // 渲染表格
  function renderTable() {
    // 过滤
    let filtered = rowsData;
    if (currentFilter.text) {
      const searchText = currentFilter.text.toLowerCase();
      filtered = filtered.filter(row =>
        row.deptName.toLowerCase().includes(searchText) ||
        row.doctorName.toLowerCase().includes(searchText) ||
        row.orderId.toLowerCase().includes(searchText)
      );
    }
    if (currentFilter.orderType) {
      filtered = filtered.filter(row => row.orderType === currentFilter.orderType);
    }

    // 排序
    filtered.sort((a, b) => {
      let aVal = a[currentSort.field];
      let bVal = b[currentSort.field];

      // 如果是日期字段，用时间戳排序
      if (currentSort.field === 'createDate') {
        aVal = a.createTime;
        bVal = b.createTime;
      }

      if (typeof aVal === 'string') {
        return currentSort.direction === 'asc'
          ? aVal.localeCompare(bVal)
          : bVal.localeCompare(aVal);
      } else {
        return currentSort.direction === 'asc' ? aVal - bVal : bVal - aVal;
      }
    });

    // 更新计数
    document.getElementById(containerId + '-count').textContent = filtered.length;

    // 渲染行
    const tbody = document.getElementById(containerId + '-tbody');
    const noData = document.getElementById(containerId + '-no-data');

    if (filtered.length === 0) {
      tbody.innerHTML = '';
      noData.style.display = 'block';
      return;
    }

    noData.style.display = 'none';
    tbody.innerHTML = filtered.map(row => {
      const rateClass = row.daysPending > 14 ? 'high' : row.daysPending > 7 ? 'medium' : 'low';
      return '<tr>' +
        '<td>' + row.orderId + '</td>' +
        '<td>' + row.patientId + '</td>' +
        '<td>' + row.deptName + '</td>' +
        '<td>' + row.doctorName + '</td>' +
        '<td>' + row.orderType + '</td>' +
        '<td>' + row.createDate + '</td>' +
        '<td><span class="ghost-rate ' + rateClass + '">' + row.daysPending + '天</span></td>' +
        '</tr>';
    }).join('');
  }

  // 排序图标更新
  function updateSortIcons() {
    document.querySelectorAll('#' + containerId + ' th').forEach(th => {
      th.classList.remove('sort-asc', 'sort-desc');
      if (th.dataset.sort === currentSort.field) {
        th.classList.add(currentSort.direction === 'asc' ? 'sort-asc' : 'sort-desc');
      }
    });
  }

  // 绑定排序事件
  document.querySelectorAll('#' + containerId + ' th[data-sort]').forEach(th => {
    th.addEventListener('click', function() {
      const field = this.dataset.sort;
      if (currentSort.field === field) {
        currentSort.direction = currentSort.direction === 'asc' ? 'desc' : 'asc';
      } else {
        currentSort.field = field;
        currentSort.direction = 'asc';
      }
      updateSortIcons();
      renderTable();
    });
  });

  // 绑定搜索事件
  document.getElementById(containerId + '-filter').addEventListener('input', function() {
    currentFilter.text = this.value;
    renderTable();
  });

  // 绑定医嘱类型筛选
  document.getElementById(containerId + '-order-type').addEventListener('change', function() {
    currentFilter.orderType = this.value;
    renderTable();
  });

  // 初始渲染
  updateSortIcons();
  renderTable();
})();
</script>
`;
}
