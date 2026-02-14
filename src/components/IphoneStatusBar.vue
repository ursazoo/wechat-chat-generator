<template>
  <div class="phone-bar" :class="{dark: darkMode}">
    <div class="phone-time">{{ displayTimeHour }}:{{ displayTimeMinute }}</div>
    <div class="phone-sigle" :class="[`phone-sigle-v${signalBars}-${darkMode ? 'dark' : 'light'}`]">信号</div>
    <div v-if="networkType === 'wifi'" class="phone-wifi" :class="[`phone-wifi-v${wifiSignal}-${darkMode ? 'dark' : 'light'}`]">wifi</div>
    <div v-else class="phone-no-wifi">{{ networkType }}</div>
    <div class="phone-battery" :class="{'phone-battery-charge': isCharging, 'dark': darkMode}">
      <span class="battery-box">
        <span class="battery-width" :style="{width: batteryLevel + '%'}">电量</span>
        <i></i>
      </span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

/**
 * @function IphoneStatusBar
 * @description iPhone状态栏组件，使用背景图片实现
 */
interface Props {
  /** 状态栏显示时间，格式：HH:mm */
  time?: string
  /** 信号强度：1-4 */
  signalBars?: number
  /** WiFi强度：1-3 */
  wifiSignal?: number
  /** 网络类型 */
  networkType?: 'wifi' | '4G' | '5G' | 'LTE'
  /** 电池电量：0-100 */
  batteryLevel?: number
  /** 是否充电中 */
  isCharging?: boolean
  /** 是否深色模式 */
  darkMode?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  time: '',
  signalBars: 4,
  wifiSignal: 3,
  networkType: 'wifi',
  batteryLevel: 80,
  isCharging: false,
  darkMode: false
})

/**
 * @function displayTimeHour
 * @description 显示小时
 */
const displayTimeHour = computed(() => {
  if (props.time) {
    return props.time.split(':')[0]
  }
  const now = new Date()
  return now.getHours().toString().padStart(2, '0')
})

/**
 * @function displayTimeMinute
 * @description 显示分钟
 */
const displayTimeMinute = computed(() => {
  if (props.time) {
    return props.time.split(':')[1]
  }
  const now = new Date()
  return now.getMinutes().toString().padStart(2, '0')
})
</script>

<style scoped>
.phone-bar {
  height: 132px;
  display: flex;
  align-items: center;
  padding: 0 43px 0 95px;
  position: relative;
  z-index: 99999;
}

.phone-time {
  font-size: 45px;
  flex: 1;
  font-weight: 600;
}

.phone-sigle {
  width: 54px;
  height: 36px;
  background-repeat: no-repeat;
  margin-right: 6px;
  text-indent: -9999px;
}

.phone-sigle-v1-light {
  background-image: url(@/assets/icons/bar/ios-single-1-light.png);
}

.phone-sigle-v2-light {
  background-image: url(@/assets/icons/bar/ios-single-2-light.png);
}

.phone-sigle-v3-light {
  background-image: url(@/assets/icons/bar/ios-single-3-light.png);
}

.phone-sigle-v4-light {
  background-image: url(@/assets/icons/bar/ios-single-4-light.png);
}

.phone-sigle-v1-dark {
  background-image: url(@/assets/icons/bar/ios-single-1-dark.png);
}

.phone-sigle-v2-dark {
  background-image: url(@/assets/icons/bar/ios-single-2-dark.png);
}

.phone-sigle-v3-dark {
  background-image: url(@/assets/icons/bar/ios-single-3-dark.png);
}

.phone-sigle-v4-dark {
  background-image: url(@/assets/icons/bar/ios-single-4-dark.png);
}

.phone-wifi {
  width: 63px;
  height: 45px;
  background-repeat: no-repeat;
  margin-right: 6px;
  text-indent: -9999px;
}

.phone-wifi-v1-light {
  background-image: url(@/assets/icons/bar/ios-wifi-1-light.png);
}

.phone-wifi-v2-light {
  background-image: url(@/assets/icons/bar/ios-wifi-2-light.png);
}

.phone-wifi-v3-light {
  background-image: url(@/assets/icons/bar/ios-wifi-3-light.png);
}

.phone-wifi-v1-dark {
  background-image: url(@/assets/icons/bar/ios-wifi-1-dark.png);
}

.phone-wifi-v2-dark {
  background-image: url(@/assets/icons/bar/ios-wifi-2-dark.png);
}

.phone-wifi-v3-dark {
  background-image: url(@/assets/icons/bar/ios-wifi-3-dark.png);
}

.phone-no-wifi {
  text-indent: 0;
  font-size: 36px;
  font-weight: 500;
  text-align: center;
  width: 63px;
  height: auto;
  margin-right: 6px;
}

.phone-battery {
  width: 75px;
  height: 36px;
  background-image: url(@/assets/icons/bar/ios-battery-light.png);
  background-repeat: no-repeat;
  position: relative;
  padding: 7px;
  padding-right: 16px;
}

.phone-battery .battery-box {
  position: absolute;
  left: 5px;
  right: 15px;
}

.phone-battery .battery-box .battery-width {
  height: 22px;
  background: #000;
  width: 50%;
  display: block;
  border-radius: 4px;
  text-indent: -9999px;
}

.phone-battery.dark {
  background: url(@/assets/icons/bar/ios-battery-dark.png);
}

.phone-battery.dark .battery-width {
  background: #fff;
}

.phone-battery.dark.phone-battery-charge i {
  background: url(@/assets/icons/bar/ios-battery-charge-dark.png) no-repeat;
}

.phone-battery.phone-battery-charge .battery-width {
  background: #65c466;
}

.phone-battery.phone-battery-charge i {
  width: 18px;
  height: 36px;
  background: url(@/assets/icons/bar/ios-battery-charge-light.png) no-repeat;
  position: absolute;
  left: 50%;
  margin-left: -9px;
  top: 50%;
  margin-top: -18px;
}
</style>
