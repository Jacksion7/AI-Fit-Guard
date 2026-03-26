# AI FitGuard 项目架构/模块/数据流说明

本文面向“如何理解并扩展 AI FitGuard 的动作识别与纠错链路”。重点覆盖：整体架构与模块边界、核心数据流（camera→MoveNet→PoseFrame→standards→motionCompare→UI）、MoveNet 关键点摘要、standards 标准库 schema 与扩展方式、对比/评分算法（角度+相位+可选 DTW 思路）、以及可用免费 API/数据集建议。

适用代码基线：本仓库当前实现（Vite + React + TensorFlow.js MoveNet）。

## 1. 目录与模块划分

- **UI / 路由**
  - 页面路由：[App.jsx](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/App.jsx#L1-L40)
  - 训练页（实时纠错/评分 UI）：[Workout.jsx](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/pages/Workout.jsx#L1-L282)
- **摄像头与骨架渲染**
  - 摄像头采集 + MoveNet 推理 + Canvas 绘制骨架/高亮：[PoseDetector.jsx](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/components/ai/PoseDetector.jsx#L1-L204)
  - 运行时可调参数：模型类型/后端/目标 FPS/关键点阈值/平滑开关（Advanced 面板）
- **姿态表示（PoseFrame）**
  - 将 MoveNet 原始 `Pose` 规范化并派生角度/对称性等指标：[poseFrame.js](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/components/ai/poseFrame.js#L1-L155)
- **动作标准库（standards）**
  - 标准 schema、校验器、以及内置动作（squat / lunge / pushup）：[standards.js](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/data/motions/standards.js#L1-L580)
- **动作对比/评分（motionCompare）**
  - 相位跟踪（phaseTracker）：[phaseTracker.js](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/components/ai/motionCompare/phaseTracker.js#L1-L68)
  - 规则计算与打分（rules）：[rules.js](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/components/ai/motionCompare/rules.js#L1-L271)
  - 聚合评分与高亮提示（compare）：[compare.js](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/components/ai/motionCompare/compare.js#L1-L253)
  - DTW 对齐占位（可选扩展点）：[dtw.js](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/components/ai/motionCompare/dtw.js#L1-L5)
- **计数/简单纠错（示例：深蹲计数）**
  - 基于膝关节角的状态机计数：[correctionLogic.js](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/components/ai/correctionLogic.js#L1-L75)

## 2. 核心数据流：camera → MoveNet → PoseFrame → standards → motionCompare → UI

整体思路：把“模型输出（关键点）”与“业务规则（动作标准）”隔离开来，通过中间层 PoseFrame 把原始关键点转换为更稳定、更可比的指标（角度、躯干倾角、对称性等），再用标准库定义的规则做相位识别与评分，最终驱动 UI 的提示/高亮。

```mermaid
flowchart LR
  A[浏览器摄像头<br/>react-webcam] --> B[MoveNet 推理<br/>@tensorflow-models/pose-detection]
  B --> C[Pose (17 keypoints)<br/>x/y/score/name]
  C --> D[PoseFrame 派生指标<br/>angles/torso/symmetry]
  D --> E[动作标准 standards<br/>metrics + phases + rules]
  E --> F[motionCompare<br/>phaseTracker + rules + compare]
  F --> G[UI: 分数/阶段/高亮/差异]
```

在代码里的“数据流接口”对应关系：

- 摄像头帧进入推理：`detector.estimatePoses(video, { maxPoses: 1, flipHorizontal })`（见 [PoseDetector.jsx](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/components/ai/PoseDetector.jsx#L81-L118)）
- MoveNet `Pose` → `PoseFrame`：`buildPoseFrame(poses[0], videoWidth, videoHeight)`（见 [PoseDetector.jsx](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/components/ai/PoseDetector.jsx#L96-L105) 与 [poseFrame.js](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/components/ai/poseFrame.js#L48-L155)）
- `PoseFrame` → 对比器：`comparator.pushFrame(frame)`（见 [Workout.jsx](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/pages/Workout.jsx#L77-L108)）
- 对比器输出 → UI：
  - `overallScore`：总分
  - `currentPhaseName`：当前相位
  - `highlights`：最需要关注的要点（映射为关键点高亮）
  - `jointDeltas`：按指标统计的偏差摘要（见 [Workout.jsx](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/pages/Workout.jsx#L67-L116)）

## 3. MoveNet 关键点与输出摘要

项目使用 `@tensorflow-models/pose-detection` 的 MoveNet SinglePose Lightning（可见 [PoseDetector.jsx](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/components/ai/PoseDetector.jsx#L121-L147)）。

### 3.1 17 个关键点（COCO 17 点）

MoveNet 输出固定 17 点，顺序与命名为 COCO Keypoints：

1. `nose`
2. `left_eye`
3. `right_eye`
4. `left_ear`
5. `right_ear`
6. `left_shoulder`
7. `right_shoulder`
8. `left_elbow`
9. `right_elbow`
10. `left_wrist`
11. `right_wrist`
12. `left_hip`
13. `right_hip`
14. `left_knee`
15. `right_knee`
16. `left_ankle`
17. `right_ankle`

更完整的输出结构、坐标语义与 JSON Schema 见：[movenet-output.md](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/docs/movenet-output.md#L1-L187)。

### 3.2 坐标与置信度的使用原则（本项目实践）

- `x/y` 是像素坐标（左上为原点），本项目在 `PoseFrame` 内将其归一化为 `[0,1]`（见 [poseFrame.js](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/components/ai/poseFrame.js#L22-L27)）。
- `score` 是关键点置信度；本项目默认阈值是 `0.3`：
  - 渲染骨架与连线：`score > 0.3` 才画（见 [PoseDetector.jsx](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/components/ai/PoseDetector.jsx#L42-L71)）
  - 角度等派生指标：同样需要阈值通过（见 [poseFrame.js](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/components/ai/poseFrame.js#L29-L34)）

## 4. PoseFrame：项目内部的“姿态中间表示”

### 4.1 为什么需要 PoseFrame

MoveNet 原始输出是关键点坐标；直接用坐标做规则容易受镜头距离、人体比例、画面裁剪影响。PoseFrame 通过：

- **归一化坐标**（便于跨分辨率、跨设备）
- **角度与几何特征**（更接近“动作标准”的描述方式）
- **对称性摘要**（用于左右平衡评估）

将“模型输出”转换为“动作评估可用的指标集合”。

### 4.2 PoseFrame（v1）字段概览

由 [buildPoseFrame](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/components/ai/poseFrame.js#L48-L155) 构建，核心字段：

- `timestamp`：毫秒时间戳
- `video.width / video.height`：当前视频帧尺寸
- `keypoints`：按 `name` 聚合后的原始关键点对象（仍是像素坐标）
- `keypointsNormalized`：归一化关键点（`x,y ∈ [0,1]`）
- `angles`：膝/髋/肘/肩等关节角（单位：deg）
- `torso.inclineAbsDeg`：躯干倾角绝对值（单位：deg）
- `symmetry.score`：左右对称综合分（`0..1`）

这些字段被 standards 的 `metrics.{metricId}.path` 引用。例如 `kneeAvgDeg` 映射到 `angles.kneeAvgDeg`（见 [standards.js](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/data/motions/standards.js#L184-L193)）。

## 5. standards：动作“标准库”schema 与扩展方式

standards 的目标：用数据（JSON-like 对象）描述一个动作应当如何被评估，而不是把规则硬编码在 UI/业务逻辑里。

### 5.1 MotionStandard 的核心概念

见 schema 定义：[MotionStandardSchema](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/data/motions/standards.js#L1-L93)

可以把一个标准理解为：

- **metrics**：本动作会用到哪些指标（以及从 PoseFrame 的哪个路径取值）
- **phases**：动作被划分为哪些相位（Start/Descent/Bottom/Ascent…）
- **entry/exit**：相位切换条件（基于 metrics 的规则）
- **targets**：在每个相位内需要评估的检查点（每个检查点对应一个规则、权重、严重性与提示语）

### 5.2 metrics：把 PoseFrame 映射成“可规则化”的指标

在 [standards.js](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/data/motions/standards.js#L184-L193) 内定义了一组基础指标，例如：

- `kneeAvgDeg` → `angles.kneeAvgDeg`（deg）
- `torsoInclineAbsDeg` → `torso.inclineAbsDeg`（deg）
- `symmetryScore` → `symmetry.score`（score）

标准扩展的第一步通常是：**先决定你要评估什么（metricId），再决定它如何从 PoseFrame 派生（path）**。

### 5.3 rules：原子规则与组合规则

规则由 [rules.js](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/components/ai/motionCompare/rules.js#L19-L271) 解释执行，支持：

- 原子规则（Atomic Rule）：`{ metricId, op, value/min/max/tolerance }`
- 组合规则（Composite Rule）：`{ anyOf: [...], allOf: [...], not: {...} }`

当前支持的 `op`：

- `between`：区间内为 ok
- `approx`：近似某值（带容差 tolerance，或走默认容差）
- `lt/lte`：小于（等于）阈值
- `gt/gte`：大于（等于）阈值

评分语义：

- `ok`：是否满足规则
- `score`：`0..1`，偏离越大分数越低（详见 [rules.js](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/components/ai/motionCompare/rules.js#L13-L178) 的“delta→score”逻辑）

### 5.4 phases：相位切换与相位内评估

相位跟踪由 [phaseTracker.js](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/components/ai/motionCompare/phaseTracker.js#L11-L68) 实现：

- 以 `phases[].order` 排序
- `exit` 满足则尝试进入下一个相位（需要 `entry` 通过）
- 可选 `allowSkipPhases`：允许跳过某些相位（训练时更鲁棒，见 [Workout.jsx](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/pages/Workout.jsx#L35-L46)）

### 5.5 如何扩展 standards（推荐路径）

#### A. 添加一个新动作标准（最常见）

1. 复制一个现有标准（例如 `standardSquat`）的结构（见 [standards.js](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/data/motions/standards.js#L195-L323)）
2. 定义 `metrics`：只保留你要评估的指标
3. 设计相位 `phases`：每个 phase 定义清晰的 `exit`（必要时也加 `entry`）
4. 给每个 phase 添加 `targets`：每个 target 一条可解释的提示语 `message`
5. 使用 `validateMotionStandard` 做结构自检（见 [standards.js](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/data/motions/standards.js#L119-L182)）

#### B. 增加一个新指标（metric）或新派生特征

1. 若 PoseFrame 已包含对应字段：只需要在 `standard.metrics` 增加一个 `{ path, unit, label }`
2. 若 PoseFrame 不包含：需要先在 [poseFrame.js](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/components/ai/poseFrame.js#L48-L155) 派生该指标（例如新增某个角度/距离/速度/平滑后的角度）
3. 然后在 standards 里引用新的 `path`

建议优先新增“与相机距离弱相关”的特征（角度、相对比例、归一化距离、对称性），减少不同用户/不同机位带来的波动。

#### C. 从外部 API / 数据集导入标准（工程化方式）

你可以把外部数据作为“标准生成素材”，再生成 MotionStandard：

- **输入**：某动作的标注数据（例如：关键点序列、分段相位标签、或教练示范视频的关键点序列）
- **中间**：把关键点序列转换为 PoseFrame 序列（或至少转换为角度/躯干倾角等时间序列）
- **输出**：两种落地方式（可混用）：
  - **规则型标准**：把统计出的区间/阈值写成 `between/lt/gt` 规则（更易解释、在线计算便宜）
  - **参考轨迹型标准**：把“理想角度随时间的曲线”放入 `standard.extensions`（或单独的 reference 库），用于 DTW/相位归一化对齐后比较（更精确，但需要更多计算与数据清洗）

`extensions` 字段是为此预留的“可扩展承载区”（见 [standards.js](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/data/motions/standards.js#L67-L68)），推荐放：

- 数据来源（dataset/API）、许可证、采样频率、统计口径
- 参考轨迹（例如每个 phase 的角度曲线/均值方差）
- 适用条件（身高区间、机位侧面/正面、左右手主导等）

#### D. 用户自定义标准（产品层扩展）

当前代码里已提供创建与校验函数：

- `createEmptyMotionStandard / createEmptyPhase`（见 [standards.js](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/data/motions/standards.js#L95-L117)）
- `validateMotionStandard`（见 [standards.js](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/data/motions/standards.js#L119-L182)）

因此做“用户导入 JSON 标准”的典型落地方式是：

- UI 提供上传/粘贴 JSON → 调用 `validateMotionStandard`
- 通过后临时注入到 `motionStandards`（或保存到 localStorage/DB）
- 训练页以同样方式创建 comparator 并驱动 UI（见 [Workout.jsx](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/pages/Workout.jsx#L35-L108)）

## 6. 对比/评分算法：角度 + 相位 +（可选）DTW

### 6.1 当前实现：规则驱动的“相位内评分”

本项目的 motionCompare 是“拿用户当前动作的 PoseFrame 序列，与标准库 standards 的规则对比”，核心步骤：

1. **相位判定**：`phaseTracker.update(frame)` 根据 `exit/entry` 推进相位（见 [phaseTracker.js](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/components/ai/motionCompare/phaseTracker.js#L19-L53)）
2. **规则评估**：对当前相位的每个 `target.rule` 调用 `evaluateRule`（见 [compare.js](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/components/ai/motionCompare/compare.js#L59-L92)）
3. **聚合**：
   - target 级别：对帧内 score 做平均，并计算 okRate
   - phase 级别：按 target 权重加权平均
   - overall：按 phase 的“目标总权重”加权平均（见 [compare.js](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/components/ai/motionCompare/compare.js#L199-L231)）
4. **解释性输出**：
   - `highlights`：按严重性+权重+低分程度排序，挑出最值得提示的点（见 [compare.js](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/components/ai/motionCompare/compare.js#L169-L197)）
   - `jointDeltas`：按 metric 汇总偏差（最大偏差/平均偏差/观测均值），用于 UI “Top Differences”（见 [compare.js](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/components/ai/motionCompare/compare.js#L130-L167) 与 [Workout.jsx](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/pages/Workout.jsx#L112-L217)）

### 6.2 角度算法（PoseFrame 内）

角度计算采用三点夹角（A-B-C，B 为关节点），并在关键点置信度不足时返回 `null`（见 [poseFrame.js](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/components/ai/poseFrame.js#L5-L34)）。

这一设计和 standards 的规则系统配合得很好：当值为 `null` 时，规则会视为 `missing_value`，从而避免用不可信的数据做纠错判断（见 [rules.js](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/components/ai/motionCompare/rules.js#L36-L48)）。

### 6.3 相位算法（Phase）如何保证“节奏差异”鲁棒

很多用户节奏快慢不同，因此不应基于“绝对时间”去比较；本项目采用的是“条件触发相位”，即：

- 只要用户达到了相位退出条件（例如膝角小于某阈值），相位就推进
- 评分是在相位内对帧取平均/汇总，而不是对齐到固定长度

这使得它对不同速度的动作天然更鲁棒。

### 6.4 可选扩展：DTW（动态时间规整）对齐

当你拥有“参考轨迹”（示范者/专家的角度曲线）时，DTW 可以解决：

- 用户动作和标准动作**速度不同**
- 相位内部存在轻微节奏不一致

本项目已预留 `dtwAlign` 入口但当前是占位（见 [dtw.js](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/components/ai/motionCompare/dtw.js#L1-L5)）。推荐的落地方式：

- 以 **phase 为单位**，对每个 phase 的关键 metric（如 `kneeAvgDeg`、`torsoInclineAbsDeg`）提取时间序列
- 参考轨迹也按相同 metric/phase 准备时间序列（可放在 `standard.extensions.referenceSeries`）
- DTW 对齐后计算距离（如 L1/L2），再映射为 `0..1` 的相似度分数
- 将 DTW 分数作为：
  - 新的 target（例如 `op: 'dtw'` 的扩展运算符），或
  - 作为 phaseScore 的一个额外加权项

在工程取舍上：

- 规则型：解释性强、算力低、对数据要求低
- DTW 型：对“轨迹细节”更敏感，但算力与数据清洗成本更高

## 7. 免费 API / 数据集建议（用于扩展 standards 与训练素材）

下面列的是“可用来做动作标准、参考轨迹、或辅助业务内容”的免费资源方向。实际接入前请再确认许可证、商用限制与访问稳定性。

### 7.1 API（免费或有免费额度）

| 方向 | 名称 | 链接 | 用途 | 备注 |
|---|---|---|---|---|
| 动作库 | wger Workout Manager API | https://wger.de/en/software/api | 动作名称、部位、器械、训练计划元数据 | 开源项目，适合做“动作百科/标准描述”层 |
| 食物/营养 | Open Food Facts API | https://world.openfoodfacts.org/data | 条码/食品信息/营养素 | 数据质量不均，需做清洗与去重 |
| 食物/营养 | USDA FoodData Central API | https://fdc.nal.usda.gov/api-guide.html | 标准化营养数据库 | 需要申请 key；免费但有配额 |
| 动作库（免费层） | ExerciseDB（常见为 RapidAPI 入口） | https://rapidapi.com/ | 动作列表、动图/说明 | “免费层”可能随时间变化，注意条款与限流 |

### 7.2 关键点/姿态数据集（更偏“模型/姿态评估素材”）

| 名称 | 链接 | 适合用途 | 备注 |
|---|---|---|---|
| COCO Keypoints | https://cocodataset.org/#keypoints-2017 | 2D 关键点标注与通用人体姿态 | 通用性强，不是健身专用 |
| MPII Human Pose | http://human-pose.mpi-inf.mpg.de/ | 2D 关键点与多姿态 | 老牌数据集，学术用常见 |
| PoseTrack | https://posetrack.net/ | 视频姿态 + 跟踪 | 有跨帧一致性标注，利于做“相位/节奏”研究 |
| CrowdPose | https://github.com/Jeff-sjtu/CrowdPose | 拥挤场景 2D 姿态 | 可用于鲁棒性验证 |

### 7.3 更贴近“动作/运动”的数据集（可用于标准生成/参考轨迹）

| 名称 | 链接 | 适合用途 | 备注 |
|---|---|---|---|
| AIST++（舞蹈动作） | https://google.github.io/aistplusplus_dataset/ | 连续动作的节奏/相位研究 | 动作类型偏舞蹈，但“相位对齐”很有参考价值 |
| CMU MoCap（动捕） | http://mocap.cs.cmu.edu/ | 3D 关节序列与动作学 | 需要做“3D→2D/角度”映射，工程成本较高 |
| KIMORE（康复动作） | https://archive.ics.uci.edu/ （检索 KIMORE） | 标准化康复动作评估 | 偏康复训练，动作更结构化，利于规则化标准 |
| NTU RGB+D（动作识别） | https://rose1.ntu.edu.sg/dataset/actionRecognition/ | 多动作序列（含骨架） | 通常需要申请/同意条款；骨架格式与 MoveNet 不同需适配 |

### 7.4 资源接入注意事项（落地经验）

- **关键点体系差异**：外部数据集可能是 25 点/33 点/3D 骨架，需先映射到 COCO 17 点或直接在 PoseFrame 增加适配层。
- **机位与镜像**：健身动作强依赖机位（侧面/正面），建议在标准里用 `tags/source/extensions` 标注适用机位；必要时做 `flipHorizontal` 归一化。
- **尺度与个体差异**：规则尽量基于角度/比例而非绝对距离；如必须用距离，需做身高/骨长归一化。
- **采样与平滑**：真实摄像头会抖动；建议在 PoseFrame 或 comparator 侧引入轻量平滑（例如滑动平均）再做相位判定与规则评估。

## 8. 你可以从哪里开始改（最短路径）

- 想“加一个新动作”：优先在 [standards.js](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/data/motions/standards.js#L195-L566) 复制一个标准并改 metrics/phases/targets。
- 想“评估更细的指标”：先扩展 [poseFrame.js](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/components/ai/poseFrame.js#L48-L155) 增加可复用的派生字段，再在 standards 引用。
- 想“做参考轨迹/DTW”：把参考序列放进 `extensions`，再补全 [dtw.js](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/components/ai/motionCompare/dtw.js#L1-L5) 并在 compare 聚合时引入该分数。
