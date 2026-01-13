import { Controller } from "@hotwired/stimulus"

export default class extends Controller {
  static targets = ["content", "icon"]
  static values = {
    key: String,
    side: { type: String, default: "left" }
  }

  connect() {
    const stored = localStorage.getItem(`panel-${this.keyValue}`)
    if (stored === "collapsed") {
      this.collapse(false)
    } else {
      this.updateIcon(false)
    }
  }

  toggle() {
    if (this.element.dataset.collapsed === "true") {
      this.expand()
    } else {
      this.collapse(true)
    }
  }

  collapse(save = true) {
    this.element.dataset.collapsed = "true"
    this.contentTargets.forEach(el => el.classList.add("hidden"))
    this.element.classList.remove(this.sideValue === "left" ? "w-64" : "w-72")
    this.element.classList.add("w-10")
    this.updateIcon(true)
    if (save) {
      localStorage.setItem(`panel-${this.keyValue}`, "collapsed")
    }
  }

  expand() {
    this.element.dataset.collapsed = "false"
    this.contentTargets.forEach(el => el.classList.remove("hidden"))
    this.element.classList.remove("w-10")
    this.element.classList.add(this.sideValue === "left" ? "w-64" : "w-72")
    this.updateIcon(false)
    localStorage.setItem(`panel-${this.keyValue}`, "expanded")
  }

  updateIcon(isCollapsed) {
    if (!this.hasIconTarget) return

    // Left panel: collapsed = right chevron, expanded = left chevron
    // Right panel: collapsed = left chevron, expanded = right chevron
    const showRightChevron = this.sideValue === "left" ? isCollapsed : !isCollapsed

    if (showRightChevron) {
      this.iconTarget.innerHTML = '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"/>'
    } else {
      this.iconTarget.innerHTML = '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"/>'
    }
  }
}
