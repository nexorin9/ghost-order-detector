/**
 * CLI 命令行入口
 * 使用 commander.js 实现命令行参数解析
 */

import { Command } from 'commander';
import { existsSync, readFileSync } from 'fs';
import { loadOrders, loadExecutions } from './data-loader.js';
import { detectGhostOrders } from './ghost-detector.js';
import { aggregateByDept, aggregateByDoctor, sortByGhostRate } from './aggregator.js';
import { Order, GhostOrderResult, AggregatedStats, DoctorStats, ExecutionRecord } from './types.js';
import { generateHTMLReport } from './report-generator.js';

/**
 * 配置文件接口
 */
export interface Config {
  defaultDaysThreshold: number;
  defaultOutputPath: string;
  deptNames: Record<string, string>;
  doctorNames: Record<string, string>;
}

/**
 * 默认配置
 */
const DEFAULT_CONFIG: Config = {
  defaultDaysThreshold: 7,
  defaultOutputPath: './report.html',
  deptNames: {},
  doctorNames: {}
};

/**
 * 加载配置文件
 */
export function loadConfig(configPath: string = 'config.json'): Config {
  if (!existsSync(configPath)) {
    return DEFAULT_CONFIG;
  }

  try {
    const content = readFileSync(configPath, 'utf-8');
    const config = JSON.parse(content) as Partial<Config>;

    // 合并配置，缺失字段使用默认值
    return {
      defaultDaysThreshold: config.defaultDaysThreshold ?? DEFAULT_CONFIG.defaultDaysThreshold,
      defaultOutputPath: config.defaultOutputPath ?? DEFAULT_CONFIG.defaultOutputPath,
      deptNames: config.deptNames ?? DEFAULT_CONFIG.deptNames,
      doctorNames: config.doctorNames ?? DEFAULT_CONFIG.doctorNames
    };
  } catch (error) {
    console.warn(`警告：配置文件读取失败 ${configPath}，使用默认配置`);
    console.warn(`详细信息: ${error instanceof Error ? error.message : String(error)}`);
    return DEFAULT_CONFIG;
  }
}

export interface CliResult {
  orders: Order[];
  ghostOrders: GhostOrderResult[];
  deptStats: AggregatedStats[];
  doctorStats: DoctorStats[];
  thresholdDays: number;
  generatedAt: string;
}

/**
 * 验证命令行参数
 */
export function validateArgs(args: {
  input: string;
  executions: string;
  days: number;
  output: string;
}): void {
  // 检查输入文件是否存在
  if (!existsSync(args.input)) {
    console.error(`错误：文件不存在 - ${args.input}`);
    console.error('提示：请检查文件路径是否正确，或使用 --input 指定正确的数据文件');
    process.exit(1);
  }

  // 检查执行记录文件是否存在
  if (!existsSync(args.executions)) {
    console.error(`错误：执行记录文件不存在 - ${args.executions}`);
    console.error('提示：请检查执行记录文件路径是否正确，或使用 --executions 指定正确的数据文件');
    process.exit(1);
  }

  // 检查天数参数范围
  if (args.days < 1 || args.days > 365) {
    console.error('错误：天数参数必须在 1-365 之间');
    console.error('提示：请使用 -d/--days 指定1到100天之间的值');
    process.exit(1);
  }
}

/**
 * 运行 CLI 主流程
 */
export async function run(args: {
  input: string;
  executions: string;
  days: number;
  output: string;
  json?: boolean;
}): Promise<CliResult | null> {
  // 验证参数
  validateArgs(args);

  console.log('开始处理...');

  let orders: Order[] = [];
  let executions: Map<string, ExecutionRecord[]> = new Map();

  // 1. 加载医嘱数据
  console.log(`[1/5] 加载医嘱数据: ${args.input}`);
  try {
    orders = await loadOrders(args.input);
    console.log(`    总医嘱量: ${orders.length}`);
  } catch (error) {
    console.error('错误：医嘱数据文件格式错误');
    console.error(`详细信息: ${error instanceof Error ? error.message : String(error)}`);
    console.error('提示：请确保CSV文件包含正确的表头：orderId,patientId,deptId,doctorId,orderType,createTime,status,expectedExecTime');
    process.exit(1);
  }

  // 2. 加载执行记录
  console.log(`[2/5] 加载执行记录: ${args.executions}`);
  try {
    executions = await loadExecutions(args.executions);
    console.log(`    有执行记录的医嘱: ${executions.size}`);
  } catch (error) {
    console.error('错误：执行记录文件格式错误');
    console.error(`详细信息: ${error instanceof Error ? error.message : String(error)}`);
    console.error('提示：请确保CSV文件包含正确的表头：executionId,orderId,execTime,execStatus,execDept');
    process.exit(1);
  }

  // 3. 检测幽灵医嘱
  console.log(`[3/5] 检测幽灵医嘱 (阈值: ${args.days}天)`);
  const ghostOrders = detectGhostOrders(orders, executions, args.days);
  console.log(`    幽灵医嘱量: ${ghostOrders.length}`);

  // 4. 统计聚合
  console.log('[4/5] 统计聚合...');
  let deptStats = aggregateByDept(orders, ghostOrders);
  let doctorStats = aggregateByDoctor(orders, ghostOrders);
  deptStats = sortByGhostRate(deptStats);
  doctorStats = sortByGhostRate(doctorStats);
  console.log(`    科室统计: ${deptStats.length} 个科室`);
  console.log(`    医生统计: ${doctorStats.length} 名医生`);

  // 5. 生成报告
  const generatedAt = new Date().toISOString();
  console.log('[5/5] 生成报告...');

  if (args.json) {
    // JSON 输出模式
    const result: CliResult = {
      orders,
      ghostOrders,
      deptStats,
      doctorStats,
      thresholdDays: args.days,
      generatedAt
    };
    console.log('\n=== JSON 输出 ===');
    console.log(JSON.stringify(result, null, 2));
    return result;
  } else {
    // HTML 报告模式
    try {
      const html = generateHTMLReport({
        deptStats,
        doctorStats,
        trendData: [],
        ghostOrders,
        thresholdDays: args.days,
        generatedAt
      });

      const { writeFileSync } = await import('fs');
      writeFileSync(args.output, html, 'utf-8');
      console.log(`    报告已生成: ${args.output}`);
    } catch (error) {
      console.error('错误：生成HTML报告时出错');
      console.error(`详细信息: ${error instanceof Error ? error.message : String(error)}`);
      process.exit(1);
    }
  }

  // 打印摘要
  const topDept = deptStats[0];
  const topDoctor = doctorStats[0];
  console.log('\n=== 摘要 ===');
  console.log(`幽灵率最高科室: ${topDept?.deptName} (${topDept?.ghostRate}%)`);
  console.log(`幽灵率最高医生: ${topDoctor?.doctorName} (${topDoctor?.ghostRate}%)`);

  return null;
}

/**
 * 创建 CLI 程序
 */
export function createCli(): Command {
  const program = new Command();

  // 加载配置文件
  const config = loadConfig();

  program
    .name('ghost-order-detector')
    .description(`
幽灵医嘱检测器 - Ghost Order Detector
自动识别长期未执行的'幽灵医嘱'，按科室/医生统计幽灵率，生成HTML可视化报告和CLI工具

使用场景：医务科核查长期未执行医嘱、信息科监管数据质控、集成平台报表等

配置文件：支持通过 config.json 设置默认参数（命令行参数优先级高于配置文件）
    `.trim())
    .version('1.0.0');

  program
    .option('-i, --input <path>', '医嘱数据文件路径（CSV格式）', 'data/orders.csv')
    .option('-e, --executions <path>', '执行记录文件路径（CSV格式，默认 data/executions.csv）', 'data/executions.csv')
    .option('-d, --days <number>', `幽灵医嘱判定天数阈值（默认 ${config.defaultDaysThreshold}天，范围 1-365）`, String(config.defaultDaysThreshold))
    .option('-o, --output <path>', `HTML 报告输出路径（默认 ${config.defaultOutputPath}）`, config.defaultOutputPath)
    .option('--json', '输出 JSON 格式结果（不生成 HTML）', false)
    .option('-c, --config <path>', '配置文件路径（默认 config.json）', 'config.json');

  // 添加详细的使用说明
  program.addHelpText('after', `
配置文件示例 (config.json):
{
  "defaultDaysThreshold": 7,
  "defaultOutputPath": "./report.html",
  "deptNames": {"D001": "内科", "D002": "外科"},
  "doctorNames": {"DOC001": "张医生", "DOC002": "李医生"}
}

示例用法:
  ghost-order-detector -i data/orders.csv -e data/executions.csv -d 7 -o report.html
  ghost-order-detector --json
  ghost-order-detector -i my_orders.csv -d 14

输出说明:
  - 默认输出HTML报告，包含科室幽灵率排名、医生幽灵率排名、幽灵医嘱明细表等
  - --json 输出模式结果，供其他系统集成使用
  - 配置文件中的默认值可被命令行参数覆盖

错误处理:
  - 文件不存在: 请检查文件路径
  - 数据格式错误: 请确保CSV表头包含必要字段
  - 天数超范围: 请使用1-365之间的值
    `.trim());

  program.action(async (opts) => {
    const args = {
      input: opts.input,
      executions: opts.executions,
      days: parseInt(opts.days, 10),
      output: opts.output,
      json: opts.json
    };

    try {
      await run(args);
    } catch (error) {
      console.error('执行出错:', error instanceof Error ? error.message : error);
      process.exit(1);
    }
  });

  return program;
}

// 直接运行时执行
const program = createCli();
program.parse(process.argv);