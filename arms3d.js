import * as T from './vendor/three-0.180.0/build/three.module.js';

// Both bones have a constant length. The palm target is gathered inward
// before the two-bone triangle is solved.
export const armStyle = Object.freeze({
  upperLength: .49,
  lowerLength: .49,
  upperRadius: .15,
  lowerRadius: .145,
  maxReach: .94,
});

export function solveArm(target, side, blend = 1, anchor = null) {
  if (!target) return null;
  const sign = side ? 1 : -1;
  const engagement = Math.min(1, Math.max(0, blend));
  const shoulder = new T.Vector3(
    sign * (1.49 + (.94 - 1.49) * engagement),
    1.45 - .10 * engagement,
    .20 + .70 * engagement,
  );
  if (anchor) shoulder.set(...anchor);

  const direction = new T.Vector3(...target).sub(shoulder);
  const reach = direction.length();
  if (reach < 1e-8) direction.set(sign, 0, .1).normalize();
  else direction.divideScalar(reach);

  const distance = Math.min(armStyle.maxReach, Math.max(.16, reach));
  const wrist = shoulder.clone().addScaledVector(direction, distance);

  // Keep the guide mirrored and away from the reachable sweep of the palm.
  // Phone and keyboard anchors have different ranges from free gestures.
  const guide = anchor && anchor[2] > .8
    ? new T.Vector3(sign * .49, -.39, .78)
    : new T.Vector3(sign * .40, .78, -.49);
  const bend = guide.clone().addScaledVector(direction, -guide.dot(direction));
  if (bend.lengthSq() < 1e-8) {
    bend.set(0, 0, 1).addScaledVector(direction, -direction.z);
  }
  bend.normalize();

  const upper = armStyle.upperLength;
  const lower = armStyle.lowerLength;
  const along = (upper ** 2 - lower ** 2 + distance ** 2) / (2 * distance);
  const height = Math.sqrt(Math.max(0, upper ** 2 - along ** 2));
  const elbow = shoulder.clone()
    .addScaledVector(direction, along)
    .addScaledVector(bend, height);
  return {shoulder: shoulder.toArray(), elbow: elbow.toArray(), wrist: wrist.toArray()};
}
