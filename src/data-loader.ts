/**
 * 数据读取模块
 * 负责读取和解析 CSV 格式的医嘱数据和执行记录
 */

import { readFileSync } from 'fs';
import { Order, ExecutionRecord, OrderStatus, OrderType } from './types.js';

/**
 * 解析 CSV 文件为二维数组
 */
export async function parseCSV(filepath: string): Promise<string[][]> {
  const content = readFileSync(filepath, 'utf-8');
  const lines = content.trim().split('\n');

  return lines.map(line => {
    const result: string[] = [];
    let current = '';
    let inQuotes = false;

    for (let i = 0; i < line.length; i++) {
      const char = line[i];

      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === ',' && !inQuotes) {
        result.push(current.trim());
        current = '';
      } else {
        current += char;
      }
    }
    result.push(current.trim());

    return result;
  });
}

/**
 * 加载医嘱数据
 */
export async function loadOrders(filepath: string): Promise<Order[]> {
  const rows = await parseCSV(filepath);

  // 第一行是表头，跳过
  const header = rows[0];
  const dataRows = rows.slice(1);

  // 解析表头索引
  const headerIndices: Record<string, number> = {};
  header.forEach((col, idx) => {
    headerIndices[col] = idx;
  });

  // 解析每行数据
  const orders: Order[] = dataRows.map(row => ({
    orderId: row[headerIndices['orderId']],
    patientId: row[headerIndices['patientId']],
    deptId: row[headerIndices['deptId']],
    doctorId: row[headerIndices['doctorId']],
    orderType: row[headerIndices['orderType']] as OrderType,
    createTime: row[headerIndices['createTime']],
    status: row[headerIndices['status']] as OrderStatus,
    expectedExecTime: row[headerIndices['expectedExecTime']]
  }));

  return orders;
}

/**
 * 加载执行记录
 * 返回 Map，key 为 orderId，value 为该医嘱的执行记录数组
 */
export async function loadExecutions(filepath: string): Promise<Map<string, ExecutionRecord[]>> {
  const rows = await parseCSV(filepath);

  // 第一行是表头，跳过
  const header = rows[0];
  const dataRows = rows.slice(1);

  // 解析表头索引
  const headerIndices: Record<string, number> = {};
  header.forEach((col, idx) => {
    headerIndices[col] = idx;
  });

  // 按 orderId 分组
  const executionMap = new Map<string, ExecutionRecord[]>();

  dataRows.forEach(row => {
    const record: ExecutionRecord = {
      executionId: row[headerIndices['executionId']],
      orderId: row[headerIndices['orderId']],
      execTime: row[headerIndices['execTime']],
      execStatus: row[headerIndices['execStatus']] as 'success' | 'failed' | 'partial',
      execDept: row[headerIndices['execDept']]
    };

    if (!executionMap.has(record.orderId)) {
      executionMap.set(record.orderId, []);
    }
    executionMap.get(record.orderId)!.push(record);
  });

  return executionMap;
}
