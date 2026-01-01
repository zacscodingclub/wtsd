export function renderScheduleComponent(component) {
  const config = component.config || {}
  const startTime = config.start_time || "06:00"
  const endTime = config.end_time || "21:00"
  const interval = config.interval || 30

  const startHour = parseInt(startTime.split(":")[0])
  const endHour = parseInt(endTime.split(":")[0])

  let html = '<div class="h-full flex flex-col text-xs">'
  html += '<div class="font-semibold p-1 border-b">Schedule</div>'
  html += '<div class="flex-1 overflow-hidden">'

  for (let hour = startHour; hour <= endHour; hour++) {
    const displayHour = hour > 12 ? hour - 12 : hour
    const ampm = hour >= 12 ? "pm" : "am"

    html += `<div class="flex border-b border-gray-300 h-6">
      <div class="w-12 text-right pr-1 text-gray-600 shrink-0">${displayHour}${ampm}</div>
      <div class="flex-1 border-l border-gray-300"></div>
    </div>`

    if (interval === 30) {
      html += `<div class="flex border-b border-gray-200 h-6">
        <div class="w-12 shrink-0"></div>
        <div class="flex-1 border-l border-gray-200"></div>
      </div>`
    }
  }

  html += '</div></div>'
  return html
}

export function renderTaskListComponent(component) {
  const config = component.config || {}
  const rows = config.rows || 8
  const checkboxStyle = config.checkbox_style || "square"
  const title = config.title || "Tasks"

  const checkbox = checkboxStyle === "circle" ? "○" : "□"

  let html = '<div class="h-full flex flex-col text-xs">'
  html += `<div class="font-semibold p-1 border-b">${title}</div>`
  html += '<div class="flex-1 overflow-hidden">'

  for (let i = 0; i < rows; i++) {
    html += `<div class="flex items-center border-b border-gray-200 h-6 px-1">
      <span class="mr-2">${checkbox}</span>
      <div class="flex-1 border-b border-dotted border-gray-300"></div>
    </div>`
  }

  html += '</div></div>'
  return html
}

export function renderNotesComponent(component) {
  const config = component.config || {}
  const lineStyle = config.line_style || "lined"
  const title = config.title || "Notes"

  let html = '<div class="h-full flex flex-col text-xs">'
  html += `<div class="font-semibold p-1 border-b">${title}</div>`
  html += '<div class="flex-1 overflow-hidden">'

  const lineClass = lineStyle === "dotted" ? "border-dotted" :
                    lineStyle === "grid" ? "border-gray-300" :
                    lineStyle === "blank" ? "border-transparent" : "border-gray-200"

  for (let i = 0; i < 20; i++) {
    html += `<div class="h-5 border-b ${lineClass}"></div>`
  }

  html += '</div></div>'
  return html
}

export function renderComponent(component) {
  switch (component.type) {
    case "schedule":
      return renderScheduleComponent(component)
    case "task_list":
      return renderTaskListComponent(component)
    case "notes":
      return renderNotesComponent(component)
    default:
      return `<span class="text-xs p-1">${component.type}</span>`
  }
}
