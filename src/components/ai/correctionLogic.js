// Utility to calculate angle between three points (A, B, C)
// B is the vertex (e.g., knee)
export const calculateAngle = (a, b, c) => {
    const radians = Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(a.y - b.y, a.x - b.x);
    let angle = Math.abs(radians * 180.0 / Math.PI);
    
    if (angle > 180.0) {
        angle = 360.0 - angle;
    }
    return angle;
};

// Squat Logic Class
import { KEYPOINT_SCORE_THRESHOLD, MOVENET_KEYPOINT_INDEX } from './poseConstants';

export class SquatCounter {
    constructor(options = {}) {
        this.keypointScoreThreshold = options.keypointScoreThreshold ?? KEYPOINT_SCORE_THRESHOLD;
        this.count = 0;
        this.stage = 'up'; // 'up' or 'down'
        this.feedback = "Ready";
        this.isCorrect = true;
    }

    setKeypointScoreThreshold(next) {
        if (typeof next === 'number' && !Number.isNaN(next)) {
            this.keypointScoreThreshold = next;
        }
    }

    // Keypoints indices for MoveNet Lightning:
    // 11: left_hip, 13: left_knee, 15: left_ankle
    // 12: right_hip, 14: right_knee, 16: right_ankle
    analyze(keypoints) {
        const leftHip = keypoints[MOVENET_KEYPOINT_INDEX.left_hip];
        const leftKnee = keypoints[MOVENET_KEYPOINT_INDEX.left_knee];
        const leftAnkle = keypoints[MOVENET_KEYPOINT_INDEX.left_ankle];
        
        const rightHip = keypoints[MOVENET_KEYPOINT_INDEX.right_hip];
        const rightKnee = keypoints[MOVENET_KEYPOINT_INDEX.right_knee];
        const rightAnkle = keypoints[MOVENET_KEYPOINT_INDEX.right_ankle];

        // Check confidence
        const t = this.keypointScoreThreshold;
        if (
            !leftHip || !leftKnee || !leftAnkle || !rightHip || !rightKnee || !rightAnkle ||
            leftHip.score < t || leftKnee.score < t || leftAnkle.score < t ||
            rightHip.score < t || rightKnee.score < t || rightAnkle.score < t
        ) {
            this.feedback = "Keep your full body in frame";
            return null;
        }

        // Calculate Knee Angle (Hip - Knee - Ankle)
        // Standing straight ~ 170-180 degrees
        // Squatting ~ 70-100 degrees
        const leftAngle = calculateAngle(leftHip, leftKnee, leftAnkle);
        const rightAngle = calculateAngle(rightHip, rightKnee, rightAnkle);
        
        // Use average angle for stability
        const angle = (leftAngle + rightAngle) / 2;

        // State Machine
        if (angle > 160) {
            this.stage = "up";
            this.feedback = "Squat";
        }
        
        if (angle < 90 && this.stage === "up") {
            this.stage = "down";
            this.count += 1;
            this.feedback = "Stand";
            this.isCorrect = true; // Simple valid squat
        }

        return {
            count: this.count,
            angle: Math.round(angle),
            stage: this.stage,
            feedback: this.feedback,
            isCorrect: this.isCorrect
        };
    }

    analyzeFrame(frame) {
        if (!frame?.keypoints) return null;
        const leftHip = frame.keypoints.left_hip;
        const leftKnee = frame.keypoints.left_knee;
        const leftAnkle = frame.keypoints.left_ankle;
        const rightHip = frame.keypoints.right_hip;
        const rightKnee = frame.keypoints.right_knee;
        const rightAnkle = frame.keypoints.right_ankle;

        const t = this.keypointScoreThreshold;
        if (
            !leftHip || !leftKnee || !leftAnkle || !rightHip || !rightKnee || !rightAnkle ||
            leftHip.score < t || leftKnee.score < t || leftAnkle.score < t ||
            rightHip.score < t || rightKnee.score < t || rightAnkle.score < t
        ) {
            this.feedback = "Keep your full body in frame";
            return null;
        }

        const angle = frame.angles?.kneeAvgDeg;
        if (typeof angle !== 'number') return null;

        if (angle > 160) {
            this.stage = "up";
            this.feedback = "Squat";
        }
        
        if (angle < 90 && this.stage === "up") {
            this.stage = "down";
            this.count += 1;
            this.feedback = "Stand";
            this.isCorrect = true;
        }

        return {
            count: this.count,
            angle: Math.round(angle),
            stage: this.stage,
            feedback: this.feedback,
            isCorrect: this.isCorrect
        };
    }

    reset() {
        this.count = 0;
        this.stage = 'up';
    }
}
