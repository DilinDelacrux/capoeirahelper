const WARMUP_STEPS = [
  ["颈部", "慢慢左右转头，保持肩膀放松。"],
  ["肩胛骨", "肩胛向前、向上、向后、向下画圈。"],
  ["手肘", "屈肘后用前臂画小圈。"],
  ["手腕", "手腕顺时针、逆时针各绕几圈。"],
  ["胸腔", "双手扶腰，胸口左右旋转，不甩头。"],
  ["腰部", "双手扶髋，骨盆慢慢画圈。"],
  ["大腿", "抬膝到舒适高度，身体保持直立。"],
  ["小腿", "脚跟抬起再落下，动作轻。"],
  ["脚踝", "脚尖轻点地，脚踝画圈。"],
];

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function renderWarmupChecklist({ app }) {
  app.innerHTML = `
    <div class="section-heading warmup-heading">
      <div>
        <p class="eyebrow">WARMUP</p>
        <h1>热身小工具</h1>
        <p>按图从上到下、从左到右活动关节，身体热起来后再开始训练。</p>
      </div>
    </div>

    <section class="panel warmup-grid-tool">
      <img class="warmup-grid-image" src="./assets/warmup/warmup-grid.png" alt="颈部、肩胛骨、手肘、手腕、胸腔、腰部、大腿、小腿、脚踝热身动作九宫格">
      <ol class="warmup-step-list">
        ${WARMUP_STEPS.map(([title, note]) => `
          <li>
            <strong>${escapeHtml(title)}</strong>
            <span>${escapeHtml(note)}</span>
          </li>`).join("")}
      </ol>
    </section>`;
}