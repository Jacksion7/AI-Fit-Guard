# MoveNet `estimatePoses()` 输出说明（@tensorflow-models/pose-detection）

本文档描述 `@tensorflow-models/pose-detection` 的 MoveNet 检测器在调用 `detector.estimatePoses(...)` 时的返回结构（可序列化为 JSON），包含输出 JSON Schema、17 个关键点列表、坐标与置信度语义，以及示例 JSON 片段。

适用版本：`@tensorflow-models/pose-detection@2.1.3`

## 返回值概览

`estimatePoses()` 返回 `Promise<Pose[]>`：一个 `Pose` 数组。

- 单人模型（SinglePose.*）：通常返回长度为 `0` 或 `1` 的数组。
- 多人模型（MultiPose.*）：返回 `0..N` 个姿态（N 受模型与配置影响），并可能包含 `box`、`id` 等字段。

每个 `Pose` 至少包含：

- `keypoints`: 长度固定为 `17` 的关键点数组（COCO 17 点），每个点包含 `x`、`y`、`score`、`name`。

## 17 个关键点（COCO 顺序）

MoveNet 的关键点顺序与 `poseDetection` 内置的 COCO 列表一致，不应改变顺序：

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

## 坐标与分数语义

### `keypoints[i].x` / `keypoints[i].y`

- 含义：关键点在输入图像坐标系中的位置。
- 单位：像素（pixel），允许为浮点数。
- 原点：左上角为 `(0, 0)`。
- 方向：`x` 向右增加，`y` 向下增加。
- 取值范围：通常 `x ∈ [0, imageWidth]`，`y ∈ [0, imageHeight]`（可能略有越界，建议在渲染或计算前做 clamp）。
- 与输入一致：当输入是 `HTMLVideoElement / HTMLImageElement / Canvas / ImageData / Tensor` 时，坐标都对应“传入给 `estimatePoses()` 的那张图/那一帧”的坐标系。

如果在 `estimatePoses(image, { flipHorizontal: true })` 中启用 `flipHorizontal`，关键点会以输入宽度为基准做水平翻转后再返回。

### `keypoints[i].score`

- 含义：该关键点存在/定位可靠的置信度。
- 范围：`0..1`（越大越可信）。
- 用途：渲染骨架/做动作逻辑时常用阈值（例如 `> 0.3`）过滤不可靠点。

### `pose.score`

MoveNet 的 `pose.score` 在不同模型形态下来源不同：

- 单人模型（SinglePose.*）：实现中会对“分数超过阈值的关键点”求平均作为 `pose.score`。
- 多人模型（MultiPose.*）：实现中将模型输出的框分数作为 `pose.score`。

### `pose.box`（通常仅多人模型出现）

`box` 为轴对齐矩形框（AABB），包含 `xMin/yMin/xMax/yMax/width/height`。该字段主要用于多人跟踪/去重等流程；如需与像素坐标严格对齐，推荐直接由 17 个 `keypoints` 自行计算外接框（例如对高置信度点取 min/max）。

### `pose.id`（仅多人模型 + 开启 tracking 时出现）

当使用多人模型并在加载配置中启用 `enableTracking: true` 时，每个 `Pose` 可能带有 `id`，用于跨帧标识同一人。

## 输出 JSON Schema（Draft 2020-12）

下面的 schema 描述“MoveNet `estimatePoses()` 的可序列化输出”。注意：库的 TypeScript 类型中 `score/name` 被标记为可选，但在 MoveNet 的实际实现里会为每个关键点填充 `name` 且输出 `score`。

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://example.local/schemas/movenet-estimatePoses-output.schema.json",
  "title": "MoveNet estimatePoses() Output",
  "type": "array",
  "items": { "$ref": "#/$defs/Pose" },
  "$defs": {
    "KeypointName": {
      "type": "string",
      "enum": [
        "nose",
        "left_eye",
        "right_eye",
        "left_ear",
        "right_ear",
        "left_shoulder",
        "right_shoulder",
        "left_elbow",
        "right_elbow",
        "left_wrist",
        "right_wrist",
        "left_hip",
        "right_hip",
        "left_knee",
        "right_knee",
        "left_ankle",
        "right_ankle"
      ]
    },
    "Keypoint": {
      "type": "object",
      "additionalProperties": false,
      "required": ["x", "y", "score", "name"],
      "properties": {
        "x": { "type": "number" },
        "y": { "type": "number" },
        "z": { "type": "number" },
        "score": { "type": "number", "minimum": 0, "maximum": 1 },
        "name": { "$ref": "#/$defs/KeypointName" }
      }
    },
    "BoundingBox": {
      "type": "object",
      "additionalProperties": false,
      "required": ["xMin", "yMin", "xMax", "yMax", "width", "height"],
      "properties": {
        "xMin": { "type": "number" },
        "yMin": { "type": "number" },
        "xMax": { "type": "number" },
        "yMax": { "type": "number" },
        "width": { "type": "number" },
        "height": { "type": "number" }
      }
    },
    "Pose": {
      "type": "object",
      "additionalProperties": false,
      "required": ["keypoints"],
      "properties": {
        "keypoints": {
          "type": "array",
          "minItems": 17,
          "maxItems": 17,
          "items": { "$ref": "#/$defs/Keypoint" }
        },
        "score": { "type": "number", "minimum": 0, "maximum": 1 },
        "keypoints3D": {
          "type": "array",
          "items": { "$ref": "#/$defs/Keypoint" }
        },
        "box": { "$ref": "#/$defs/BoundingBox" },
        "segmentation": { "type": "object" },
        "id": { "type": "integer" }
      }
    }
  }
}
```

## 示例 JSON（单人模型常见形态）

下面示例等价于 `JSON.stringify(poses, null, 2)` 的输出形态（数值仅示意）：

```json
[
  {
    "score": 0.78,
    "keypoints": [
      { "name": "nose", "x": 321.4, "y": 112.7, "score": 0.98 },
      { "name": "left_eye", "x": 309.2, "y": 101.5, "score": 0.96 },
      { "name": "right_eye", "x": 333.1, "y": 102.4, "score": 0.95 },
      { "name": "left_ear", "x": 295.6, "y": 110.9, "score": 0.88 },
      { "name": "right_ear", "x": 346.8, "y": 111.3, "score": 0.87 },
      { "name": "left_shoulder", "x": 274.3, "y": 182.6, "score": 0.93 },
      { "name": "right_shoulder", "x": 367.9, "y": 183.8, "score": 0.92 },
      { "name": "left_elbow", "x": 246.0, "y": 257.4, "score": 0.90 },
      { "name": "right_elbow", "x": 397.7, "y": 256.9, "score": 0.89 },
      { "name": "left_wrist", "x": 229.5, "y": 323.6, "score": 0.86 },
      { "name": "right_wrist", "x": 413.5, "y": 322.1, "score": 0.85 },
      { "name": "left_hip", "x": 293.8, "y": 332.4, "score": 0.91 },
      { "name": "right_hip", "x": 349.7, "y": 333.3, "score": 0.90 },
      { "name": "left_knee", "x": 286.9, "y": 420.2, "score": 0.88 },
      { "name": "right_knee", "x": 356.4, "y": 421.1, "score": 0.87 },
      { "name": "left_ankle", "x": 279.3, "y": 468.7, "score": 0.84 },
      { "name": "right_ankle", "x": 364.2, "y": 469.9, "score": 0.83 }
    ]
  }
]
```

