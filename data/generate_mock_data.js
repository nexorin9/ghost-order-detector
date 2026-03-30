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
const DEPT_GHOST_RATES = {
    D01: 0.22, // 内科 - 最高
    D02: 0.18, // 外科
    D03: 0.15, // 儿科
    D04: 0.12, // 妇产科
    D05: 0.08, // 急诊科 - 最低
};
// 生成随机ID
function generateId(prefix, index) {
    return `${prefix}${String(index).padStart(5, '0')}`;
}
// 生成随机日期（过去30天内）
function generateRandomDate(daysAgo) {
    const now = new Date();
    const pastDate = new Date(now.getTime() - daysAgo * 24 * 60 * 60 * 1000);
    // 添加随机小时（0-23）
    pastDate.setHours(Math.floor(Math.random() * 24));
    pastDate.setMinutes(Math.floor(Math.random() * 60));
    return pastDate;
}
// 生成随机患者ID
function generatePatientId() {
    return `P${String(Math.floor(Math.random() * 900000) + 100000).padStart(6, '0')}`;
}
// 高斯分布随机数（用于生成更真实的时间分布）
function gaussianRandom(mean, std) {
    const u = 1 - Math.random();
    const v = Math.random();
    const z = Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
    return mean + z * std;
}
// 主生成函数
function generateMockData() {
    const orders = [];
    const executions = [];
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
        }
        else {
            // 15%概率随机选择其他科室医生
            doctor = DOCTORS[Math.floor(Math.random() * DOCTORS.length)];
        }
        const orderType = ORDER_TYPES[Math.floor(Math.random() * ORDER_TYPES.length)];
        // 根据科室幽灵率决定是否是幽灵医嘱
        const isGhost = Math.random() < DEPT_GHOST_RATES[dept.id];
        // 生成创建时间：幽灵医嘱用宽分布（>7天），正常医嘱用窄分布（近期为主）
        // 非幽灵的pending订单必须保证<3天（不属于幽灵）
        let daysAgo;
        let createTime;
        if (isGhost) {
            // 幽灵医嘱：创建时间 > 7 天（确保被幽灵检测器识别）
            // 使用宽高斯分布偏向更旧的订单，模拟长期未处理
            daysAgo = Math.max(8, Math.round(gaussianRandom(12, 4)));
            createTime = generateRandomDate(daysAgo);
        }
        else {
            // 正常医嘱：时间分布更有层次感（不是均匀的）
            // 大部分近期（1-7天），少部分较旧（8-15天），模拟工作节奏
            const roll = Math.random();
            if (roll < 0.60) {
                // 60% 近期订单：1-5 天
                daysAgo = Math.max(1, Math.round(gaussianRandom(3, 1.5)));
            }
            else if (roll < 0.85) {
                // 25% 中期订单：6-10 天
                daysAgo = Math.max(6, Math.round(gaussianRandom(8, 1.5)));
            }
            else {
                // 15% 较旧订单：11-15 天（但会正常执行或取消）
                daysAgo = Math.max(11, Math.round(gaussianRandom(13, 1.5)));
            }
            createTime = generateRandomDate(daysAgo);
        }
        // 预期执行时间（创建后1-3天）
        let expectedDaysLater = Math.floor(Math.random() * 3) + 1;
        let expectedExecTime = new Date(createTime.getTime() + expectedDaysLater * 24 * 60 * 60 * 1000);
        if (isGhost) {
            // 幽灵医嘱：状态为pending，创建时间>7天，无执行记录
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
        }
        else {
            // 正常医嘱：92%执行，4%取消，4% pending（但创建时间<3天，不属于幽灵）
            const statusRoll = Math.random();
            const status = statusRoll < 0.92 ? 'executed' : (statusRoll < 0.96 ? 'cancelled' : 'pending');
            // 非幽灵的pending订单必须确保createTime很新（<=3天），且expectedExecTime同步更新
            if (status === 'pending') {
                daysAgo = Math.floor(Math.random() * 3) + 1; // 1-3天
                createTime = generateRandomDate(daysAgo);
                const newExpectedDaysLater = Math.floor(Math.random() * 3) + 1;
                expectedExecTime = new Date(createTime.getTime() + newExpectedDaysLater * 24 * 60 * 60 * 1000);
            }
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
    // 按科室统计幽灵率
    const deptStats = {};
    const deptNames = { D01: '内科', D02: '外科', D03: '儿科', D04: '妇产科', D05: '急诊科' };
    orders.slice(1).forEach(line => {
        const fields = line.split(',');
        const deptId = fields[2];
        if (!deptStats[deptId])
            deptStats[deptId] = { total: 0, ghost: 0 };
        deptStats[deptId].total++;
        if (fields[6] === 'pending')
            deptStats[deptId].ghost++;
    });
    const ghostCount = Object.values(deptStats).reduce((sum, s) => sum + s.ghost, 0);
    const totalCount = Object.values(deptStats).reduce((sum, s) => sum + s.total, 0);
    console.log(`生成完成：`);
    console.log(`- 医嘱数据：${totalCount} 条 -> ${ordersPath}`);
    console.log(`- 执行记录：${executions.length - 1} 条 -> ${executionsPath}`);
    console.log(`- 幽灵医嘱数：${ghostCount} (${(ghostCount / totalCount * 100).toFixed(1)}%)`);
    console.log(`各科室幽灵率分布：`);
    Object.entries(deptStats).forEach(([dept, stats]) => {
        const target = (DEPT_GHOST_RATES[dept] * 100).toFixed(0);
        const actual = (stats.ghost / stats.total * 100).toFixed(1);
        console.log(`  ${deptNames[dept]}(${dept}): ${actual}% (目标 ${target}%)`);
    });
}
// 加权随机选择
function weightedRandom(weights) {
    const total = weights.reduce((a, b) => a + b, 0);
    let random = Math.random() * total;
    for (let i = 0; i < weights.length; i++) {
        random -= weights[i];
        if (random <= 0)
            return i;
    }
    return weights.length - 1;
}
// 运行
generateMockData();
