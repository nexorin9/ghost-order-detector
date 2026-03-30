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
  try {
    const content = readFileSync(filepath, 'utf-8');
    if (!content || content.trim().length === 0) {
      throw new Error(`\u6587\u4ef6\u4e3a\u7a7a\u6216\u65e0\u6548\u5185\u5bb9: ${filepath}`);
    }
    const lines = content.trim().split('\n');

    if (lines.length < 2) {
      throw new Error(`\u6587\u4ef6\u4e2d\u6ca1\u6709\u6570\u636e\u884c\uff08\u53ea\u6709\u8868\u5934\uff09: ${filepath}`);
    }

    return lines.map((line, lineIndex) => {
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

      // 检查列数一致性
      if (lineIndex === 0) {
        // 表头不检查
      } else if (result.length !== lines[0].split(',').length) {
        throw new Error(`\u7b2c ${lineIndex + 1} \u884c\u5217\u6570\u4e0d\u4e00\u81f4\uff1a\u9884\u671f ${lines[0].split(',').length} \u5217\uff0c\u5b9e\u9645 ${result.length} \u5217`);
      }

      return result;
    });
  } catch (error) {
    if (error instanceof Error && error.message.includes('\u6587\u4ef6')) {
      throw error;
    }
    throw new Error(`\u89e3\u6790CSV\u6587\u4ef6\u5931\u8d25: ${filepath} - ${error instanceof Error ? error.message : String(error)}`);
  }
}

/**
 * 加载医嘱数据
 */
export async function loadOrders(filepath: string): Promise<Order[]> {
  const rows = await parseCSV(filepath);

  // 第一行是表头，跳过
  const header = rows[0];
  const dataRows = rows.slice(1);

  // 检查必需的表头
  const requiredHeaders = ['orderId', 'patientId', 'deptId', 'doctorId', 'orderType', 'createTime', 'status', 'expectedExecTime'];
  const missingHeaders = requiredHeaders.filter(h => !header.includes(h));
  if (missingHeaders.length > 0) {
    throw new Error(`\u533b\u5631\u6570\u636e\u6587\u4ef6\u7f3a\u5c11\u5fc5\u9700\u8868\u5934: ${missingHeaders.join(', ')}`);
  }

  // 解析表头索引
  const headerIndices: Record<string, number> = {};
  header.forEach((col, idx) => {
    headerIndices[col] = idx;
  });

  // 解析每行数据
  const orders: Order[] = dataRows.map((row, index) => {
    try {
      return {
        orderId: row[headerIndices['orderId']],
        patientId: row[headerIndices['patientId']],
        deptId: row[headerIndices['deptId']],
        doctorId: row[headerIndices['doctorId']],
        orderType: row[headerIndices['orderType']] as OrderType,
        createTime: row[headerIndices['createTime']],
        status: row[headerIndices['status']] as OrderStatus,
        expectedExecTime: row[headerIndices['expectedExecTime']]
      };
    } catch (error) {
      throw new Error(`\u89e3\u6790\u7b2c ${index + 2} \u884c\u533b\u5631\u6570\u636e\u5931\u8d25: ${error instanceof Error ? error.message : String(error)}`);
    }
  });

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

  // 检查必需的表头
  const requiredHeaders = ['executionId', 'orderId', 'execTime', 'execStatus', 'execDept'];
  const missingHeaders = requiredHeaders.filter(h => !header.includes(h));
  if (missingHeaders.length > 0) {
    throw new Error(`\u6267\u884c\u8bb0\u5f55\u6587\u4ef6\u7f3a\u5c11\u5fc5\u9700\u8868\u5934: ${missingHeaders.join(', ')}`);
  }

  // 解析表头索引
  const headerIndices: Record<string, number> = {};
  header.forEach((col, idx) => {
    headerIndices[col] = idx;
  });

  // 按 orderId 分组
  const executionMap = new Map<string, ExecutionRecord[]>();

  dataRows.forEach((row, index) => {
    try {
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
    } catch (error) {
      throw new Error(`\u89e3\u6790\u7b2c ${index + 2} \u884c\u6267\u884c\u8bb0\u5f55\u5931\u8d25: ${error instanceof Error ? error.message : String(error)}`);
    }
  });

  return executionMap;
}
