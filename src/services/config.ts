// ============================================================
// 全局配置：一键切换 Mock / 真实服务器
// ============================================================
// 当 USE_MOCK = true 时，所有 API 调用走本地 Mock 数据
// 当 USE_MOCK = false 时，调用真实服务器 API（需填写 API_BASE_URL）
// ============================================================

export const CONFIG = {
  USE_MOCK: true,
  API_BASE_URL: '', // 服务器 ready 后填写，如 'https://your-server.com/api'
  APP_NAME: '股息复利',
  DEFAULT_HOLDING_LIMIT: 5,
  VIP_MONTH_PRICE: 9.9,
  VIP_YEAR_PRICE: 68,
}
