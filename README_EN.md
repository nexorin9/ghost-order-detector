# Ghost Order Detector

## Project Overview

Ghost Order Detector is a tool for automatically identifying long-unexecuted medical orders (commonly known as "ghost orders") in Hospital Information Systems (HIS). By analyzing HIS order data and execution records, it calculates ghost order rates by department and physician, generating intuitive HTML visualization reports to help the medical affairs department optimize workflows and reduce medical risks.

## Features

- **Data Import**: Supports CSV format for order data and execution records
- **Ghost Order Detection**: Automatically identifies long-unexecuted orders based on time thresholds
- **Multi-dimensional Statistics**: Aggregates and analyzes by department, physician, order type, and other dimensions
- **Visual Reports**: Generates HTML reports with multiple chart types (bar charts, line charts, radar charts, pie charts, etc.)
- **CLI Tool**: Command-line operation for easy integration into existing workflows
- **JSON Output**: Supports structured JSON output for integration with other systems

## Quick Start

This section helps you get started with Ghost Order Detector in 3 minutes.

### One-command Run

```bash
npm install && npm run build && node dist/cli.js
```

### Expected Output

Upon successful execution, `report.html` will be generated in the current directory, and key statistics will be output to the command line:

```
[1/6] Loading order data...
[2/6] Loading execution records...
[3/6] Detecting ghost orders (threshold: 7 days)...
[4/6] Aggregating by department...
[5/6] Aggregating by physician...
[6/6] Generating HTML report...

✅ Report generated: report.html

📊 Key Findings:
   • Total orders: 1000
   • Ghost orders: 152
   • Average ghost rate: 15.2%
   • Highest ghost rate department: Internal Medicine (23.5%)
   • Highest ghost rate physician: Zhang San/Internal Medicine (28.6%)

📈 Report contains:
   • Top 5 departments by ghost rate
   • Top 10 physicians by ghost rate
   • Ghost rate trend line chart
   • Multi-dimensional department radar chart
   • Order type distribution pie chart
   • Ghost order detail table (sortable/filterable)
   • Top 10 highlight cards
```

### Report Preview Guide

After opening the generated `report.html`, you will see the following visualizations:

| Module | Location | Description |
|--------|----------|-------------|
| KPI Summary | Top of page | 4 large number cards: total orders, ghost orders, average ghost rate, departments involved |
| Department Ghost Rate Ranking | Top-left | Horizontal bar chart showing top 5 departments with highest ghost rates, red color indicates areas needing attention |
| Physician Ghost Rate Ranking | Top-right | Horizontal bar chart colored by department, showing top 10 physicians with highest ghost rates |
| Ghost Rate Trend Chart | Middle section | Line chart showing ghost rate trends by department over the past 30 days |
| Department Radar Chart | Bottom-left | Multi-dimensional radar chart comparing 5 indicators across departments |
| Order Type Pie Chart | Bottom-right | Pie chart showing distribution of ghost orders by type |
| Top 10 Highlight Cards | Middle of page | Details of the 10 orders with longest pending time |
| Ghost Order Detail Table | Bottom of page | Complete sortable and filterable list of all ghost orders |

### Next Steps

- View detailed help: `node dist/cli.js --help`
- Customize threshold: `node dist/cli.js -d 14` (14 days unexecuted = ghost order)
- Output JSON for system integration: `node dist/cli.js --json`

---

## Usage

### Installation

```bash
npm install
npm run build
```

### Command Line Usage

```bash
# Default parameters
node dist/cli.js

# Specify data and threshold
node dist/cli.js -i data/orders.csv -e data/executions.csv -d 7 -o report.html

# Output JSON format
node dist/cli.js -i data/orders.csv -e data/executions.csv --json

# View help
node dist/cli.js --help
```

### Command Line Parameters

Ghost Order Detector supports the following command line parameters:

| Short | Full Parameter | Description | Default | Example |
|-------|----------------|-------------|---------|---------|
| `-i` | `--input` | Path to order data file, supports relative and absolute paths. File format is CSV, must contain key fields such as `orderId`, `createTime`, `status` | `data/orders.csv` | `-i ./his_orders.csv` |
| `-e` | `--executions` | Path to execution record file, records execution status of each order. Program can still run if file does not exist or is empty (will use `status` field for ghost order detection) | `data/executions.csv` | `-e ./his_executions.csv` |
| `-d` | `--days` | Ghost order detection threshold in days. Orders with creation time exceeding this threshold from current time and status still `pending` are classified as ghost orders. Range: 1-365 | `7` | `-d 14` |
| `-o` | `--output` | Output path for HTML visualization report. Program generates a complete report file at this path | `./report.html` | `-o ./GhostRateReport.html` |
| `--json` | N/A | When this parameter is specified, program skips HTML report generation and prints structured JSON to stdout (includes department statistics, physician statistics, ghost order details, etc.) | `false` | `--json` |
| `-c` | `--config` | Path to configuration file. Configuration file can set default parameters (department name mappings, physician name mappings, default threshold, etc.). Command line parameters have higher priority than configuration file | None | `-c ./config.json` |
| `-h` | `--help` | Display complete help information including all parameter descriptions and usage examples | - | `-h` |
| `-v` | `--version` | Display program version number | - | `-v` |

**Parameter Priority**: Command line parameters > Configuration file defaults > Built-in defaults.

**Ghost Rate Calculation**:
```
Ghost Rate = Ghost Order Count / Total Order Count (department or physician) × 100%
```
Higher ghost rate indicates lower workflow efficiency for that department/physician, or potential management issues requiring attention.

## Data Format Specification

### orders.csv (Order Data)

| Field | Type | Required | Description | Example |
|-------|------|----------|-------------|---------|
| orderId | string | Yes | Unique order identifier, recommend using original business primary key from HIS | `ORD20260301001` |
| patientId | string | Yes | Unique patient identifier (if anonymization is needed, use anonymized code) | `PAT001` |
| deptId | string | Yes | Department ID, needs to be used with `deptNames` mapping in `config.json` | `DEPT01` |
| doctorId | string | Yes | Physician ID, needs to be used with `doctorNames` mapping in `config.json` | `DOC001` |
| orderType | string | Yes | Order type, value range: `medication`/`examination`/`nursing`/`diet` | `medication` |
| createTime | string | Yes | Order creation time, format: `YYYY-MM-DD HH:mm:ss` | `2026-03-01 09:30:00` |
| status | string | Yes | Current order status, value range: `pending`, `completed`, `cancelled` | `pending` |
| expectedExecTime | string | No | Expected execution time, same format as `createTime` | `2026-03-01 14:00:00` |

**Important Notes**:
- Orders with `status` = `pending` and creation time exceeding the threshold days will be classified as ghost orders
- Even if execution records exist in `executions.csv`, orders still with `status` = `pending` will be included in ghost order detection
- Date format must strictly follow `YYYY-MM-DD HH:mm:ss`, otherwise parsing will fail

### executions.csv (Execution Records)

| Field | Type | Required | Description | Example |
|-------|------|----------|-------------|---------|
| executionId | string | Yes | Unique execution record identifier | `EXEC001` |
| orderId | string | Yes | Associated order ID, must correspond to `orderId` in `orders.csv` | `ORD20260301001` |
| execTime | string | Yes | Execution time, format: `YYYY-MM-DD HH:mm:ss` | `2026-03-01 10:15:00` |
| execStatus | string | No | Execution status, such as `completed`, `partial`, etc. | `completed` |
| execDept | string | No | Execution department ID | `DEPT01` |

**Important Notes**:
- `executions.csv` is optional; if not provided, the program will only determine ghost orders based on the `status` field in `orders.csv`
- One order can have multiple execution records (e.g., recurring orders executed in portions)
- Presence of execution records does not equal the order being marked as `completed` — in some HIS systems, `status` may remain `pending` even after execution records are written

## Report Interpretation Guide

The generated HTML report contains multiple visualization modules. The meaning of each module is as follows:

### Summary Section (KPI Cards)

| Metric | Description | How to Interpret |
|--------|-------------|------------------|
| Total Orders | Number of all orders within analysis scope | Reflects business volume during the statistical period |
| Ghost Orders | Number of orders classified as ghost orders | Higher number indicates greater workflow issues needing attention |
| Average Ghost Rate | Proportion of ghost orders to total orders (global) | Reference value: normally below 10% is acceptable; above 20% requires focused attention |
| Departments Involved | Number of departments with ghost orders | Quick判断问题是局部还是全局性 |

### Department Ghost Rate Ranking (Horizontal Bar Chart)

- **Chart Meaning**: One bar per department, longer bar = higher ghost rate
- **Color Meaning**: Green = low ghost rate (< 10%), Yellow = moderate (10%-20%), Red = too high (> 20%)
- **Hover Info**: Shows total orders, ghost orders, ghost rate, and physician details for that department
- **Purpose**: Help medical affairs department quickly identify departments requiring focused supervision

### Physician Ghost Rate Ranking (Horizontal Bar Chart, Colored by Department)

- **Chart Meaning**: One bar per physician, longer bar = higher ghost rate
- **Color Grouping**: Different colors represent different departments, facilitating cross-department comparison
- **Hover Info**: Shows physician's department, ghost order count, total order count
- **Purpose**: Compare physician performance within departments or across departments

### Ghost Rate Trend Line Chart

- **Chart Meaning**: X-axis = time (by day/week), Y-axis = ghost rate, one line per department
- **Multi-series**: One line per department, can visually see ghost rate trends over time
- **Data Filtering**: Supports box selection zoom, can focus on specific time periods
- **Purpose**: Determine if ghost rate is continuously worsening or improving, observe effectiveness of improvement measures

### Department Radar Chart

- **Chart Meaning**: One radar per department, uses polygon area and shape to comprehensively display multiple dimensions
- **Five Dimensions**:
  - Ghost rate (lower is better)
  - Execution rate (higher is better)
  - Average execution days (shorter is better)
  - Total order volume (reflects business volume)
  - Long-term order proportion (proportion of long-unexecuted orders to total orders in that department)
- **Purpose**: Comprehensively evaluate department workflow efficiency, identify weak points

### Order Type Distribution Pie Chart

- **Chart Meaning**: Shows absolute quantity proportion of ghost orders by type (medication/examination/nursing/diet)
- **Purpose**: Determine which order types most easily become ghost orders, guide targeted process optimization

### Ghost Order Detail Table

- **Table Columns**: Order ID, Patient ID (anonymized), Department, Physician, Order Type, Creation Time, Pending Days
- **Interactive Features**:
  - Click column header to sort by that column (ascending/descending toggle)
  - Input box can filter by department or physician name
- **Purpose**: Precisely locate each problematic order for manual review and follow-up

### Top 10 Highlight Cards

- **Card Content**: Details of the 10 ghost orders with longest pending time
- **Display Info**: Order ID, Patient ID (anonymized), Department, Physician, Pending Days, Order Type
- **Purpose**: Prioritize processing the most urgent problematic orders

### Header and Footer

- **Header**: Report title, generation time, day threshold used in analysis
- **Footer**: For internal use by medical affairs department only, data is for reference only
- **Print Support**: Report is optimized for printing, click "Print Report" button or use browser print function

## Integrating with Real HIS Data

To integrate with real HIS system data, the following methods are available:

### Method 1: CSV Export (Recommended Starting Point)

Most HIS systems support data export functionality:

1. **Export from HIS Database**: Contact the IT department, use SQL queries to export order data and execution records as CSV files
2. **Field Mapping**: Ensure exported CSV column names match the program's required field names (refer to the data format specification above)
3. **Department/Physician Name Configuration**: Create `config.json` (refer to `config.example.json`), map department IDs and physician IDs to actual names; Chinese department names and physician names will then display in reports
4. **Run Analysis**:
   ```bash
   node dist/cli.js -i ./his_orders.csv -e ./his_executions.csv -d 7 -o ./MedicalAffairs_GhostOrderReport.html
   ```

**SQL Export Example (Reference)**:
```sql
-- Order data export
SELECT order_id, patient_id, dept_id, doctor_id, order_type,
       TO_CHAR(create_time, 'YYYY-MM-DD HH24:MI:SS') AS create_time,
       status, TO_CHAR(expected_exec_time, 'YYYY-MM-DD HH24:MI:SS') AS expected_exec_time
FROM his_orders
WHERE create_time >= TRUNC(SYSDATE - 30);

-- Execution record export
SELECT execution_id, order_id,
       TO_CHAR(exec_time, 'YYYY-MM-DD HH24:MI:SS') AS exec_time,
       exec_status, exec_dept
FROM his_executions;
```

### Method 2: Directly Modify Parsing Logic

If HIS data field names differ from program requirements, you can modify `src/data-loader.ts`:

1. Read the `parseCSV` and `loadOrders` functions in `src/data-loader.ts`
2. In `loadOrders`, map CSV column names to program internal field names
3. Similarly modify `loadExecutions` to handle execution record mapping

### Method 3: Configuration File Mapping (No Code Changes)

Using `config.json` configuration file for department and physician ID to name mapping is recommended:

```json
{
  "deptNames": {
    "DEPT01": "Internal Medicine",
    "DEPT02": "Surgery",
    "DEPT03": "Pediatrics",
    "DEPT04": "Obstetrics & Gynecology",
    "DEPT05": "Emergency"
  },
  "doctorNames": {
    "DOC001": "Zhang San",
    "DOC002": "Li Si"
  },
  "defaultDaysThreshold": 7,
  "defaultOutputPath": "./GhostRateReport.html"
}
```

### Data Anonymization Notes

- `patientId` is displayed in anonymized form in reports by default (use anonymized ID when inputting)
- Patient IDs in the ghost order detail table are in plain text; ensure anonymization has been completed before export
- Reports are for internal use by medical affairs department only; do not share raw data externally

### Troubleshooting Guide

| Problem | Possible Cause | Solution |
|---------|---------------|----------|
| CSV parsing error | Non-standard date format | Ensure date format is `YYYY-MM-DD HH:mm:ss`, or modify parsing logic in `data-loader.ts` |
| Ghost order count is 0 | Threshold too high or no `pending` status in data | Lower `-d` parameter value, or check if `status` field values include `pending` |
| Department/Physician displayed as ID | `config.json` not configured | Create `config.json` to configure department and physician name mappings |
| Report charts are empty | Insufficient data | Ensure `orders.csv` contains sufficient test data |

---

## License

MIT License

---

## Support the Author

If you find this project helpful, feel free to buy me a coffee! ☕

![Buy Me a Coffee](buymeacoffee.png)

**Buy me a coffee (crypto)**

| Chain | Address |
|-------|---------|
| BTC | `bc1qc0f5tv577z7yt59tw8sqaq3tey98xehy32frzd` |
| ETH / USDT | `0x3b7b6c47491e4778157f0756102f134d05070704` |
| SOL | `6Xuk373zc6x6XWcAAuqvbWW92zabJdCmN3CSwpsVM6sd` |
