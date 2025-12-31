import { Controller } from "@hotwired/stimulus"

export default class extends Controller {
  static values = {
    templateId: Number,
    paperSize: String,
    components: Array
  }

  connect() {
    this.renderComponents()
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
  }

  renderComponent(component) {
    const el = document.createElement("div")
    el.id = `component-${component.id}`
    el.className = "absolute border-2 border-blue-400 bg-blue-50 cursor-move"
    el.dataset.componentId = component.id
    el.style.left = `${component.position.x}%`
    el.style.top = `${component.position.y}%`
    el.style.width = `${component.size.width}%`
    el.style.height = `${component.size.height}%`
    el.innerHTML = `<span class="text-xs p-1">${component.type}</span>`

    this.element.appendChild(el)
  }
}
