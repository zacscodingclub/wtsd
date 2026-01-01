import { Controller } from "@hotwired/stimulus"

export default class extends Controller {
  static targets = ["content"]

  connect() {
    this.currentComponent = null
    this.boundHandler = this.handleComponentSelected.bind(this)
    window.addEventListener("canvas:componentSelected", this.boundHandler)
  }

  disconnect() {
    window.removeEventListener("canvas:componentSelected", this.boundHandler)
  }

  handleComponentSelected(event) {
    const { component } = event.detail
    this.currentComponent = component
    this.renderProperties(component)
  }

  renderProperties(component) {
    if (!component) {
      this.contentTarget.innerHTML = '<p class="text-gray-500 text-sm">Select a component to edit its properties.</p>'
      return
    }

    let fieldsHtml = ""

    switch (component.type) {
      case "schedule":
        fieldsHtml = this.scheduleFields(component.config)
        break
      case "task_list":
        fieldsHtml = this.taskListFields(component.config)
        break
      case "notes":
        fieldsHtml = this.notesFields(component.config)
        break
    }

    this.contentTarget.innerHTML = `
      <h3 class="font-medium mb-3 capitalize">${component.type.replace('_', ' ')}</h3>
      ${fieldsHtml}
      ${this.positionFields(component)}
    `
  }

  scheduleFields(config) {
    return `
      <div class="space-y-3">
        <div>
          <label class="block text-sm text-gray-600 mb-1">Start Time</label>
          <input type="time" name="start_time" value="${config.start_time || '06:00'}"
                 class="w-full border rounded px-2 py-1 text-sm"
                 data-action="change->properties-panel#updateConfig">
        </div>
        <div>
          <label class="block text-sm text-gray-600 mb-1">End Time</label>
          <input type="time" name="end_time" value="${config.end_time || '21:00'}"
                 class="w-full border rounded px-2 py-1 text-sm"
                 data-action="change->properties-panel#updateConfig">
        </div>
        <div>
          <label class="block text-sm text-gray-600 mb-1">Interval (minutes)</label>
          <select name="interval" class="w-full border rounded px-2 py-1 text-sm"
                  data-action="change->properties-panel#updateConfig">
            <option value="15" ${config.interval === 15 ? 'selected' : ''}>15 min</option>
            <option value="30" ${config.interval === 30 ? 'selected' : ''}>30 min</option>
            <option value="60" ${config.interval === 60 ? 'selected' : ''}>1 hour</option>
          </select>
        </div>
      </div>
    `
  }

  taskListFields(config) {
    return `
      <div class="space-y-3">
        <div>
          <label class="block text-sm text-gray-600 mb-1">Title</label>
          <input type="text" name="title" value="${config.title || ''}"
                 class="w-full border rounded px-2 py-1 text-sm"
                 data-action="change->properties-panel#updateConfig">
        </div>
        <div>
          <label class="block text-sm text-gray-600 mb-1">Number of Rows</label>
          <input type="number" name="rows" value="${config.rows || 8}" min="1" max="20"
                 class="w-full border rounded px-2 py-1 text-sm"
                 data-action="change->properties-panel#updateConfig">
        </div>
        <div>
          <label class="block text-sm text-gray-600 mb-1">Row Height (px)</label>
          <input type="number" name="row_height" value="${config.row_height || 24}" min="16" max="48" step="2"
                 class="w-full border rounded px-2 py-1 text-sm"
                 data-action="change->properties-panel#updateConfig">
        </div>
      </div>
    `
  }

  notesFields(config) {
    return `
      <div class="space-y-3">
        <div>
          <label class="block text-sm text-gray-600 mb-1">Title</label>
          <input type="text" name="title" value="${config.title || ''}"
                 class="w-full border rounded px-2 py-1 text-sm"
                 data-action="change->properties-panel#updateConfig">
        </div>
        <div>
          <label class="block text-sm text-gray-600 mb-1">Line Style</label>
          <select name="line_style" class="w-full border rounded px-2 py-1 text-sm"
                  data-action="change->properties-panel#updateConfig">
            <option value="lined" ${config.line_style === 'lined' ? 'selected' : ''}>Lined</option>
            <option value="dotted" ${config.line_style === 'dotted' ? 'selected' : ''}>Dotted</option>
            <option value="grid" ${config.line_style === 'grid' ? 'selected' : ''}>Grid</option>
          </select>
        </div>
        <div>
          <label class="block text-sm text-gray-600 mb-1">Row Height (px)</label>
          <input type="number" name="row_height" value="${config.row_height || 24}" min="16" max="48" step="2"
                 class="w-full border rounded px-2 py-1 text-sm"
                 data-action="change->properties-panel#updateConfig">
        </div>
      </div>
    `
  }

  getCanvasController() {
    const canvas = document.querySelector("[data-controller='canvas']")
    return this.application.getControllerForElementAndIdentifier(canvas, "canvas")
  }

  positionFields(component) {
    const pos = component.position || { x: 0, y: 0 }
    const size = component.size || { width: 30, height: 20 }

    return `
      <div class="border-t pt-3 mt-3">
        <h4 class="text-xs font-medium text-gray-500 uppercase mb-2">Position & Size</h4>
        <div class="grid grid-cols-2 gap-2">
          <div>
            <label class="block text-xs text-gray-600 mb-1">X (%)</label>
            <input type="number" name="position_x" value="${pos.x.toFixed(1)}" min="0" max="100" step="1"
                   class="w-full border rounded px-2 py-1 text-sm"
                   data-action="change->properties-panel#updatePosition">
          </div>
          <div>
            <label class="block text-xs text-gray-600 mb-1">Y (%)</label>
            <input type="number" name="position_y" value="${pos.y.toFixed(1)}" min="0" max="100" step="1"
                   class="w-full border rounded px-2 py-1 text-sm"
                   data-action="change->properties-panel#updatePosition">
          </div>
          <div>
            <label class="block text-xs text-gray-600 mb-1">Width (%)</label>
            <input type="number" name="size_width" value="${size.width.toFixed(1)}" min="5" max="100" step="1"
                   class="w-full border rounded px-2 py-1 text-sm"
                   data-action="change->properties-panel#updatePosition">
          </div>
          <div>
            <label class="block text-xs text-gray-600 mb-1">Height (%)</label>
            <input type="number" name="size_height" value="${size.height.toFixed(1)}" min="5" max="100" step="1"
                   class="w-full border rounded px-2 py-1 text-sm"
                   data-action="change->properties-panel#updatePosition">
          </div>
        </div>
      </div>
    `
  }

  updateConfig(event) {
    if (!this.currentComponent) return

    const field = event.target.name
    let value = event.target.value

    if (field === "rows" || field === "interval" || field === "row_height") {
      value = parseInt(value, 10)
    }

    const canvasController = this.getCanvasController()

    canvasController.updateComponentConfig(this.currentComponent.id, { [field]: value })
  }

  updatePosition(event) {
    if (!this.currentComponent) return

    const field = event.target.name
    const value = parseFloat(event.target.value)
    if (isNaN(value)) return  // Reject invalid input

    const canvasController = this.getCanvasController()

    const pos = { ...(this.currentComponent.position || { x: 0, y: 0 }) }
    const size = { ...(this.currentComponent.size || { width: 30, height: 20 }) }

    switch (field) {
      case "position_x":
        pos.x = Math.max(0, Math.min(100 - size.width, value))
        break
      case "position_y":
        pos.y = Math.max(0, Math.min(100 - size.height, value))
        break
      case "size_width":
        size.width = Math.max(5, Math.min(100 - pos.x, value))
        break
      case "size_height":
        size.height = Math.max(5, Math.min(100 - pos.y, value))
        break
    }

    canvasController.updateComponent(this.currentComponent.id, { position: pos, size: size })
  }
}
