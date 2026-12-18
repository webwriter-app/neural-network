import { html, nothing, render } from 'lit'
import {
  Chart,
  Legend,
  LineController,
  LineElement,
  LinearScale,
  PointElement,
  ScatterController,
  Tooltip,
} from 'chart.js'

Chart.register(
  Legend,
  LineController,
  LineElement,
  LinearScale,
  PointElement,
  ScatterController,
  Tooltip
)

const SERIES_COLORS = ['#1f77b4', '#ff7f0e']

/** Present the plotted values without adding focus stops or changing the chart's size. */
function plotValues(chart: Chart, caption: string, columns: string[], rows: (number | null | undefined)[][]) {
  const { canvas } = chart
  canvas.setAttribute('role', 'img')
  canvas.setAttribute('aria-label', caption)
  const target = canvas.nextElementSibling as HTMLElement
  render(rows.length && columns.length > 1 ? html`<table>
    <caption>${caption}</caption>
    <thead><tr>${columns.map(column => html`<th scope="col">${column}</th>`)}</tr></thead>
    <tbody>${rows.map(([key, ...values]) => html`<tr>
      <th scope="row">${key}</th>${values.map(value => html`<td>${value ?? ''}</td>`)}
    </tr>`)}</tbody>
  </table>` : nothing, target)
}

// Charts drawn into a container, kept so that they are updated and destroyed
// instead of stacked.
const charts = new WeakMap<HTMLElement, Map<string, Chart>>()

function chartFor(
  container: HTMLElement,
  key: string,
  create: (canvas: HTMLCanvasElement) => Chart
): Chart {
  let byKey = charts.get(container)
  if (!byKey) {
    byKey = new Map()
    charts.set(container, byKey)
  }
  let chart = byKey.get(key)
  if (chart && chart.canvas.isConnected) return chart
  chart?.destroy()
  const wrapper = container.appendChild(container.ownerDocument.createElement('div'))
  wrapper.style.position = 'relative'
  const canvas = wrapper.appendChild(container.ownerDocument.createElement('canvas'))
  const target = wrapper.appendChild(container.ownerDocument.createElement('div'))
  target.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap'
  chart = create(canvas)
  byKey.set(key, chart)
  return chart
}

/** Removes the charts that were drawn into the container. */
export function clearCharts(container: HTMLElement): void {
  for (const chart of charts.get(container)?.values() ?? []) chart.destroy()
  charts.delete(container)
  container.replaceChildren()
}

/** Scatter plot of points in the container. */
export function renderScatter(
  container: HTMLElement,
  points: { x: number; y: number }[],
  xLabel: string,
  yLabel: string,
  series: string
): void {
  clearCharts(container)
  container.style.width = '350px'
  container.style.height = '240px'
  const chart = chartFor(container, 'scatter', (canvas) =>
    new Chart(canvas, {
      type: 'scatter',
      data: { datasets: [{ label: series, data: points, backgroundColor: SERIES_COLORS[0] }] },
      options: {
        maintainAspectRatio: false,
        animation: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { title: { display: true, text: xLabel } },
          y: { title: { display: true, text: yLabel } },
        },
      },
    })
  )
  plotValues(chart, `${series} · ${xLabel} / ${yLabel}`, [xLabel, yLabel], points.map(({ x, y }) => [x, y]))
}

/**
 * Line charts of the training history: one chart per metric, with the
 * validation value (prefix val_) in the same chart.
 */
export function renderHistory(
  container: HTMLElement,
  history: Record<string, number>[],
  metrics: string[],
  xLabel: string
): void {
  for (const metric of metrics.filter((name) => !name.startsWith('val_'))) {
    const names = [metric, `val_${metric}`].filter(
      (name) => metrics.includes(name) && history.some((log) => name in log)
    )
    if (!names.length) continue
    const chart = chartFor(container, metric, (canvas) => {
      canvas.parentElement!.style.height = '100px'
      return new Chart(canvas, {
        type: 'line',
        data: { datasets: [] },
        plugins: [{
          id: 'history-values',
          afterUpdate(current) {
            const lines = current.data.datasets.filter((_, i) => current.isDatasetVisible(i))
            const axis = current.options.scales?.x?.title?.text
            const columns = [String(axis ?? xLabel), ...lines.map(line => line.label ?? metric)]
            const rows = Array.from({ length: lines[0]?.data.length ?? 0 }, (_, i) => [
              i + 1,
              ...lines.map(line => {
                const point = line.data[i]
                return point == null || typeof point === 'number' ? point ?? undefined : point.y
              }),
            ])
            plotValues(current, metric, columns, rows)
          },
        }],
        options: {
          maintainAspectRatio: false,
          animation: false,
          scales: {
            x: { type: 'linear', title: { display: true, text: xLabel } },
          },
        },
      })
    })
    const axis = chart.options.scales?.x
    if (axis?.type === 'linear' && axis.title) axis.title.text = xLabel
    chart.data.datasets = names.map((name, index) => ({
      label: name,
      data: history.map((log, i) => ({ x: i + 1, y: log[name] })),
      borderColor: SERIES_COLORS[index],
      backgroundColor: SERIES_COLORS[index],
      pointRadius: 2,
    }))
    chart.update()
  }
}
