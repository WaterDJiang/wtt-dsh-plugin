import { generatedMediaExtension, validateArtifact } from './artifact-validation.mjs';

// Prefer the project's exact path. A task-local shorthand is only meaningful for
// a pinned candidate. A changed file or a rejected path must never fall through.
export function reviewMediaPath(service, relative, hash, taskId) {
  if (!taskId || !relative?.startsWith('working/') || !/^[a-f\d]{64}$/i.test(hash || '')
    || !/\.(?:png|jpe?g|webp|gif|mp4|webm)$/i.test(relative)) return relative;
  try {
    service.projectFiles.resolve(relative);
    return relative;
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  // Video range requests only need the task directory, never all artifacts or session state.
  const task = service.store.db.prepare('SELECT id,requirement_id AS requirementId FROM course_tasks WHERE id=?').get(taskId);
  if (!task) throw new Error('找不到对应的审核任务，请重新打开当前待办。');
  return `courses/${task.requirementId}/tasks/${task.id}/${relative}`;
}

export async function readReviewImage(service, relative, hash) {
  if (!/^[a-f\d]{64}$/i.test(hash || '')) throw new Error('候选图片缺少有效的 SHA-256，请重新核对当前问题');
  if (!/\.(png|jpe?g|webp|gif)$/i.test(relative || '')) throw new Error('候选预览仅支持 PNG、JPEG、WebP 和 GIF 图片');
  const file = service.projectFiles.read(relative, hash.toLowerCase());
  const extension = generatedMediaExtension('image', file.bytes);
  // Preview uses the real encoding; original files and registration rules stay intact.
  const checked = await validateArtifact('image', `candidate${extension}`, file.bytes, { pythonExecutable: service.python });
  service.projectFiles.read(relative, file.hash);
  return { ...file, mime: checked.mime };
}
