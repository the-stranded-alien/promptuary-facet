/**
 * Promptuary theme for Apache ECharts (v5/v6).
 *
 *   npm i echarts
 *   import * as echarts from 'echarts/core'
 *   import { registerPromptuaryThemes } from './echarts-theme.js'
 *   registerPromptuaryThemes(echarts)
 *   const chart = echarts.init(el, isDark ? 'promptuary-dark' : 'promptuary', { renderer: 'svg' })
 *
 * The categorical order is chosen so neighbouring series never share a hue
 * family: violet, teal, magenta, amber, coral, then the tints. Use at most
 * five series per chart before grouping the rest into "Other".
 */

export const PALETTE = {
  light: ['#581CF9', '#21A98D', '#EB2C87', '#FEAA02', '#F75153', '#9D7BFF', '#0B7560', '#B8166A'],
  dark:  ['#9D7BFF', '#3DD6B3', '#FF6BB0', '#FEAA02', '#FF7D7F', '#C7B4FF', '#21A98D', '#EB2C87'],
}

/** Sequential (one hue, light → strong) for heatmaps and choropleths. */
export const SEQUENTIAL = {
  light: ['#F1EBFF', '#D4C4FE', '#A98BFC', '#7B4FFA', '#581CF9', '#3A0FB0'],
  dark:  ['#221D45', '#35287A', '#4B33B8', '#6C4AF0', '#9D7BFF', '#D2C4FF'],
}

/** Diverging (teal ← neutral → coral) for above/below a target. */
export const DIVERGING = ['#0B7560', '#21A98D', '#9ED9CB', '#ECEAF4', '#F9B1B2', '#F75153', '#C42B2E']

function theme(mode) {
  const dark = mode === 'dark'
  const text1 = dark ? '#F3F1FF' : '#13111F'
  const text3 = dark ? '#A6A1C9' : '#57537A'
  const line = dark ? '#2B2748' : '#E3E1F0'
  const surface = dark ? '#16142A' : '#FFFFFF'
  const axis = {
    axisLine: { show: true, lineStyle: { color: line } },
    axisTick: { show: false },
    axisLabel: { color: text3, fontSize: 12 },
    splitLine: { show: true, lineStyle: { color: line, type: [4, 4] } },
    splitArea: { show: false },
  }
  return {
    color: PALETTE[mode],
    backgroundColor: 'transparent',
    textStyle: { fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif', color: text1 },
    title: { textStyle: { color: text1, fontWeight: 600, fontSize: 15 }, subtextStyle: { color: text3, fontSize: 12 } },
    legend: { textStyle: { color: text3, fontSize: 12 }, icon: 'roundRect', itemWidth: 10, itemHeight: 10, itemGap: 16 },
    tooltip: {
      backgroundColor: surface,
      borderColor: line,
      borderWidth: 1,
      padding: [8, 12],
      textStyle: { color: text1, fontSize: 12 },
      extraCssText: `border-radius:10px;box-shadow:${dark ? '0 8px 24px rgba(0,0,0,.5)' : '0 8px 24px rgba(30,20,80,.12)'};`,
      axisPointer: { lineStyle: { color: dark ? '#3E3966' : '#C9C5DE' }, crossStyle: { color: dark ? '#3E3966' : '#C9C5DE' } },
    },
    grid: { left: 8, right: 16, top: 40, bottom: 8, containLabel: true },
    categoryAxis: { ...axis, splitLine: { show: false } },
    valueAxis: { ...axis, axisLine: { show: false } },
    timeAxis: { ...axis, splitLine: { show: false } },
    logAxis: axis,
    line: { symbol: 'circle', symbolSize: 6, showSymbol: false, smooth: 0.25, lineStyle: { width: 2.25 } },
    bar: { itemStyle: { borderRadius: [6, 6, 0, 0] }, barMaxWidth: 28 },
    pie: { itemStyle: { borderColor: surface, borderWidth: 2, borderRadius: 6 } },
    scatter: { symbolSize: 8, itemStyle: { opacity: 0.85 } },
    gauge: { axisLine: { lineStyle: { color: [[1, line]] } } },
    visualMap: { inRange: { color: SEQUENTIAL[mode] }, textStyle: { color: text3 } },
    dataZoom: { borderColor: line, fillerColor: dark ? 'rgba(157,123,255,.18)' : 'rgba(88,28,249,.08)', handleStyle: { color: surface, borderColor: dark ? '#9D7BFF' : '#581CF9' } },
    markLine: { lineStyle: { color: text3, type: 'dashed' }, label: { color: text3 } },
  }
}

export const promptuaryLight = theme('light')
export const promptuaryDark = theme('dark')

export function registerPromptuaryThemes(echarts) {
  echarts.registerTheme('promptuary', promptuaryLight)
  echarts.registerTheme('promptuary-dark', promptuaryDark)
}

/** Shared base option every chart should start from (animation respects reduced motion). */
export function baseOption() {
  const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
  return { animation: !reduce, animationDuration: 600, animationEasing: 'cubicOut', aria: { enabled: true, decal: { show: false } } }
}
