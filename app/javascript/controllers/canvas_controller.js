import { Controller } from "@hotwired/stimulus"
import interact from "interactjs"
import { renderComponent as renderComponentContent } from "../helpers/component_renderer"

export default class extends Controller {
  static values = {
    templateId: Number,
    paperSize: String,
    components: Array
  }

  connect() {
    this.element.__stimulus_controller = this
    this.selectedComponentId = null
    this.history = []
    this.historyIndex = -1
    this.maxHistory = 50

    this.saveToHistory()
    this.renderComponents()
    this.setupDropZone()
    this.setupDraggableSidebar()
    this.setupKeyboardShortcuts()
  }

  saveToHistory() {
    // Remove any redo states
    this.history = this.history.slice(0, this.historyIndex + 1)

    // Add current state
    this.history.push(JSON.stringify(this.componentsValue))
    this.historyIndex = this.history.length - 1

    // Limit history size
    if (this.history.length > this.maxHistory) {
      this.history.shift()
      this.historyIndex--
    }
  }

  undo() {
    if (this.historyIndex > 0) {
      this.historyIndex--
      this.componentsValue = JSON.parse(this.history[this.historyIndex])
      this.renderComponents()
      this.saveToServer()
    }
  }

  redo() {
    if (this.historyIndex < this.history.length - 1) {
      this.historyIndex++
      this.componentsValue = JSON.parse(this.history[this.historyIndex])
      this.renderComponents()
      this.saveToServer()
    }
  }

  setupDropZone() {
    this.element.addEventListener("click", (event) => {
      if (event.target === this.element) {
        this.deselectAll()
      }
    })

    interact(this.element).dropzone({
      accept: "[data-component-type]",
      ondrop: (event) => {
        const type = event.relatedTarget.dataset.componentType
        const rect = this.element.getBoundingClientRect()
        const x = ((event.dragEvent.clientX - rect.left) / rect.width) * 100
        const y = ((event.dragEvent.clientY - rect.top) / rect.height) * 100

        this.addComponent(type, x, y)
      }
    })
  }

  setupKeyboardShortcuts() {
    document.addEventListener("keydown", (event) => {
      // Delete
      if (event.key === "Delete" || event.key === "Backspace") {
        if (this.selectedComponentId && document.activeElement.tagName !== "INPUT") {
          event.preventDefault()
          this.deleteComponent(this.selectedComponentId)
        }
      }

      // Undo: Ctrl+Z / Cmd+Z
      if ((event.ctrlKey || event.metaKey) && event.key === "z" && !event.shiftKey) {
        event.preventDefault()
        this.undo()
      }

      // Redo: Ctrl+Shift+Z / Cmd+Shift+Z
      if ((event.ctrlKey || event.metaKey) && event.key === "z" && event.shiftKey) {
        event.preventDefault()
        this.redo()
      }
    })
  }

  setupDraggableSidebar() {
    interact("[data-component-type]").draggable({
      inertia: true,
      autoScroll: true,
      listeners: {
        start(event) {
          event.target.classList.add("opacity-50")
        },
        move(event) {
          // Visual feedback while dragging
        },
        end(event) {
          event.target.classList.remove("opacity-50")
        }
      }
    })
  }

  addComponent(type, x, y) {
    const component = {
      id: crypto.randomUUID(),
      type: type,
      position: { x: Math.max(0, x - 15), y: Math.max(0, y - 10) },
      size: { width: 30, height: 20 },
      config: this.defaultConfigFor(type)
    }

    this.componentsValue = [...this.componentsValue, component]
    this.saveToHistory()
    this.renderComponents()
    this.saveToServer()
  }

  defaultConfigFor(type) {
    switch (type) {
      case "schedule":
        return { start_time: "06:00", end_time: "21:00", interval: 30 }
      case "task_list":
        return { rows: 8, checkbox_style: "square", title: "" }
      case "notes":
        return { line_style: "lined", title: "" }
      default:
        return {}
    }
  }

  renderComponents() {
    this.element.innerHTML = ""

    if (this.componentsValue.length === 0) {
      this.element.innerHTML = '<p class="absolute inset-0 flex items-center justify-center text-gray-400">Drag components here</p>'
      return
    }

    this.componentsValue.forEach(component => {
      this.renderComponent(component)
    })

    this.setupComponentInteraction()
  }

  renderComponent(component) {
    const el = document.createElement("div")
    el.id = `component-${component.id}`
    el.className = "absolute border-2 border-blue-400 bg-white cursor-move select-none overflow-hidden"
    el.dataset.componentId = component.id
    el.style.left = `${component.position.x}%`
    el.style.top = `${component.position.y}%`
    el.style.width = `${component.size.width}%`
    el.style.height = `${component.size.height}%`
    el.innerHTML = renderComponentContent(component)

    el.addEventListener("click", (event) => {
      event.stopPropagation()
      this.selectComponent(component.id)
    })

    this.element.appendChild(el)
  }

  selectComponent(id) {
    this.selectedComponentId = id

    // Update visual selection
    this.element.querySelectorAll("[data-component-id]").forEach(el => {
      if (el.dataset.componentId === id) {
        el.classList.remove("border-blue-400", "bg-white")
        el.classList.add("border-blue-600", "bg-blue-100", "ring-2", "ring-blue-300")
      } else {
        el.classList.remove("border-blue-600", "bg-blue-100", "ring-2", "ring-blue-300")
        el.classList.add("border-blue-400", "bg-white")
      }
    })

    this.updatePropertiesPanel()
  }

  deselectAll() {
    this.selectedComponentId = null
    this.element.querySelectorAll("[data-component-id]").forEach(el => {
      el.classList.remove("border-blue-600", "bg-blue-100", "ring-2", "ring-blue-300")
      el.classList.add("border-blue-400", "bg-white")
    })
    this.updatePropertiesPanel()
  }

  deleteComponent(id) {
    this.componentsValue = this.componentsValue.filter(c => c.id !== id)
    this.saveToHistory()
    this.selectedComponentId = null
    this.renderComponents()
    this.saveToServer()
    this.updatePropertiesPanel()
  }

  updatePropertiesPanel() {
    const panel = document.getElementById("properties-panel")
    if (!panel) return

    if (!this.selectedComponentId) {
      panel.innerHTML = `
        <h2 class="font-semibold mb-4">Properties</h2>
        <p class="text-gray-500 text-sm">Select a component to edit its properties.</p>
      `
      return
    }

    const component = this.componentsValue.find(c => c.id === this.selectedComponentId)
    if (!component) return

    let configHtml = this.getConfigHtml(component)

    panel.innerHTML = `
      <h2 class="font-semibold mb-4">Properties</h2>
      <div class="space-y-4">
        <div>
          <span class="text-sm font-medium text-gray-600">Type:</span>
          <span class="text-sm ml-2 capitalize">${component.type.replace("_", " ")}</span>
        </div>
        ${configHtml}
        <hr class="my-4">
        <button
          data-action="click->canvas#deleteSelected"
          class="w-full bg-red-600 text-white px-3 py-2 rounded hover:bg-red-700 text-sm">
          Delete Component
        </button>
      </div>
    `

    this.setupPropertyListeners()
  }

  getConfigHtml(component) {
    switch (component.type) {
      case "schedule":
        return this.getScheduleConfigHtml(component)
      case "task_list":
        return this.getTaskListConfigHtml(component)
      case "notes":
        return this.getNotesConfigHtml(component)
      default:
        return ""
    }
  }

  getScheduleConfigHtml(component) {
    const config = component.config || {}
    return `
      <div>
        <label class="block text-sm font-medium text-gray-600 mb-1">Start Time</label>
        <input type="time" value="${config.start_time || '06:00'}"
               data-config-key="start_time"
               class="w-full border rounded px-2 py-1 text-sm">
      </div>
      <div>
        <label class="block text-sm font-medium text-gray-600 mb-1">End Time</label>
        <input type="time" value="${config.end_time || '21:00'}"
               data-config-key="end_time"
               class="w-full border rounded px-2 py-1 text-sm">
      </div>
      <div>
        <label class="block text-sm font-medium text-gray-600 mb-1">Interval</label>
        <select data-config-key="interval" class="w-full border rounded px-2 py-1 text-sm">
          <option value="15" ${config.interval == 15 ? 'selected' : ''}>15 minutes</option>
          <option value="30" ${config.interval == 30 ? 'selected' : ''}>30 minutes</option>
          <option value="60" ${config.interval == 60 ? 'selected' : ''}>1 hour</option>
        </select>
      </div>
    `
  }

  getTaskListConfigHtml(component) {
    const config = component.config || {}
    return `
      <div>
        <label class="block text-sm font-medium text-gray-600 mb-1">Title</label>
        <input type="text" value="${config.title || ''}" placeholder="Tasks"
               data-config-key="title"
               class="w-full border rounded px-2 py-1 text-sm">
      </div>
      <div>
        <label class="block text-sm font-medium text-gray-600 mb-1">Number of Rows</label>
        <input type="number" value="${config.rows || 8}" min="1" max="30"
               data-config-key="rows"
               class="w-full border rounded px-2 py-1 text-sm">
      </div>
      <div>
        <label class="block text-sm font-medium text-gray-600 mb-1">Checkbox Style</label>
        <select data-config-key="checkbox_style" class="w-full border rounded px-2 py-1 text-sm">
          <option value="square" ${config.checkbox_style === 'square' ? 'selected' : ''}>Square</option>
          <option value="circle" ${config.checkbox_style === 'circle' ? 'selected' : ''}>Circle</option>
        </select>
      </div>
    `
  }

  getNotesConfigHtml(component) {
    const config = component.config || {}
    return `
      <div>
        <label class="block text-sm font-medium text-gray-600 mb-1">Title</label>
        <input type="text" value="${config.title || ''}" placeholder="Notes"
               data-config-key="title"
               class="w-full border rounded px-2 py-1 text-sm">
      </div>
      <div>
        <label class="block text-sm font-medium text-gray-600 mb-1">Line Style</label>
        <select data-config-key="line_style" class="w-full border rounded px-2 py-1 text-sm">
          <option value="lined" ${config.line_style === 'lined' ? 'selected' : ''}>Lined</option>
          <option value="dotted" ${config.line_style === 'dotted' ? 'selected' : ''}>Dotted</option>
          <option value="grid" ${config.line_style === 'grid' ? 'selected' : ''}>Grid</option>
          <option value="blank" ${config.line_style === 'blank' ? 'selected' : ''}>Blank</option>
        </select>
      </div>
    `
  }

  setupPropertyListeners() {
    const panel = document.getElementById("properties-panel")
    panel.querySelectorAll("[data-config-key]").forEach(input => {
      input.addEventListener("change", (event) => {
        const key = event.target.dataset.configKey
        let value = event.target.value

        // Convert numeric values
        if (event.target.type === "number") {
          value = parseInt(value)
        }
        if (key === "interval") {
          value = parseInt(value)
        }

        this.updateComponentConfig(this.selectedComponentId, key, value)
      })
    })
  }

  updateComponentConfig(id, key, value) {
    this.componentsValue = this.componentsValue.map(c => {
      if (c.id === id) {
        return {
          ...c,
          config: { ...c.config, [key]: value }
        }
      }
      return c
    })
    this.saveToHistory()
    this.renderComponents()
    this.selectComponent(id)
    this.saveToServer()
  }

  deleteSelected() {
    if (this.selectedComponentId) {
      this.deleteComponent(this.selectedComponentId)
    }
  }

  setupComponentInteraction() {
    const canvas = this.element
    const controller = this

    interact(".absolute[data-component-id]")
      .draggable({
        inertia: true,
        modifiers: [
          interact.modifiers.restrictRect({
            restriction: "parent",
            endOnly: true
          })
        ],
        listeners: {
          move(event) {
            const target = event.target
            const canvasRect = canvas.getBoundingClientRect()

            const deltaXPercent = (event.dx / canvasRect.width) * 100
            const deltaYPercent = (event.dy / canvasRect.height) * 100

            const currentX = parseFloat(target.style.left) || 0
            const currentY = parseFloat(target.style.top) || 0

            const newX = Math.max(0, Math.min(100 - parseFloat(target.style.width), currentX + deltaXPercent))
            const newY = Math.max(0, Math.min(100 - parseFloat(target.style.height), currentY + deltaYPercent))

            target.style.left = `${newX}%`
            target.style.top = `${newY}%`
          },
          end(event) {
            const componentId = event.target.dataset.componentId
            const newX = parseFloat(event.target.style.left)
            const newY = parseFloat(event.target.style.top)

            controller.updateComponentPosition(componentId, newX, newY)
          }
        }
      })
      .resizable({
        edges: { left: true, right: true, bottom: true, top: true },
        modifiers: [
          interact.modifiers.restrictEdges({
            outer: "parent"
          }),
          interact.modifiers.restrictSize({
            min: { width: 50, height: 50 }
          })
        ],
        listeners: {
          move(event) {
            const target = event.target
            const canvasRect = canvas.getBoundingClientRect()

            // Update size
            const widthPercent = (event.rect.width / canvasRect.width) * 100
            const heightPercent = (event.rect.height / canvasRect.height) * 100

            target.style.width = `${widthPercent}%`
            target.style.height = `${heightPercent}%`

            // Update position if resizing from left or top edge
            if (event.deltaRect.left !== 0) {
              const currentX = parseFloat(target.style.left) || 0
              const deltaXPercent = (event.deltaRect.left / canvasRect.width) * 100
              target.style.left = `${currentX + deltaXPercent}%`
            }
            if (event.deltaRect.top !== 0) {
              const currentY = parseFloat(target.style.top) || 0
              const deltaYPercent = (event.deltaRect.top / canvasRect.height) * 100
              target.style.top = `${currentY + deltaYPercent}%`
            }
          },
          end(event) {
            const componentId = event.target.dataset.componentId
            const x = parseFloat(event.target.style.left)
            const y = parseFloat(event.target.style.top)
            const width = parseFloat(event.target.style.width)
            const height = parseFloat(event.target.style.height)

            controller.updateComponent(componentId, { position: { x, y }, size: { width, height } })
          }
        }
      })
  }

  updateComponentPosition(id, x, y) {
    this.componentsValue = this.componentsValue.map(c => {
      if (c.id === id) {
        return { ...c, position: { x, y } }
      }
      return c
    })
    this.saveToHistory()
    this.saveToServer()
  }

  updateComponent(id, updates) {
    this.componentsValue = this.componentsValue.map(c => {
      if (c.id === id) {
        return { ...c, ...updates }
      }
      return c
    })
    this.saveToHistory()
    this.saveToServer()
  }

  async saveToServer() {
    this.showSaving()

    try {
      const response = await fetch(`/templates/${this.templateIdValue}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-Token": document.querySelector("[name='csrf-token']").content
        },
        body: JSON.stringify({
          template: { components: JSON.stringify(this.componentsValue) }
        })
      })

      if (response.ok) {
        this.showSaved()
      } else {
        this.showError()
      }
    } catch (error) {
      console.error("Failed to save:", error)
      this.showError()
    }
  }

  showSaving() {
    this.updateStatus("Saving...", "text-gray-500")
  }

  showSaved() {
    this.updateStatus("Saved", "text-green-600")
    setTimeout(() => this.updateStatus("", ""), 2000)
  }

  showError() {
    this.updateStatus("Save failed", "text-red-600")
  }

  updateStatus(text, className) {
    let status = document.getElementById("save-status")
    if (!status) {
      status = document.createElement("span")
      status.id = "save-status"
      status.className = "text-sm ml-4"
      const header = document.querySelector("header h1")
      if (header && header.parentNode) {
        header.parentNode.appendChild(status)
      }
    }
    status.textContent = text
    status.className = `text-sm ml-4 ${className}`
  }

  showGuide(type, position) {
    this.hideGuides()

    const guide = document.createElement("div")
    guide.className = "snap-guide absolute bg-blue-500 pointer-events-none z-50"

    if (type === "vertical") {
      guide.style.left = `${position}%`
      guide.style.top = "0"
      guide.style.width = "1px"
      guide.style.height = "100%"
    } else {
      guide.style.top = `${position}%`
      guide.style.left = "0"
      guide.style.height = "1px"
      guide.style.width = "100%"
    }

    this.element.appendChild(guide)
  }

  hideGuides() {
    this.element.querySelectorAll(".snap-guide").forEach(g => g.remove())
  }
}
