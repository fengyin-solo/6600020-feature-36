export type MetricType = 'temperature' | 'humidity' | 'pressure' | 'flow' | 'speed' | 'current' | 'status' | 'counter'

export interface ModbusRegister {
  address: number
  name: string
  type: 'coil' | 'discrete' | 'holding' | 'input'
  value: number | boolean
  unit: string
  updatedAt: number
  metricType: MetricType
}

export interface MetricConfig {
  unit: string
  precision: number
  minNormal: number
  maxNormal: number
  minWarning?: number
  maxWarning?: number
  minCritical?: number
  maxCritical?: number
  icon: string
}

export interface Device {
  id: string
  name: string
  ip: string
  port: number
  slaveId: number
  online: boolean
  registers: ModbusRegister[]
}

export interface Alarm {
  id: string
  deviceId: string
  register: string
  message: string
  level: 'info' | 'warning' | 'critical'
  timestamp: number
  acknowledged: boolean
}
