import type { MetricType, MetricConfig } from '../types'

export const metricConfigs: Record<MetricType, MetricConfig> = {
  temperature: {
    unit: '°C',
    precision: 1,
    minNormal: 10,
    maxNormal: 28,
    maxWarning: 30,
    maxCritical: 35,
    icon: '🌡️'
  },
  humidity: {
    unit: '%RH',
    precision: 1,
    minNormal: 30,
    maxNormal: 70,
    minWarning: 20,
    maxWarning: 80,
    minCritical: 10,
    maxCritical: 90,
    icon: '💧'
  },
  pressure: {
    unit: 'MPa',
    precision: 2,
    minNormal: 0.1,
    maxNormal: 5.0,
    maxWarning: 6.0,
    maxCritical: 8.0,
    icon: '⚗️'
  },
  flow: {
    unit: 'L/min',
    precision: 1,
    minNormal: 10,
    maxNormal: 300,
    minWarning: 5,
    maxWarning: 400,
    minCritical: 0,
    maxCritical: 500,
    icon: '🌊'
  },
  speed: {
    unit: 'RPM',
    precision: 0,
    minNormal: 500,
    maxNormal: 2000,
    maxWarning: 2500,
    maxCritical: 3000,
    icon: '⚙️'
  },
  current: {
    unit: 'A',
    precision: 1,
    minNormal: 0.5,
    maxNormal: 20,
    maxWarning: 25,
    maxCritical: 30,
    icon: '⚡'
  },
  status: {
    unit: '',
    precision: 0,
    minNormal: 0,
    maxNormal: 1,
    icon: '🔘'
  },
  counter: {
    unit: 'L',
    precision: 0,
    minNormal: 0,
    maxNormal: 999999,
    icon: '📊'
  }
}

export function getMetricStatus(value: number, config: MetricConfig): 'normal' | 'warning' | 'critical' {
  if (config.maxCritical !== undefined && value > config.maxCritical) return 'critical'
  if (config.minCritical !== undefined && value < config.minCritical) return 'critical'
  if (config.maxWarning !== undefined && value > config.maxWarning) return 'warning'
  if (config.minWarning !== undefined && value < config.minWarning) return 'warning'
  if (value > config.maxNormal || value < config.minNormal) return 'warning'
  return 'normal'
}

export function formatValue(value: number, config: MetricConfig): string {
  return value.toFixed(config.precision)
}

export function getStatusMessage(registerName: string, value: number, config: MetricConfig, status: 'normal' | 'warning' | 'critical'): string {
  if (status === 'critical') {
    return `${registerName}严重异常: ${formatValue(value, config)}${config.unit}`
  }
  if (status === 'warning') {
    return `${registerName}超出正常范围: ${formatValue(value, config)}${config.unit}`
  }
  return `${registerName}正常`
}
