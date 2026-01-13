import { Controller } from "@hotwired/stimulus"
import { escapeHtml } from "utils/html_escape"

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

  rowHeightField(config) {
    return `
      <div>
        <label class="block text-sm text-gray-600 mb-1">Row Height (px)</label>
        <input type="number" name="row_height" value="${config.row_height || 24}" min="16" max="48" step="2"
               class="w-full border rounded px-2 py-1 text-sm"
               data-action="change->properties-panel#updateConfig">
      </div>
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
        ${this.rowHeightField(config)}
      </div>
    `
  }

  taskListFields(config) {
    const items = config.items || []
    const rows = config.rows || 8

    let itemInputs = ''
    for (let i = 0; i < rows; i++) {
      const value = items[i] || ''
      itemInputs += `
        <div class="flex items-center gap-1">
          <span class="text-xs text-gray-400 w-4">${i + 1}</span>
          <input type="text" name="item_${i}" value="${escapeHtml(value)}"
                 placeholder="Task ${i + 1}"
                 class="flex-1 border rounded px-2 py-1 text-sm"
                 data-action="change->properties-panel#updateItem"
                 data-index="${i}">
        </div>
      `
    }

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
          <input type="number" name="rows" value="${rows}" min="1" max="30"
                 class="w-full border rounded px-2 py-1 text-sm"
                 data-action="change->properties-panel#updateConfig">
        </div>
        ${this.rowHeightField(config)}
        <div>
          <label class="block text-sm text-gray-600 mb-1">Pre-filled Items</label>
          <div class="space-y-1 max-h-48 overflow-y-auto">
            ${itemInputs}
          </div>
          <p class="text-xs text-gray-400 mt-1">Leave blank for empty rows</p>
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
        ${this.rowHeightField(config)}
      </div>
    `
  }

  getCanvasController() {
    const canvas = document.querySelector("[data-controller='canvas']")
    return this.application.getControllerForElementAndIdentifier(canvas, "canvas")
  }

  getPaperDimensions() {
    const canvasController = this.getCanvasController()
    const paperSize = canvasController?.paperSizeValue || "letter"
    const dimensions = {
      letter: { width: 8.5, height: 11, unit: '"' },
      half_letter: { width: 5.5, height: 8.5, unit: '"' },
      a4: { width: 210, height: 297, unit: 'mm' },
      a5: { width: 148, height: 210, unit: 'mm' }
    }
    return dimensions[paperSize] || dimensions.letter
  }

  positionFields(component) {
    const pos = component.position || { x: 0, y: 0 }
    const size = component.size || { width: 30, height: 20 }
    const paper = this.getPaperDimensions()

    // Convert percentages to physical units
    const xPhys = (pos.x / 100) * paper.width
    const yPhys = (pos.y / 100) * paper.height
    const wPhys = (size.width / 100) * paper.width
    const hPhys = (size.height / 100) * paper.height

    const step = paper.unit === '"' ? 0.25 : 5

    return `
      <div class="border-t pt-3 mt-3">
        <h4 class="text-xs font-medium text-gray-500 uppercase mb-2">Position & Size</h4>
        <div class="grid grid-cols-2 gap-2">
          <div>
            <label class="block text-xs text-gray-600 mb-1">X (${paper.unit})</label>
            <input type="number" name="position_x" value="${xPhys.toFixed(2)}" min="0" max="${paper.width}" step="${step}"
                   class="w-full border rounded px-2 py-1 text-sm"
                   data-action="change->properties-panel#updatePosition">
          </div>
          <div>
            <label class="block text-xs text-gray-600 mb-1">Y (${paper.unit})</label>
            <input type="number" name="position_y" value="${yPhys.toFixed(2)}" min="0" max="${paper.height}" step="${step}"
                   class="w-full border rounded px-2 py-1 text-sm"
                   data-action="change->properties-panel#updatePosition">
          </div>
          <div>
            <label class="block text-xs text-gray-600 mb-1">Width (${paper.unit})</label>
            <input type="number" name="size_width" value="${wPhys.toFixed(2)}" min="${step}" max="${paper.width}" step="${step}"
                   class="w-full border rounded px-2 py-1 text-sm"
                   data-action="change->properties-panel#updatePosition">
          </div>
          <div>
            <label class="block text-xs text-gray-600 mb-1">Height (${paper.unit})</label>
            <input type="number" name="size_height" value="${hPhys.toFixed(2)}" min="${step}" max="${paper.height}" step="${step}"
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
    const physValue = parseFloat(event.target.value)
    if (isNaN(physValue)) return  // Reject invalid input

    const canvasController = this.getCanvasController()
    const paper = this.getPaperDimensions()

    const pos = { ...(this.currentComponent.position || { x: 0, y: 0 }) }
    const size = { ...(this.currentComponent.size || { width: 30, height: 20 }) }

    // Convert physical units to percentages
    switch (field) {
      case "position_x":
        pos.x = Math.max(0, Math.min(100 - size.width, (physValue / paper.width) * 100))
        break
      case "position_y":
        pos.y = Math.max(0, Math.min(100 - size.height, (physValue / paper.height) * 100))
        break
      case "size_width":
        size.width = Math.max(5, Math.min(100 - pos.x, (physValue / paper.width) * 100))
        break
      case "size_height":
        size.height = Math.max(5, Math.min(100 - pos.y, (physValue / paper.height) * 100))
        break
    }

    canvasController.updateComponent(this.currentComponent.id, { position: pos, size: size })
  }

  updateItem(event) {
    if (!this.currentComponent) return

    const index = parseInt(event.target.dataset.index, 10)
    const value = event.target.value

    const items = [...(this.currentComponent.config.items || [])]
    while (items.length <= index) {
      items.push('')
    }
    items[index] = value

    const canvasController = this.getCanvasController()
    canvasController.updateComponentConfig(this.currentComponent.id, { items })
  }
}
