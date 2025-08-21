'use client'

import { useEffect, useRef } from 'react'
import mermaid from 'mermaid'

interface MermaidProps {
  chart: string
  className?: string
}

export default function MermaidRenderer({ chart, className = '' }: MermaidProps) {
  const chartRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    // 初始化Mermaid配置
    mermaid.initialize({
      startOnLoad: false,
      theme: 'default',
      securityLevel: 'loose',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
      fontSize: 14,
      flowchart: {
        useMaxWidth: true,
        htmlLabels: true,
        curve: 'basis'
      },
      sequence: {
        diagramMarginX: 50,
        diagramMarginY: 10,
        actorMargin: 50,
        width: 150,
        height: 65,
        boxMargin: 10,
        boxTextMargin: 5,
        noteMargin: 10,
        messageMargin: 35,
        mirrorActors: true,
        bottomMarginAdj: 1,
        useMaxWidth: true,
        rightAngles: false,
        showSequenceNumbers: false
      },
      gantt: {
        titleTopMargin: 25,
        barHeight: 20,
        fontSizeFactor: 1,
        fontSizeSection: 11,
        bottomPadding: 4,
        sectionFontSize: 10,
        numberSectionStyles: 4
      }
    })

    const renderChart = async () => {
      if (chartRef.current) {
        try {
          // 生成唯一的ID
          const chartId = `mermaid-${Math.random().toString(36).substr(2, 9)}`
          
          // 清除之前的内容
          chartRef.current.innerHTML = ''
          
          // 渲染图表
          const { svg } = await mermaid.render(chartId, chart)
          chartRef.current.innerHTML = svg
          
          // 添加一些样式优化
          const svgElement = chartRef.current.querySelector('svg')
          if (svgElement) {
            svgElement.style.maxWidth = '100%'
            svgElement.style.height = 'auto'
            svgElement.style.display = 'block'
            svgElement.style.margin = '0 auto'
          }
        } catch (error) {
          console.error('Mermaid rendering error:', error)
          chartRef.current.innerHTML = `
            <div class="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
              <p class="font-medium">图表渲染错误</p>
              <pre class="text-sm mt-2 whitespace-pre-wrap">${chart}</pre>
            </div>
          `
        }
      }
    }

    renderChart()
  }, [chart])

  return (
    <div className={`mermaid-container my-8 ${className}`}>
      <div 
        ref={chartRef} 
        className="bg-white border border-gray-200 rounded-lg p-6 overflow-auto"
        style={{ minHeight: '200px' }}
      />
    </div>
  )
}