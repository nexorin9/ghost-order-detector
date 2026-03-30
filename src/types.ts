/**
 * 医嘱数据模型
 */

// 医嘱状态
export type OrderStatus = 'pending' | 'executed' | 'cancelled';

// 医嘱类型
export type OrderType = '药品医嘱' | '检查医嘱' | '护理医嘱' | '膳食医嘱';

/**
 * 医嘱记录
 */
export interface Order {
  orderId: string;           // 医嘱ID
  patientId: string;         // 患者ID
  deptId: string;           // 科室ID
  doctorId: string;          // 医生ID
  orderType: OrderType;      // 医嘱类型
  createTime: string;       // 创建时间 (ISO格式)
  status: OrderStatus;      // 状态
  expectedExecTime: string; // 预期执行时间 (ISO格式)
}

/**
 * 执行记录
 */
export interface ExecutionRecord {
  executionId: string;       // 执行记录ID
  orderId: string;           // 关联的医嘱ID
  execTime: string;          // 执行时间 (ISO格式)
  execStatus: 'success' | 'failed' | 'partial';  // 执行状态
  execDept: string;          // 执行科室
}

/**
 * 幽灵医嘱结果
 */
export interface GhostOrderResult {
  orderId: string;          // 医嘱ID
  patientId: string;         // 患者ID
  deptId: string;           // 科室ID
  doctorId: string;          // 医生ID
  createTime: string;       // 创建时间
  daysPending: number;      // 悬停天数
  orderType: OrderType;     // 医嘱类型
}

/**
 * 医生统计数据
 */
export interface DoctorStats {
  doctorId: string;
  doctorName: string;
  deptId: string;
  totalOrders: number;
  ghostOrders: number;
  ghostRate: number;        // 幽灵率 (0-1)
}

/**
 * 科室聚合统计数据
 */
export interface AggregatedStats {
  deptId: string;
  deptName: string;
  totalOrders: number;
  ghostOrders: number;
  ghostRate: number;        // 幽灵率 (0-1)
  doctors: DoctorStats[];
  // 雷达图专用字段
  executionRate?: number;    // 执行率 (0-100)
  avgExecutionDays?: number; // 平均执行天数
  longTermOrderRatio?: number; // 长期医嘱占比 (0-100)
  // 内部使用（雷达图归一化）
  _normalizedOrders?: number;
}

/**
 * 趋势数据点
 */
export interface TrendPoint {
  date: string;              // 日期 (YYYY-MM-DD)
  deptId: string;
  deptName: string;
  ghostRate: number;
  totalOrders: number;
  ghostOrders: number;
}

/**
 * 报告参数
 */
export interface ReportParams {
  deptStats: AggregatedStats[];
  doctorStats: DoctorStats[];
  trendData: TrendPoint[];
  ghostOrders: GhostOrderResult[];
  thresholdDays: number;
  generatedAt: string;
  config?: Config;
}

/**
 * 配置文件
 */
export interface Config {
  defaultDaysThreshold: number;
  defaultOutputPath: string;
  deptNames: Record<string, string>;
  doctorNames: Record<string, string>;
}