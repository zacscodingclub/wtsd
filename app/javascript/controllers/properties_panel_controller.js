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
      </div>
    `
  }

  updateConfig(event) {
    if (!this.currentComponent) return

    const field = event.target.name
    let value = event.target.value

    if (field === "rows" || field === "interval") {
      value = parseInt(value, 10)
    }

    const canvas = document.querySelector("[data-controller='canvas']")
    const canvasController = this.application.getControllerForElementAndIdentifier(canvas, "canvas")

    canvasController.updateComponentConfig(this.currentComponent.id, { [field]: value })
  }
}
