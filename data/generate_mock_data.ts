/**
 * 模拟数据生成器
 * 生成1000条医嘱和对应的执行记录
 */

import { writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

// 科室配置
const DEPARTMENTS = [
  { id: 'D01', name: '内科' },
  { id: 'D02', name: '外科' },
  { id: 'D03', name: '儿科' },
  { id: 'D04', name: '妇产科' },
  { id: 'D05', name: '急诊科' },
];

// 医生配置（每人负责一个科室，但可以跨科开医嘱）
const DOCTORS = [
  { id: 'DOC001', name: '张医生', deptId: 'D01' },
  { id: 'DOC002', name: '李医生', deptId: 'D01' },
  { id: 'DOC003', name: '王医生', deptId: 'D02' },
  { id: 'DOC004', name: '赵医生', deptId: 'D02' },
  { id: 'DOC005', name: '刘医生', deptId: 'D03' },
  { id: 'DOC006', name: '陈医生', deptId: 'D03' },
  { id: 'DOC007', name: '黄医生', deptId: 'D04' },
  { id: 'DOC008', name: '周医生', deptId: 'D04' },
  { id: 'DOC009', name: '吴医生', deptId: 'D05' },
  { id: 'DOC010', name: '徐医生', deptId: 'D05' },
];

// 医嘱类型
const ORDER_TYPES = ['药品医嘱', '检查医嘱', '护理医嘱', '膳食医嘱'];

// 各科室幽灵率配置（急诊科最低，内科最高）
const DEPT_GHOST_RATES: Record<string, number> = {
  D01: 0.22, // 内科 - 最高
  D02: 0.18, // 外科
  D03: 0.15, // 儿科
  D04: 0.12, // 妇产科
  D05: 0.08, // 急诊科 - 最低
};

// 生成随机ID
function generateId(prefix: string, index: number): string {
  return `${prefix}${String(index).padStart(5, '0')}`;
}

// 生成随机日期（过去30天内）
function generateRandomDate(daysAgo: number): Date {
  const now = new Date();
  const pastDate = new Date(now.getTime() - daysAgo * 24 * 60 * 60 * 1000);
  // 添加随机小时（0-23）
  pastDate.setHours(Math.floor(Math.random() * 24));
  pastDate.setMinutes(Math.floor(Math.random() * 60));
  return pastDate;
}

// 生成随机患者ID
function generatePatientId(): string {
  return `P${String(Math.floor(Math.random() * 900000) + 100000).padStart(6, '0')}`;
}

// 高斯分布随机数（用于生成更真实的时间分布）
function gaussianRandom(mean: number, std: number): number {
  const u = 1 - Math.random();
  const v = Math.random();
  const z = Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
  return mean + z * std;
}

// 主生成函数
function generateMockData() {
  const orders: string[] = [];
  const executions: string[] = [];

  // CSV表头
  orders.push('orderId,patientId,deptId,doctorId,orderType,createTime,status,expectedExecTime');
  executions.push('executionId,orderId,execTime,execStatus,execDept');

  let orderIndex = 1;
  let execIndex = 1;
  const now = new Date();

  // 生成1000条医嘱
  for (let i = 0; i < 1000; i++) {
    const orderId = generateId('ORD', orderIndex++);
    const patientId = generatePatientId();

    // 按权重分配科室（急诊科医嘱少一些）
    const deptWeights = [0.22, 0.22, 0.18, 0.18, 0.20];
    const deptIndex = weightedRandom(deptWeights);
    const dept = DEPARTMENTS[deptIndex];

    // 分配医生（在负责本科室的基础上，偶尔跨科）
    let doctor;
    if (Math.random() < 0.85) {
      // 85%概率选择本科室医生
      doctor = DOCTORS.find(d => d.deptId === dept.id) || DOCTORS[0];
    } else {
      // 15%概率随机选择其他科室医生
      doctor = DOCTORS[Math.floor(Math.random() * DOCTORS.length)];
    }

    const orderType = ORDER_TYPES[Math.floor(Math.random() * ORDER_TYPES.length)];

    // 生成创建时间（使用高斯分布，让数据更真实）
    // 大部分医嘱集中在近几天，少部分较旧
    const daysAgo = Math.max(1, Math.round(gaussianRandom(7, 5)));
    const createTime = generateRandomDate(daysAgo);

    // 预期执行时间（创建后1-3天）
    const expectedDaysLater = Math.floor(Math.random() * 3) + 1;
    const expectedExecTime = new Date(createTime.getTime() + expectedDaysLater * 24 * 60 * 60 * 1000);

    // 根据科室幽灵率决定是否是幽灵医嘱
    const isGhost = Math.random() < DEPT_GHOST_RATES[dept.id];

    if (isGhost) {
      // 幽灵医嘱：状态为pending，且创建时间>7天
      orders.push([
        orderId,
        patientId,
        dept.id,
        doctor.id,
        orderType,
        createTime.toISOString(),
        'pending',
        expectedExecTime.toISOString()
      ].join(','));
    } else {
      // 正常医嘱：可能被执行或取消
      const status = Math.random() < 0.92 ? 'executed' : (Math.random() < 0.5 ? 'cancelled' : 'pending');
      orders.push([
        orderId,
        patientId,
        dept.id,
        doctor.id,
        orderType,
        createTime.toISOString(),
        status,
        expectedExecTime.toISOString()
      ].join(','));

      // 如果已执行，生成执行记录
      if (status === 'executed') {
        // 执行时间在创建后1-5天内
        const execDaysLater = Math.floor(Math.random() * 5) + 1;
        const execTime = new Date(createTime.getTime() + execDaysLater * 24 * 60 * 60 * 1000);
        executions.push([
          generateId('EXEC', execIndex++),
          orderId,
          execTime.toISOString(),
          'success',
          dept.id
        ].join(','));
      }
    }
  }

  // 写入文件
  const ordersPath = join(__dirname, 'orders.csv');
  const executionsPath = join(__dirname, 'executions.csv');

  writeFileSync(ordersPath, orders.join('\n'), 'utf-8');
  writeFileSync(executionsPath, executions.join('\n'), 'utf-8');

  console.log(`生成完成：`);
  console.log(`- 医嘱数据：${orders.length - 1} 条 -> ${ordersPath}`);
  console.log(`- 执行记录：${executions.length - 1} 条 -> ${executionsPath}`);

  // 统计幽灵率
  const ghostCount = orders.slice(1).filter(line => {
    const fields = line.split(',');
    return fields[6] === 'pending';
  }).length;
  console.log(`- 幽灵医嘱数：${ghostCount} (${(ghostCount / (orders.length - 1) * 100).toFixed(1)}%)`);
}

// 加权随机选择
function weightedRandom(weights: number[]): number {
  const total = weights.reduce((a, b) => a + b, 0);
  let random = Math.random() * total;
  for (let i = 0; i < weights.length; i++) {
    random -= weights[i];
    if (random <= 0) return i;
  }
  return weights.length - 1;
}

// 运行
generateMockData();