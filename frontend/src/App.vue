<template>
  <div class="flex h-screen">
    <!-- Sidebar -->
    <div class="w-64 bg-gray-900 p-4 flex flex-col gap-3 border-r border-gray-800 overflow-y-auto">
      <h1 class="text-lg font-bold text-orange-400">Modbus 工业监控</h1>
      <div class="flex gap-2">
        <button @click="startPoll" :disabled="store.isPolling" class="flex-1 bg-green-700 py-1.5 rounded text-xs hover:bg-green-600 disabled:opacity-50">
          {{ store.isPolling ? '采集中...' : '开始采集' }}
        </button>
        <button @click="stopPoll" :disabled="!store.isPolling" class="flex-1 bg-red-700 py-1.5 rounded text-xs hover:bg-red-600 disabled:opacity-50">
          停止
        </button>
      </div>
      <div>
        <label class="text-gray-400 text-xs">轮询间隔: {{ store.pollInterval }}ms</label>
        <input type="range" v-model.number="store.pollInterval" min="200" max="5000" step="100" class="w-full" />
      </div>

      <h3 class="text-gray-400 text-xs mt-2">设备列表</h3>
      <div v-for="d in store.devices" :key="d.id" @click="store.selectedDevice = d"
        class="bg-gray-800 rounded p-2 cursor-pointer text-sm"
        :class="store.selectedDevice?.id === d.id ? 'ring-1 ring-orange-500' : ''">
        <div class="flex justify-between">
          <span>{{ d.name }}</span>
          <span class="w-2 h-2 rounded-full mt-1.5" :class="d.online ? 'bg-green-500' : 'bg-red-500'"></span>
        </div>
        <div class="text-xs text-gray-500">{{ d.ip }}:{{ d.port }} [{{ d.slaveId }}]</div>
      </div>

      <div v-if="store.criticalAlarms.length" class="bg-red-900/50 rounded p-2 mt-2">
        <h4 class="text-red-400 text-xs font-bold">⚠ 严重告警 {{ store.criticalAlarms.length }}</h4>
        <div v-for="a in store.criticalAlarms.slice(0, 3)" :key="a.id" class="text-xs text-red-300 mt-1 truncate">
          {{ a.message }}
        </div>
      </div>

      <div class="text-xs text-gray-600 mt-auto">
        在线: {{ store.onlineDevices.length }}/{{ store.devices.length }}
      </div>
    </div>

    <!-- Main Dashboard -->
    <div class="flex-1 flex flex-col gap-3 p-4 overflow-y-auto">
      <!-- Register Gauges -->
      <div class="grid grid-cols-4 gap-3">
        <template v-for="d in store.devices" :key="d.id">
          <div v-for="r in d.registers" :key="`${d.id}_${r.address}`"
            class="bg-gray-900 rounded-xl p-3 transition-all duration-300"
            :class="getStatusBorderClass(getStatus(r, d.online))"
            :title="getStatusTooltip(r, d.online)">
            <div class="flex justify-between items-start">
              <div class="text-xs text-gray-400">{{ d.name }}</div>
              <div class="text-lg">{{ getMetricIcon(r) }}</div>
            </div>
            <div class="flex items-baseline gap-1 mt-1">
              <div class="text-2xl font-bold" :class="getStatusClass(getStatus(r, d.online))">
                {{ formatRegisterValue(r) }}
              </div>
              <div class="text-xs text-gray-500">{{ getRegisterUnit(r) }}</div>
            </div>
            <div class="flex justify-between items-center mt-1">
              <div class="text-xs text-gray-500">{{ r.name }}</div>
              <div class="text-xs" :class="getStatusClass(getStatus(r, d.online))">
                {{ getStatusIcon(getStatus(r, d.online)) }}
              </div>
            </div>
          </div>
        </template>
      </div>

      <!-- Chart -->
      <div class="bg-gray-900 rounded-xl p-3 flex-1">
        <h3 class="text-sm text-gray-400 mb-2">
          实时趋势 — {{ store.selectedDevice?.name || '选择设备' }}
        </h3>
        <TrendChart />
      </div>

      <!-- Alarm List -->
      <div class="bg-gray-900 rounded-xl p-3 max-h-48 overflow-y-auto">
        <h3 class="text-sm text-gray-400 mb-2">告警记录</h3>
        <div v-for="a in store.alarms.slice(0, 10)" :key="a.id"
          class="flex justify-between text-xs bg-gray-800 rounded p-2 mb-1"
          :class="{ 'border-l-4 border-red-500': a.level === 'critical', 'border-l-4 border-yellow-500': a.level === 'warning' }">
          <span>{{ a.message }}</span>
          <div class="flex gap-2">
            <span class="text-gray-500">{{ new Date(a.timestamp).toLocaleTimeString() }}</span>
            <button v-if="!a.acknowledged" @click="store.acknowledgeAlarm(a.id)" class="text-blue-400 hover:underline">确认</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue'
import { useModbusStore } from './store/modbus'
import TrendChart from './components/TrendChart.vue'
import type { ModbusRegister } from './types'

const store = useModbusStore()
let timer: number | null = null

function startPoll() {
  store.isPolling = true
  timer = window.setInterval(() => store.simulatePoll(), store.pollInterval)
}

function stopPoll() {
  store.isPolling = false
  if (timer) { clearInterval(timer); timer = null }
}

function getStatus(reg: ModbusRegister, isOnline: boolean): 'normal' | 'warning' | 'critical' | 'offline' {
  if (!isOnline) return 'offline'
  if (typeof reg.value === 'boolean') return 'normal'
  const config = store.metricConfigs[reg.metricType]
  return store.getMetricStatus(reg.value as number, config)
}

function getStatusClass(status: 'normal' | 'warning' | 'critical' | 'offline'): string {
  switch (status) {
    case 'normal': return 'text-green-400'
    case 'warning': return 'text-yellow-400'
    case 'critical': return 'text-red-400'
    case 'offline': return 'text-gray-600'
  }
}

function getStatusBorderClass(status: 'normal' | 'warning' | 'critical' | 'offline'): string {
  switch (status) {
    case 'normal': return 'border-l-4 border-green-500'
    case 'warning': return 'border-l-4 border-yellow-500'
    case 'critical': return 'border-l-4 border-red-500 animate-pulse'
    case 'offline': return ''
  }
}

function getStatusIcon(status: 'normal' | 'warning' | 'critical' | 'offline'): string {
  switch (status) {
    case 'normal': return '✓'
    case 'warning': return '⚠'
    case 'critical': return '🚨'
    case 'offline': return '⚫'
  }
}

function formatRegisterValue(reg: ModbusRegister): string {
  if (typeof reg.value === 'boolean') {
    return reg.value ? 'ON' : 'OFF'
  }
  const config = store.metricConfigs[reg.metricType]
  return store.formatValue(reg.value as number, config)
}

function getRegisterUnit(reg: ModbusRegister): string {
  const config = store.metricConfigs[reg.metricType]
  return config.unit || reg.unit
}

function getStatusTooltip(reg: ModbusRegister, isOnline: boolean): string {
  const status = getStatus(reg, isOnline)
  if (status === 'offline') return '设备离线'
  if (typeof reg.value === 'boolean') return reg.value ? '运行中' : '已停止'
  const config = store.metricConfigs[reg.metricType]
  return store.getStatusMessage(reg.name, reg.value as number, config, status)
}

function getMetricIcon(reg: ModbusRegister): string {
  const config = store.metricConfigs[reg.metricType]
  return config.icon
}

onMounted(() => store.initMockDevices())
onUnmounted(() => stopPoll())
</script>
