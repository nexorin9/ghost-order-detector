/**
 * 模块导出 - 供其他项目调用
 */

export { loadOrders, loadExecutions } from './data-loader.js';
export { detectGhostOrders, getDaysSince, hasExecuted } from './ghost-detector.js';
export {
  aggregateByDept,
  aggregateByDoctor,
  calculateGhostRate,
  sortByGhostRate
} from './aggregator.js';
export { generateHTMLReport } from './report-generator.js';
export { run, validateArgs, createCli, type CliResult } from './cli.js';
export type {
  Order,
  ExecutionRecord,
  GhostOrderResult,
  DoctorStats,
  AggregatedStats,
  TrendPoint,
  ReportParams,
  Config
} from './types.js';
