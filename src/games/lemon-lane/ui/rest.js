// The resting scene at the end of a chapter: the lane in that chapter's light, with what she made, and three equal choices.
export function restView(app, scene, props) {
  scene.el.textContent = 'rest';
  return { destroy() {} };
}
