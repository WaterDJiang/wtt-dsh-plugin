import { generatedMediaExtension, validateArtifact } from './artifact-validation.mjs';

// A review candidate requires its exact checksum. Ordinary message links only
// preview the current file and never serve as proof of a reviewed version.
export function reviewMediaPath(service, relative, hash, taskId) {
  if (!/^[a-f\d]{64}$/i.test(hash || '')) return relative;
  return conversationMediaPath(service, relative, taskId);
}

export function conversationMediaPath(service, relative, taskId) {
  if (!taskId || !relative?.startsWith('working/')
    || !/\.(?:png|jpe?g|webp|gif|mp4|webm|mp3|wav|m4a|aac|ogg|oga|opus|flac)$/i.test(relative)) return relative;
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
