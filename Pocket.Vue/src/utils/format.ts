/**
 * 格式化日期字符串为本地化显示
 */
export function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return '';
  return new Date(dateStr).toLocaleString('zh-CN');
}
