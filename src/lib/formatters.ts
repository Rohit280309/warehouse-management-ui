const dateTimeFormatter = new Intl.DateTimeFormat(undefined, {
  year: 'numeric',
  month: 'short',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
})

const shortDateFormatter = new Intl.DateTimeFormat(undefined, {
  month: 'short',
  day: '2-digit',
})

export function formatDateTime(value: string | Date): string {
  const date = typeof value === 'string' ? new Date(value) : value
  if (Number.isNaN(date.getTime())) {
    return typeof value === 'string' ? value : ''
  }
  return dateTimeFormatter.format(date)
}

export function formatShortDate(value: string): string {
  const parsed = new Date(`${value}T00:00:00`)
  if (Number.isNaN(parsed.getTime())) {
    return value
  }
  return shortDateFormatter.format(parsed)
}

export function formatPercentage(value: number): string {
  return `${Number.isInteger(value) ? value : value.toFixed(1)}%`
}

export function formatSignedDelta(value: number): string {
  if (value > 0) return `+${value}`
  return `${value}`
}

export function formatMovementReference(id: string): string {
  return `MOV-${id.slice(0, 8).toUpperCase()}`
}
