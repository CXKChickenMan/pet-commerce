/**
 * 轻提示封装（替代 uni.showToast）
 */
export function toast(message: string): void {
  if (!message) return
  showToast({
    message,
    position: 'middle'
  })
}

/**
 * 确认弹窗封装（替代 uni.showModal，返回 true 表示点击确认，false 表示取消）
 */
export async function confirmDialog(title: string, message: string): Promise<boolean> {
  try {
    await showConfirmDialog({
      title,
      message,
      confirmButtonColor: '#ffce2c'
    })
    return true
  } catch {
    return false
  }
}
