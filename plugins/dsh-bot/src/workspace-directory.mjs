// DSH 0.4 将工作区主目录移到了默认环境。旧宿主仍在工作区上提供 path。
export function workspaceDirectory(registry, space) {
  if (!space) return
  const path =
    space.defaultEnvironmentId != null && registry.environments?.mainDirectory
      ? registry.environments.mainDirectory(space.defaultEnvironmentId)
      : space.path
  if (typeof path === 'string' && path.length) return path
}
