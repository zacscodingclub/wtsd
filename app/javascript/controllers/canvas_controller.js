import { Controller } from "@hotwired/stimulus"
import interact from "interactjs"
import { escapeHtml } from "utils/html_escape"

export default class extends Controller {
  static values = {
    templateId: Number,
    paperSize: String,
    components: Array,
    showGrid: { type: Boolean, default: false }
  }

  connect() {
    this.selectedComponentId = null
    this.history = []
    this.redoStack = []
    this.clipboard = null
    this.calculateGridSnap()
    this.renderComponents()
    this.setupDropZone()
    this.setupDraggableSidebar()
    this.setupKeyboardListener()
    this.setupGridToggleButton()
    this.updateGridDisplay()
  }

  calculateGridSnap() {
    // Paper dimensions in physical units
    const dimensions = {
      letter: { width: 8.5, height: 11 },
      half_letter: { width: 5.5, height: 8.5 },
      a4: { width: 210, height: 297 },
      a5: { width: 148, height: 210 }
    }
    const isInchBased = ["letter", "half_letter"].includes(this.paperSizeValue)
    const dims = dimensions[this.paperSizeValue] || dimensions.letter

    // Snap to 0.25" or 5mm (matches minor grid lines)
    const snapUnit = isInchBased ? 0.25 : 5
    this.gridSnapX = (snapUnit / dims.width) * 100
    this.gridSnapY = (snapUnit / dims.height) * 100
  }

  setupGridToggleButton() {
    const button = document.getElementById("grid-toggle")
    if (button) {
      button.addEventListener("click", () => this.toggleGrid())
    }
  }

  snapToGridX(value) {
    return Math.round(value / this.gridSnapX) * this.gridSnapX
  }

  snapToGridY(value) {
    return Math.round(value / this.gridSnapY) * this.gridSnapY
  }

  setupKeyboardListener() {
    document.addEventListener("keydown", (event) => {
      const isInputFocused = ["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)

      if (event.key === "Delete" || event.key === "Backspace") {
        if (this.selectedComponentId && !isInputFocused) {
          event.preventDefault()
          this.deleteComponent(this.selectedComponentId)
        }
      }

      if (event.key === "Escape") {
        this.deselectAll()
      }

      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z") {
        if (event.shiftKey) {
          event.preventDefault()
          this.redo()
        } else {
          event.preventDefault()
          this.undo()
        }
      }

      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "c") {
        if (this.selectedComponentId && !isInputFocused) {
          event.preventDefault()
          this.copyComponent()
        }
      }

      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "v") {
        if (this.clipboard && !isInputFocused) {
          event.preventDefault()
          this.pasteComponent()
        }
      }

      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "d") {
        if (this.selectedComponentId && !isInputFocused) {
          event.preventDefault()
          this.duplicateComponent()
        }
      }

      if (event.key.toLowerCase() === "g" && !isInputFocused) {
        event.preventDefault()
        this.toggleGrid()
      }

      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.key)) {
        if (this.selectedComponentId && !isInputFocused) {
          event.preventDefault()
          // Nudge by grid snap amount, or 1% if shift held for fine control
          const isHorizontal = ["ArrowLeft", "ArrowRight"].includes(event.key)
          const gridAmount = isHorizontal ? this.gridSnapX : this.gridSnapY
          const amount = event.shiftKey ? 1 : gridAmount
          this.nudgeComponent(event.key, amount)
        }
      }
    })
  }

  deselectAll() {
    this.selectedComponentId = null
    this.updateSelectionVisuals()
    window.dispatchEvent(new CustomEvent("canvas:componentSelected", { detail: { component: null } }))
  }

  copyComponent() {
    const component = this.componentsValue.find(c => c.id === this.selectedComponentId)
    if (component) {
      this.clipboard = JSON.parse(JSON.stringify(component))
    }
  }

  pasteComponent() {
    if (!this.clipboard) return

    this.pushToHistory()

    const newComponent = {
      ...JSON.parse(JSON.stringify(this.clipboard)),
      id: crypto.randomUUID(),
      position: {
        x: Math.min(this.clipboard.position.x + this.gridSnapX, 100 - this.clipboard.size.width),
        y: Math.min(this.clipboard.position.y + this.gridSnapY, 100 - this.clipboard.size.height)
      }
    }

    this.componentsValue = [...this.componentsValue, newComponent]
    this.renderComponents()
    this.selectComponent(newComponent.id)
    this.saveToServer()
  }

  duplicateComponent() {
    this.copyComponent()
    this.pasteComponent()
  }

  nudgeComponent(direction, amount) {
    const component = this.componentsValue.find(c => c.id === this.selectedComponentId)
    if (!component) return

    this.pushToHistory()

    let { x, y } = component.position
    switch (direction) {
      case "ArrowUp": y = Math.max(0, y - amount); break
      case "ArrowDown": y = Math.min(100 - component.size.height, y + amount); break
      case "ArrowLeft": x = Math.max(0, x - amount); break
      case "ArrowRight": x = Math.min(100 - component.size.width, x + amount); break
    }

    this.componentsValue = this.componentsValue.map(c => {
      if (c.id === this.selectedComponentId) {
        return { ...c, position: { x, y } }
      }
      return c
    })

    this.renderComponents()
    this.selectComponent(this.selectedComponentId)
    this.saveToServer()
  }

  pushToHistory() {
    this.history.push(JSON.stringify(this.componentsValue))
    this.redoStack = []
  }

  undo() {
    if (this.history.length === 0) return

    this.redoStack.push(JSON.stringify(this.componentsValue))
    const previousState = this.history.pop()
    this.componentsValue = JSON.parse(previousState)
    this.renderComponents()
    this.saveToServer()
  }

  redo() {
    if (this.redoStack.length === 0) return

    this.history.push(JSON.stringify(this.componentsValue))
    const nextState = this.redoStack.pop()
    this.componentsValue = JSON.parse(nextState)
    this.renderComponents()
    this.saveToServer()
  }

  selectComponent(id) {
    this.selectedComponentId = id
    this.updateSelectionVisuals()

    const component = this.componentsValue.find(c => c.id === id)
    window.dispatchEvent(new CustomEvent("canvas:componentSelected", { detail: { component } }))
  }

  updateComponentConfig(id, config) {
    this.pushToHistory()

    this.componentsValue = this.componentsValue.map(c => {
      if (c.id === id) {
        return { ...c, config: { ...c.config, ...config } }
      }
      return c
    })
    this.renderComponents()
    this.saveToServer()
  }

  updateSelectionVisuals() {
    this.element.querySelectorAll("[data-component-id]").forEach(el => {
      if (el.dataset.componentId === this.selectedComponentId) {
        el.classList.add("ring-2", "ring-blue-600")
      } else {
        el.classList.remove("ring-2", "ring-blue-600")
      }
    })
  }

  deleteComponent(id) {
    this.pushToHistory()

    this.componentsValue = this.componentsValue.filter(c => c.id !== id)
    this.selectedComponentId = null
    this.renderComponents()
    this.saveToServer()
  }

  setupDropZone() {
    const controller = this

    interact(this.element).dropzone({
      accept: "[data-component-type]",
      ondrop: (event) => {
        const type = event.relatedTarget.dataset.componentType
        const rect = controller.element.getBoundingClientRect()
        const x = ((event.dragEvent.clientX - rect.left) / rect.width) * 100
        const y = ((event.dragEvent.clientY - rect.top) / rect.height) * 100

        controller.addComponent(type, x, y)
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
        end(event) {
          event.target.classList.remove("opacity-50")
        }
      }
    })
  }

  addComponent(type, x, y) {
    this.pushToHistory()

    const component = {
      id: crypto.randomUUID(),
      type: type,
      position: { x: Math.max(0, x - 15), y: Math.max(0, y - 10) },
      size: { width: 30, height: 20 },
      config: this.defaultConfigFor(type)
    }

    this.componentsValue = [...this.componentsValue, component]
    this.renderComponents()
    this.saveToServer()
  }

  defaultConfigFor(type) {
    switch (type) {
      case "schedule":
        return { start_time: "06:00", end_time: "21:00", interval: 30, row_height: 24 }
      case "task_list":
        return { rows: 8, checkbox_style: "square", title: "", row_height: 24, items: [] }
      case "notes":
        return { line_style: "lined", title: "", row_height: 24 }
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

  setupComponentInteraction() {
    const canvas = this.element
    const controller = this
    const gridSnapX = this.gridSnapX
    const gridSnapY = this.gridSnapY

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
          start(event) {
            // Store unsnapped position for smooth accumulation during drag
            const target = event.target
            target.dataset.dragX = parseFloat(target.style.left) || 0
            target.dataset.dragY = parseFloat(target.style.top) || 0
          },
          move(event) {
            const target = event.target
            const canvasRect = canvas.getBoundingClientRect()

            const deltaXPercent = (event.dx / canvasRect.width) * 100
            const deltaYPercent = (event.dy / canvasRect.height) * 100

            // Accumulate unsnapped position
            const rawX = parseFloat(target.dataset.dragX) + deltaXPercent
            const rawY = parseFloat(target.dataset.dragY) + deltaYPercent

            // Clamp to bounds
            const clampedX = Math.max(0, Math.min(100 - parseFloat(target.style.width), rawX))
            const clampedY = Math.max(0, Math.min(100 - parseFloat(target.style.height), rawY))

            // Store unsnapped position for next frame
            target.dataset.dragX = clampedX
            target.dataset.dragY = clampedY

            // Snap for display only (using physical unit grid)
            const snappedX = Math.round(clampedX / gridSnapX) * gridSnapX
            const snappedY = Math.round(clampedY / gridSnapY) * gridSnapY

            target.style.left = `${snappedX}%`
            target.style.top = `${snappedY}%`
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
          start(event) {
            // Store unsnapped values for smooth accumulation during resize
            const target = event.target
            target.dataset.resizeX = parseFloat(target.style.left) || 0
            target.dataset.resizeY = parseFloat(target.style.top) || 0
            target.dataset.resizeW = parseFloat(target.style.width) || 30
            target.dataset.resizeH = parseFloat(target.style.height) || 20
          },
          move(event) {
            const target = event.target
            const canvasRect = canvas.getBoundingClientRect()

            // Calculate raw percentages from pixel values
            const rawWidth = (event.rect.width / canvasRect.width) * 100
            const rawHeight = (event.rect.height / canvasRect.height) * 100

            // Handle position changes when resizing from left/top edges
            let rawX = parseFloat(target.dataset.resizeX)
            let rawY = parseFloat(target.dataset.resizeY)

            if (event.deltaRect.left !== 0) {
              rawX += (event.deltaRect.left / canvasRect.width) * 100
            }
            if (event.deltaRect.top !== 0) {
              rawY += (event.deltaRect.top / canvasRect.height) * 100
            }

            // Store unsnapped values
            target.dataset.resizeX = rawX
            target.dataset.resizeY = rawY
            target.dataset.resizeW = rawWidth
            target.dataset.resizeH = rawHeight

            // Snap for display (using physical unit grid)
            target.style.width = `${Math.round(rawWidth / gridSnapX) * gridSnapX}%`
            target.style.height = `${Math.round(rawHeight / gridSnapY) * gridSnapY}%`
            target.style.left = `${Math.round(rawX / gridSnapX) * gridSnapX}%`
            target.style.top = `${Math.round(rawY / gridSnapY) * gridSnapY}%`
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

  updateComponent(id, updates) {
    this.pushToHistory()

    // Apply grid snapping to position and size (physical units)
    if (updates.position) {
      updates.position = {
        x: this.snapToGridX(updates.position.x),
        y: this.snapToGridY(updates.position.y)
      }
    }
    if (updates.size) {
      updates.size = {
        width: this.snapToGridX(updates.size.width),
        height: this.snapToGridY(updates.size.height)
      }
    }

    this.componentsValue = this.componentsValue.map(c => {
      if (c.id === id) {
        return { ...c, ...updates }
      }
      return c
    })
    this.renderComponents()
    this.selectComponent(id)
    this.saveToServer()
  }

  updateComponentPosition(id, x, y) {
    this.pushToHistory()

    const snappedX = this.snapToGridX(x)
    const snappedY = this.snapToGridY(y)

    this.componentsValue = this.componentsValue.map(c => {
      if (c.id === id) {
        return { ...c, position: { x: snappedX, y: snappedY } }
      }
      return c
    })
    this.saveToServer()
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

    el.innerHTML = this.renderComponentContent(component)

    el.addEventListener("click", () => {
      this.selectComponent(component.id)
    })

    this.element.appendChild(el)
  }

  renderComponentContent(component) {
    switch (component.type) {
      case "schedule":
        return this.renderSchedule(component.config)
      case "task_list":
        return this.renderTaskList(component.config)
      case "notes":
        return this.renderNotes(component.config)
      default:
        return `<span class="text-xs p-1 font-medium">${component.type}</span>`
    }
  }

  renderSchedule(config) {
    const slots = []
    const start = this.parseTime(config.start_time)
    const end = this.parseTime(config.end_time)
    const interval = config.interval || 30
    const rowHeight = config.row_height || 24

    for (let minutes = start; minutes < end; minutes += interval) {
      const hours = Math.floor(minutes / 60)
      const mins = minutes % 60
      const timeStr = `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`
      slots.push(`<div class="flex items-center border-b border-gray-200 text-xs px-1" style="height: ${rowHeight}px;"><span class="w-12">${timeStr}</span><span class="flex-1"></span></div>`)
    }

    return `<div class="h-full overflow-auto">${slots.join('')}</div>`
  }

  renderTaskList(config) {
    const rows = []
    const title = config.title || ""
    const rowHeight = config.row_height || 24
    const items = config.items || []

    for (let i = 0; i < config.rows; i++) {
      const itemText = items[i] || ''
      rows.push(`
        <div class="flex items-center border-b border-gray-200 px-1" style="height: ${rowHeight}px;">
          <span data-checkbox class="w-4 h-4 border border-gray-400 mr-2 flex-shrink-0"></span>
          <span class="flex-1 text-xs truncate">${escapeHtml(itemText)}</span>
        </div>
      `)
    }

    return `<div class="h-full overflow-auto">${title ? `<div class="text-xs font-medium p-1">${title}</div>` : ''}${rows.join('')}</div>`
  }

  renderNotes(config) {
    const title = config.title || ""
    const rowHeight = config.row_height || 24
    const lines = []

    for (let i = 0; i < 10; i++) {
      lines.push(`<div data-line class="border-b border-gray-200" style="height: ${rowHeight}px;"></div>`)
    }

    return `<div class="h-full overflow-auto">${title ? `<div class="text-xs font-medium p-1">${title}</div>` : ''}${lines.join('')}</div>`
  }

  parseTime(timeStr) {
    const [hours, minutes] = timeStr.split(':').map(Number)
    return hours * 60 + minutes
  }

  toggleGrid() {
    this.showGridValue = !this.showGridValue
    this.updateGridDisplay()
    this.updateGridButtonState()
  }

  updateGridButtonState() {
    const button = document.getElementById("grid-toggle")
    if (button) {
      if (this.showGridValue) {
        button.classList.add("bg-gray-700", "text-white")
        button.classList.remove("text-gray-400")
      } else {
        button.classList.remove("bg-gray-700", "text-white")
        button.classList.add("text-gray-400")
      }
    }
  }

  updateGridDisplay() {
    const rulerTop = document.getElementById("ruler-top")
    const rulerLeft = document.getElementById("ruler-left")

    if (this.showGridValue) {
      const isInchBased = ["letter", "half_letter"].includes(this.paperSizeValue)

      // Grid at physical unit intervals (1" or 10mm major, 0.25" or 5mm minor)
      const major = isInchBased ? "1in" : "10mm"
      const minor = isInchBased ? "0.25in" : "5mm"

      this.element.style.backgroundImage = `
        linear-gradient(to right, rgba(0,0,0,0.15) 1px, transparent 1px),
        linear-gradient(to bottom, rgba(0,0,0,0.15) 1px, transparent 1px),
        linear-gradient(to right, rgba(0,0,0,0.06) 1px, transparent 1px),
        linear-gradient(to bottom, rgba(0,0,0,0.06) 1px, transparent 1px)
      `
      this.element.style.backgroundSize = `${major} ${major}, ${major} ${major}, ${minor} ${minor}, ${minor} ${minor}`

      // Show rulers
      if (rulerTop) {
        rulerTop.classList.remove("hidden")
        this.populateRuler(rulerTop, "horizontal")
      }
      if (rulerLeft) {
        rulerLeft.classList.remove("hidden")
        this.populateRuler(rulerLeft, "vertical")
      }
    } else {
      this.element.style.backgroundImage = ""
      this.element.style.backgroundSize = ""

      // Hide rulers
      if (rulerTop) rulerTop.classList.add("hidden")
      if (rulerLeft) rulerLeft.classList.add("hidden")
    }
  }

  populateRuler(ruler, direction) {
    const isInchBased = ["letter", "half_letter"].includes(this.paperSizeValue)

    // Paper dimensions in physical units
    const dimensions = {
      letter: { width: 8.5, height: 11 },
      half_letter: { width: 5.5, height: 8.5 },
      a4: { width: 210, height: 297 },
      a5: { width: 148, height: 210 }
    }

    const dims = dimensions[this.paperSizeValue] || dimensions.letter
    const max = direction === "horizontal" ? dims.width : dims.height
    const unit = isInchBased ? '"' : ""
    const step = isInchBased ? 1 : 10 // 1 inch or 10mm

    ruler.innerHTML = ""

    for (let i = 0; i <= max; i += step) {
      const tick = document.createElement("div")
      tick.className = "absolute"

      // Position using physical units to match grid exactly
      const pos = isInchBased ? `${i}in` : `${i}mm`

      if (direction === "horizontal") {
        tick.style.left = pos
        tick.innerHTML = `<span class="relative -left-1">${i}${unit}</span>`
      } else {
        tick.style.top = pos
        tick.innerHTML = `<span class="relative -top-1.5 block text-right pr-1">${i}${unit}</span>`
      }

      ruler.appendChild(tick)
    }
  }

  async saveToServer() {
    this.element.dataset.saveStatus = "saving"

    try {
      const csrfToken = document.querySelector("[name='csrf-token']")?.content
      const response = await fetch(`/templates/${this.templateIdValue}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "Accept": "application/json",
          "X-CSRF-Token": csrfToken || ""
        },
        body: JSON.stringify({
          template: { components: JSON.stringify(this.componentsValue) }
        })
      })

      if (response.ok) {
        this.element.dataset.saveStatus = "saved"
      } else {
        console.error("Failed to save template:", response.status)
        this.element.dataset.saveStatus = "error"
      }
    } catch (error) {
      console.error("Failed to save template:", error)
      this.element.dataset.saveStatus = "error"
    }
  }
}
