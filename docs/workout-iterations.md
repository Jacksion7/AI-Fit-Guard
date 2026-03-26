# 动作模块迭代变更汇总（Append-Only）

本文件用于记录“动作模块（Workout）”的每次迭代变更与决策背景，便于后续持续追加而非覆盖。

## 记录规则
- 只追加：每次迭代在最上方新增一个条目（不要删除旧条目）
- 内容结构：变更范围、主要新增/修改、数据结构变动、验证方式、待办/风险
- 链接习惯：尽量链接到关键文件与入口页面

---

## 2026-03-19：前后端分离启动配置与本地模式开关

### 变更范围
- 前端 API 基地址支持环境变量 `VITE_API_BASE`
- 后端支持 `.env`（dotenv）加载
- 新增前后端 `.env.example` 模板

### 关键文件
- API 基地址：[apiClient.js](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/services/apiClient.js)
- 后端入口：[backend/src/index.js](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/backend/src/index.js)
- 环境模板：`.env.example`, `backend/.env.example`

### 验证
- 未运行（可选）：`npm run lint`

## 2026-03-19：本地视频已全部下载（Commons）

### 变更范围
- Commons 公开视频已完整下载到 `public/videos/commons`
- 重新运行下载脚本确认全部命中缓存并生成 LICENSES

### 关键文件
- 本地视频目录：`public/videos/commons`
- 许可清单：`public/videos/commons/LICENSES.md`

### 验证
- 通过：`npm run download:commons-videos`

## 2026-03-19：本地数据库与本地视频保障

### 变更范围
- 本地模式开关：`VITE_USE_LOCAL_DB=true` 强制走本地动作库
- 增加 Commons 视频本地下载脚本并将 demoVideo 指向本地文件

### 关键文件
- 视频下载脚本：[download_commons_videos.js](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/scripts/download_commons_videos.js)
- 动作数据：[catalog.js](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/data/workouts/catalog.js)
- 动作 API：[workoutApi.js](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/services/workoutApi.js)

### 验证
- 未运行（可选）：`npm run download:commons-videos`

## 2026-03-19：后端健康检查失败时回退本地动作库

### 变更范围
- 当 `/api/health` 返回 500 或网络错误时，直接使用本地动作库，避免反复请求 500

### 关键文件
- 后端状态：[backendStatus.js](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/services/backendStatus.js)
- 动作 API：[workoutApi.js](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/services/workoutApi.js)

### 验证
- 未运行（可选）：`npm run lint`

## 2026-03-19：修复动作列表重复键值

### 变更范围
- 合并 Free Exercise DB 时按 `id` 去重，优先保留手工动作条目

### 关键文件
- 动作合并逻辑：[index.js](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/data/workouts/index.js)

### 验证
- 未运行（可选）：`npm run lint`

## 2026-03-19：基础动作视频覆盖核对（胸/背/肩/腿）

### 变更范围
- 复核 Wikimedia Commons 可用动作演示视频并应用到基础动作
- 当前覆盖：Bench Press / Incline Press / Bent-over Row / Shoulder Press / Squat / Lunge / Push-up / Lat Pulldown（纠错视频）
- 仍缺：Lateral Raise（Commons 未找到标准演示视频）

### 关键文件
- 动作数据：[catalog.js](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/data/workouts/catalog.js)

### 验证
- 未运行（可选）：`npm run build`

## 2026-03-19：Lint 复测通过

### 变更范围
- 重新运行 lint，确认通过

### 验证
- 通过：`npm run lint`

## 2026-03-19：修复 Free Exercise DB 生成文件语法错误

### 变更范围
- 修复生成脚本遗漏数组逗号导致的 `Unexpected token` 报错
- 修复 Node 脚本 lint（显式导入 `process`）
- 修复 React Hook 依赖告警（关键点阈值与 cleanup 引用）

### 关键文件
- 生成脚本：[build_local_exercise_catalog.js](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/scripts/build_local_exercise_catalog.js)
- 下载脚本：[download_free_exercise_db.js](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/scripts/download_free_exercise_db.js)
- 相机模块：[PoseDetector.jsx](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/components/ai/PoseDetector.jsx)
- 生成库：[freeExerciseCatalog.js](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/data/workouts/freeExerciseCatalog.js)

### 验证
- 通过：`npm run test:motionCompare`
- 运行失败：`npm run lint`（已修复，需重跑）

## 2026-03-19：学术风格免费视频接入（Wikimedia Commons）

### 变更范围
- 选用 Wikimedia Commons 免费公开视频（学术/公共资源）
- 为 Bench Press / Incline Press / Bent-over Row / Lat Pulldown（mistakes）补充 demoVideo
- 为 Squat / Lunge / Push-up / Shoulder Press 补充 demoVideo

### 关键文件
- 动作数据：[catalog.js](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/data/workouts/catalog.js)

### 验证
- 未运行（可选）：`npm run lint`
- 未运行（可选）：`npm run build`

## 2026-03-19：动作卡片与跳转完善 + 免费动作数据库接入

### 变更范围
- 动作卡片：补齐动作细节字段（movement pattern、sets/reps、tempo、setup、variations、progressions 等）
- 详情页：新增 Quick Facts 与更多内容板块（Setup/Variations/Progressions/Regressions/Cautions）
- 列表页：无效 groupId 兜底，且卡片展示 movement pattern
- 数据库：新增脚本下载 Free Exercise DB（本地快照与许可证）
- 生成库：从 Free Exercise DB 生成 873 条本地动作卡片并合并到前端目录

### 关键文件
- 动作数据：[catalog.js](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/data/workouts/catalog.js)
- 列表页：[WorkoutCatalog.jsx](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/pages/WorkoutCatalog.jsx)
- 详情页：[WorkoutExerciseDetail.jsx](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/pages/WorkoutExerciseDetail.jsx)
- 下载脚本：[download_free_exercise_db.js](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/scripts/download_free_exercise_db.js)
- 生成脚本：[build_local_exercise_catalog.js](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/scripts/build_local_exercise_catalog.js)
- 生成库：[freeExerciseCatalog.js](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/data/workouts/freeExerciseCatalog.js)

### 验证
- 未运行（可选）：`npm run lint`
- 未运行（可选）：`npm run build`
- 未运行（可选）：`npm run download:exercise-db`

## 2026-03-19：MoveNet 稳定性与关键点精度增强

### 变更范围
- 关键点稳定化：新增“Median filter”窗口，对关键点进行跨帧稳态滤波
- 更严格阈值：提高默认 keypoint threshold / min pose score
- 配置与预设：新增 Stability Boost 开关与窗口大小控制，预设同步更新

### 关键文件
- 推理与设置：[PoseDetector.jsx](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/components/ai/PoseDetector.jsx)

### 验证
- 未运行（可选）：`npm run lint`
- 未运行（可选）：`npm run build`

## 2026-03-19：对比算法解释性增强（用户 vs 标准）

### 变更范围
- 对比算法：输出 `targetDetails`，包含每个目标的指标值、期望范围、偏离方向
- 训练 UI：新增 “Live Difference vs Standard” 卡片，展示实时差异与矫正方向
- 提示增强：生成可执行纠错建议（increase/decrease + 幅度 + 图标与颜色引导）

### 关键文件
- 对比聚合：[compare.js](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/components/ai/motionCompare/compare.js)
- 训练页面：[Workout.jsx](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/pages/Workout.jsx)

### 验证
- 未运行（可选）：`npm run lint`
- 未运行（可选）：`npm run test:motionCompare`
- 未运行（可选）：`npm run build`

## 2026-03-19：MoveNet 模块深度完善（配置/稳定性/诊断）

### 变更范围
- 高级配置：模型类型（Lightning/Thunder）、后端（WebGL/CPU）、目标 FPS、关键点阈值、PoseScore 下限、平滑开关
- 控制能力：支持暂停/恢复推理
- 设备热插拔：监听 `devicechange` 自动刷新摄像头列表
- 计数收敛：SquatCounter 可用 PoseFrame 角度，阈值动态更新
- 性能诊断：面板展示实际 Backend + 警告提示

### 关键文件
- 推理与 UI：[PoseDetector.jsx](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/components/ai/PoseDetector.jsx)
- 计数逻辑：[correctionLogic.js](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/components/ai/correctionLogic.js)

### 验证
- 未运行（可选）：`npm run lint`
- 未运行（可选）：`npm run test:poseFrame`
- 未运行（可选）：`npm run test:motionCompare`
- 未运行（可选）：`npm run build`

## 2026-03-19：摄像头设置面板重设计（Google 风格）

### 变更范围
- 设置入口：固定面板改为右上角 Settings 按钮
- 交互：ESC 关闭、点击遮罩关闭、移动端拖拽下拉关闭
- 记忆：设置项自动保存到 localStorage 并恢复
- 预设：新增 Balanced/Precision/Performance 快捷配置
- 视觉：白色卡片式面板 + 分区布局（Device/Session/Zoom/Tuning/Engine）

### 关键文件
- 摄像头/设置面板：[PoseDetector.jsx](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/components/ai/PoseDetector.jsx)

### 验证
- 未运行（可选）：`npm run lint`
- 未运行（可选）：`npm run build`

## 2026-03-18：MoveNet 推理循环与关键点一致性改进

### 变更范围
- 推理循环：改为 `requestAnimationFrame` + 节流，减少延迟抖动与帧堆积
- 性能可见性：在相机控制面板展示 FPS 与推理耗时
- 推理参数：显式 `maxPoses: 1`，并与镜像状态一致
- 关键点阈值：统一为共享常量，避免多处硬编码
- Squat 计数：左右关键点均做置信度校验，缺失时直接忽略
- PoseFrame：新增可选平滑能力（默认关闭），支持传入 `prevFrame`
- 测试：新增 `poseFrame.spec.js` 覆盖角度/缺失/平滑基础用例

### 关键文件
- 推理与绘制：[PoseDetector.jsx](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/components/ai/PoseDetector.jsx)
- 计数逻辑：[correctionLogic.js](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/components/ai/correctionLogic.js)
- PoseFrame：[poseFrame.js](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/components/ai/poseFrame.js)
- 常量：[poseConstants.js](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/components/ai/poseConstants.js)

### 验证
- 未运行（可选）：`npm run lint`
- 未运行（可选）：`npm run test:motionCompare`
- 未运行（可选）：`npm run build`

## 2026-03-18：MoveNet 与摄像头稳定性修复（设备选择/权限提示）

### 变更范围
- 修复摄像头初始化后可能出现的黑屏/无法采集：不再在首次拿到 stream 后自动切换为 `deviceId exact` 约束
- 摄像头错误提示更清晰：针对权限拒绝/无设备/设备占用给出可操作提示
- 显示层修正：为 video/canvas 增加 objectFit，缩放显示更稳定

### 关键文件
- 摄像头采集与 MoveNet 推理：[PoseDetector.jsx](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/components/ai/PoseDetector.jsx)

### 验证
- 通过：`npm run lint`
- 通过：`npm run build`

## 2026-03-18：训练历史详情与后台管理（Admin）

### 变更范围
- 训练历史：新增 session 详情页，支持查看该次训练的 highlights/joint deltas，并可一键再次训练
- 后台管理：新增 /admin 页面与后端 admin API，支持动作卡片与标准动作的在线编辑与发布（标准 version 自动自增）
- 安全：后台管理接口支持两种管理员校验（users.is_admin 或 x-admin-key）
  - /admin 页面支持临时填写 Admin Key（sessionStorage）

### 关键入口
- 历史列表：`/history`，详情：`/history/:id`
  - [History.jsx](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/pages/History.jsx)
  - [HistoryDetail.jsx](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/pages/HistoryDetail.jsx)
- 后台入口：`/admin`
  - [Admin.jsx](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/pages/Admin.jsx)

### 后端新增
- auth：/api/auth/*
  - [auth.js](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/backend/src/auth.js)
  - [auth.js route](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/backend/src/routes/auth.js)
- training：/api/training/sessions*
  - [training.js](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/backend/src/routes/training.js)
- admin：/api/admin/*
  - [admin.js](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/backend/src/routes/admin.js)

### 验证
- 通过：`npm run lint`
- 通过：`npm run build`

## 2026-03-18：动作库补全与摄像头模块增强（缩放/切换摄像头）

### 变更范围
- 动作数据库补全：新增更多胸/背/肩/核心动作卡片，并统一补齐详情页字段（教程/要点/目标肌群/常见错误/演示视频占位）
- 摄像头模块增强：支持缩放与切换摄像头；优先使用硬件 track zoom（若设备支持），否则使用画面数字缩放
- 采集稳定性：保持单飞推理（inFlight）与资源回收（dispose detector + stop tracks）

### 关键变更文件
- 动作数据库扩充：[catalog.js](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/data/workouts/catalog.js)
- 摄像头控制面板（Camera/Zoom）：[PoseDetector.jsx](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/components/ai/PoseDetector.jsx)

### demoVideo 约定（延续）
- `type: 'placeholder'`：默认占位区（方便后续填充）
- `type: 'url' | 'file'` + `src`：HTML5 video 播放
- `type: 'youtube'` + `embedUrl`：iframe 嵌入

### 验证
- 通过：`npm run lint`
- 通过：`npm run test:motionCompare`
- 通过：`npm run build`

### 后端化准备（API 方向）
- 后续将动作目录/动作详情/标准动作数据从静态文件迁移到 API（/api/workout-groups、/api/exercises、/api/motion-standards）
- 前端已支持通过 `/api` 访问营养接口（nutrition）并在开发环境通过 Vite proxy 反代
- 后端 workouts API 采用 camelCase 输出以与前端模型对齐（groupId、standardId、tutorialSteps 等）
- 增加基础用户系统与训练历史接口（/api/auth/*、/api/training/sessions）

## 2026-03-17：动作模块重构与可解释纠正链路落地

### 变更范围
- 路由与页面流：从“直接进入训练页”调整为“选择部位 → 动作卡片 → 动作详情 → 训练会话”
- 姿态数据链路：MoveNet Pose → PoseFrame → 标准动作库 → 对比/评分 → UI 可解释输出
- 标准动作演示：在动作详情页预留可播放的标准演示视频区域（占位/本地视频/YouTube）

### 用户流程（当前）
- Home：点击 Start Training → `/workout`（选择大部位）
- 选择部位：`/workout/:groupId`（动作卡片列表）
- 详情页：`/workout/:groupId/:exerciseId`（教程/要点/目标肌群/常见错误 + 标准演示视频 + Start）
- 训练会话：`/workout/session/:exerciseId`（相机检测 + 分数 + 差异 + 高亮）

### 关键新增页面
- 选择大部位：[WorkoutSelect.jsx](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/pages/WorkoutSelect.jsx)
- 动作卡片页：[WorkoutCatalog.jsx](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/pages/WorkoutCatalog.jsx)
- 动作详情页（含视频占位）：[WorkoutExerciseDetail.jsx](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/pages/WorkoutExerciseDetail.jsx)
- 训练会话页（实时评分/高亮）：[Workout.jsx](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/pages/Workout.jsx)

### 动作数据目录（数据库雏形）
- 训练目录与动作卡片数据：`workoutGroups`、`workoutExercises`（含 tutorialSteps/keyCues/targetMuscles/commonMistakes/demoVideo）
  - [catalog.js](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/data/workouts/catalog.js)
- demoVideo 预留字段
  - `type: 'placeholder'`：默认占位
  - `type: 'url' | 'file'` + `src`：HTML5 video 播放
  - `type: 'youtube'` + `embedUrl`：iframe 嵌入

### MoveNet 输出解析与文档
- 输出结构、17 关键点、坐标/score 语义、示例 JSON：
  - [movenet-output.md](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/docs/movenet-output.md)

### PoseFrame（实时动作帧）落地
- 将 MoveNet `Pose` 规范化为 PoseFrame，并派生角度/躯干倾角/对称性：
  - [poseFrame.js](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/components/ai/poseFrame.js)
- PoseDetector 每帧回调 PoseFrame（onPoseFrame）并支持关键点高亮：
  - [PoseDetector.jsx](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/components/ai/PoseDetector.jsx)

### 标准动作库（MotionStandard）与示例
- 标准库 schema、校验器、以及内置示例（squat/lunge/pushup）：
  - [standards.js](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/data/motions/standards.js)

### 对比/评分引擎（motionCompare）
- 规则引擎（between/lt/lte/gt/gte/approx + anyOf/allOf/not）：
  - [rules.js](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/components/ai/motionCompare/rules.js)
- 相位跟踪（phaseTracker）：
  - [phaseTracker.js](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/components/ai/motionCompare/phaseTracker.js)
- 聚合输出（overallScore 0–100、highlights、jointDeltas）：
  - [compare.js](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/components/ai/motionCompare/compare.js)
- DTW：保留占位（尚未实现对齐与距离计算）：
  - [dtw.js](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/components/ai/motionCompare/dtw.js)

### 训练会话页可用性增强
- 会话页支持读取 exerciseId，并展示 Selected 动作名，自动选中推荐标准
- 增加 Back to Detail / Reset（Reset 会重建 PoseDetector 与 comparator 状态）
- 非 squat 动作：Rep 计数显示为占位；Coaching 改为基于 highlights 的文本提示
  - [Workout.jsx](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/pages/Workout.jsx)

### 资源与稳定性增强（采集端）
- 推理重入保护（inFlight），避免 estimatePoses 超时导致并发堆积
- 组件卸载时释放 detector 并停止摄像头 tracks（尽可能减少资源泄漏）
  - [PoseDetector.jsx](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/src/components/ai/PoseDetector.jsx)

### 项目说明文档
- 项目架构/数据流/扩展点/免费资源建议：
  - [project-explained.md](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/docs/project-explained.md)

### 验证
- 通过：`npm run lint`
- 通过：`npm run test:motionCompare`（脚本：[motionCompare.spec.js](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/scripts/motionCompare.spec.js)）
- 通过：`npm run build`

### 已知限制 / 后续迭代建议（追加式）
- 目前 rep counter（SquatCounter）为深蹲专用；pushup/lunge 的计数与实时指导需单独实现或改为标准驱动
- DTW 对齐仍为占位，后续可接入“标准参考轨迹”后实现真正的轨迹相似度
- demoVideo 目前为占位/配置型，后续可接入本地视频资产或外链并做版权/来源管理
